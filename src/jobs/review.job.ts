import { Worker } from "bullmq";
import { config } from "../config/env";
import { GithubService } from "../services/github.service";
import { AIService } from "../services/ai.service";
import { SlackService } from "../services/slack.service";
import { logger } from "../config/logger";
import { loadRuleEngine } from "../rules/rule.loader";
import { KBService } from "../kb/kb.service";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

new Worker(
  "review-queue",
  async job => {
    const { repo, pr_number } = job.data;

    logger.info(`🚀 Starting review for ${repo} PR #${pr_number}`);

    try {
      const github = new GithubService();
      const slack = new SlackService();
      const ai = new AIService();
      const engine = loadRuleEngine();
      const kb = new KBService();

      // --- 1. Получаем данные PR
      logger.info(`[Step 1] Getting PR diff for ${repo} PR #${pr_number}...`);
      const diff = await github.getPRDiff(repo, pr_number);
      logger.info(`[Step 1] ✅ Got diff (${diff.length} chars)`);

      logger.info(`[Step 2] Getting PR files for ${repo} PR #${pr_number}...`);
      const files = await github.getPRFiles(repo, pr_number);
      logger.info(`[Step 2] ✅ Got ${files.length} files`);

      logger.info(`[Step 3] Getting project profile for ${repo}...`);
      const context = await github.getProjectProfile(repo);
      logger.info(`[Step 3] ✅ Got context`);

      // --- 2. Анализ AI (с fallback если недоступен)
      logger.info(`[Step 4] Running AI analysis...`);
      let aiResult: any = { summary: "", comments: [] };
      try {
        aiResult = await ai.review({ diff, files, context });
        logger.info(`[Step 4] ✅ AI analysis complete (summary: ${(aiResult?.summary || '').slice(0, 50)}...)`);
      } catch (err: any) {
        logger.warn(`[Step 4] ⚠️ AI analysis failed: ${err?.message || err}. Continuing with static rules only.`);
        // Fallback: создаём базовый summary из статических правил
        aiResult = {
          summary: "AI analysis unavailable (quota exceeded). Review based on static rules only.",
          comments: []
        };
      }

      // --- 3. Проверки по статическим правилам
      logger.info(`[Step 5] Running static rules...`);
      const staticFindings: any[] = [];
      for (const f of files) {
        const fileFindings = engine.run(f.patch || "", f.filename || f.path || "");
        staticFindings.push(...fileFindings);
      }
      logger.info(`[Step 5] ✅ Static rules complete (${staticFindings.length} findings)`);

    // --- 4. Объединяем результаты
    const aiFindings = Array.isArray((aiResult as any).findings)
      ? (aiResult as any).findings
      : (Array.isArray((aiResult as any).comments) ? (aiResult as any).comments : []).map((c: any, i: number) => ({
          id: `ai_${i}`,
          severity: (c.severity as string) || "info",
          file: c.file || c.path || "",
          line_start: c.line || null,
          line_end: c.line || null,
          message: c.text || c.body || "",
          suggested_patch: "",
          examples: [],
          docs: []
        }));

    const combined = {
      ...aiResult,
      findings: [
        ...aiFindings,
        ...staticFindings.map(f => ({
          id: "rule_" + f.ruleId,
          severity: f.severity,
          file: f.file,
          line_start: f.line,
          line_end: f.line,
          message: f.message,
          suggested_patch: "",
          examples: [],
          docs: []
        }))
      ]
    };

    // --- 5. Сохраняем результат ревью в БД
    try {
      const [owner, name] = repo.split("/");

      // Проверяем, есть ли репозиторий
      let repoRecord = await prisma.repos.findFirst({
        where: { owner, name }
      });

      // Если нет — создаём
      if (!repoRecord) {
        repoRecord = await prisma.repos.create({
          data: { owner, name }
        });
        logger.info(`[DB] 🆕 Created new repo record for ${repo}`);
      }

      // Создаём PR-запись
      const prRecord = await prisma.pR.create({
        data: {
          repo_id: repoRecord.id,
          pr_number,
          head_sha: "unknown",
          last_review_at: new Date(),
          status: "completed"
        }
      });

      // Сохраняем само ревью
      await prisma.review.create({
        data: {
          pr_id: prRecord.id,
          ai_version: "gpt-5",
          summary: combined.summary,
          findings: combined.findings,
          feedback: {}
        }
      });

      logger.info(`[DB] ✅ Review saved for PR #${pr_number}`);
    } catch (err) {
      logger.error(`[DB] ❌ Failed to save review for ${repo}: ${err}`);
    }

      // --- 6. Отправляем отчёт в Slack
      try {
        logger.info(`[Step 6] Sending Slack message...`);
        await slack.postReviewResult({
          repo,
          pr_number,
          result: combined
        });
        logger.info(`[Slack] ✅ Review report sent for ${repo} PR #${pr_number}`);
      } catch (err) {
        logger.error(`[Slack] ❌ Failed to send Slack message: ${err}`);
      }

      // --- 7. Отправляем комментарий в GitHub PR
      try {
        logger.info(`[Step 7] Posting GitHub comment...`);
        const summaryText = combined.summary || "AI review completed";
        const findingsCount = combined.findings?.length || 0;
        const findingsList = combined.findings?.slice(0, 5).map((f: any) => 
          `- **${f.severity || 'info'}** in \`${f.file || 'unknown'}:${f.line_start || '?'}\`: ${(f.message || '').slice(0, 200)}`
        ).join('\n') || 'No issues found';
        
        const commentBody = `## 🤖 AI Code Review Results\n\n**Summary:** ${summaryText}\n\n**Findings:** ${findingsCount} issue(s) found\n\n${findingsList}`;
        await github.createPRComment(repo, pr_number, commentBody);
        logger.info(`[GitHub] ✅ Comment posted to PR #${pr_number}`);
      } catch (err: any) {
        logger.error(`[GitHub] ❌ Failed to post comment: ${err?.message || err}`);
        logger.error(`[GitHub] Error details: ${JSON.stringify(err?.response?.data || err)}`);
      }

      // --- 8. Отправляем в Telegram
      try {
        logger.info(`[Step 8] Sending Telegram message...`);
        const { TelegramService } = await import("../services/telegram.service");
        const telegramText = `✅ *AI Review Completed*\n\nRepo: ${repo}\nPR: #${pr_number}\n\n${combined.summary || "Review finished"}\n\nFindings: ${combined.findings?.length || 0}`;
        await TelegramService.send(telegramText);
        logger.info(`[Telegram] ✅ Message sent`);
      } catch (err) {
        logger.error(`[Telegram] ❌ Failed to send: ${err}`);
      }

      // --- 9. Обновляем базу знаний
      try {
        logger.info(`[Step 9] Updating knowledge base...`);
        await kb.generateForRepo(repo);
        logger.info(`[KBService] ✅ Knowledge base updated for ${repo}`);
      } catch (err) {
        logger.error(`[KBService] ❌ Failed to update KB for ${repo}: ${err}`);
      }

      logger.info(`✅ Completed review for PR #${pr_number}`);
    } catch (err: any) {
      logger.error(`❌ Fatal error in review job: ${err?.message || err}`);
      logger.error(`Stack: ${err?.stack || 'No stack trace'}`);
      throw err;
    }
  },
  {
    connection: {
      host: config.REDIS_HOST,
      port: config.REDIS_PORT
    }
  }
);

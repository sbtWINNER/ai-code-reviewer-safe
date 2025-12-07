import axios from "axios";
import { config } from "../config/env";
import { buildSlackReviewMessage } from "./slack.message.ts";

export class SlackService {
  async postReviewResult({ repo, pr_number, result }) {
    const duration = Math.round(Math.random() * 10 + 5);

    const payload: any = buildSlackReviewMessage({
      repo,
      pr_number,
      result,
      duration
    });

    // Отправка в Slack
    if (!config.SLACK_BOT_TOKEN || !config.SLACK_CHANNEL_ID) {
      console.warn("[Slack] ⚠️ Slack not configured (missing SLACK_BOT_TOKEN or SLACK_CHANNEL_ID)");
      return;
    }
    
    const response = await axios.post("https://slack.com/api/chat.postMessage", payload, {
      headers: {
        Authorization: `Bearer ${config.SLACK_BOT_TOKEN}`,
        "Content-Type": "application/json"
      }
    });
    
    if (!response.data.ok) {
      throw new Error(`Slack API error: ${response.data.error}`);
    }
  }
}

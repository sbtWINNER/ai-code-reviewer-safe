# ⚡ Быстрый старт для демонстрации

## 🚀 За 5 минут до демонстрации

### 1. Запусти Docker
```bash
docker-compose up -d
```

### 2. Запусти все сервисы (3 терминала)

**Терминал 1 - Webhook:**
```bash
cd ai-code-reviewer-safe
npm start
```

**Терминал 2 - Worker:**
```bash
cd ai-code-reviewer-safe
npm run start:worker
```

**Терминал 3 - Bull Dashboard:**
```bash
cd ai-code-reviewer-safe
npx ts-node src/server/bull-board.ts
```

### 3. Открой в браузере
- Bull Dashboard: http://localhost:3000/admin/queues
- GitHub PR: https://github.com/sbtWINNER/Rick-Morty/pull/3

### 4. Отправь тестовый webhook
```bash
cd ai-code-reviewer-safe
secret=$(grep ^GITHUB_WEBHOOK_SECRET .env | cut -d= -f2-)
body=$(cat payload.json)
sig=$(printf "%s" "$body" | openssl dgst -sha256 -hmac "$secret" | awk '{print "sha256="$2}')

curl -X POST http://localhost:4000/webhook/github \
  -H "x-github-event: pull_request" \
  -H "x-hub-signature-256: $sig" \
  -H "content-type: application/json" \
  --data "$body"
```

### 5. Покажи результаты
- ✅ Bull Dashboard - задача в статусе `completed`
- ✅ Telegram - сообщение пришло
- ✅ GitHub PR - комментарий появился
- ✅ Логи воркера - все шаги выполнены

---

## 📝 Что говорить жюри

1. **"Система состоит из 3 компонентов: webhook сервер, worker и dashboard"**
2. **"При создании PR GitHub отправляет webhook, задача попадает в очередь"**
3. **"Воркер анализирует код через AI и статические правила"**
4. **"Результаты отправляются в Telegram, Slack и GitHub автоматически"**
5. **"Bull Dashboard показывает все задачи в реальном времени"**

---

## 🎥 Для видео

1. Покажи 3 терминала (webhook, worker, dashboard)
2. Отправь webhook
3. Покажи Bull Dashboard - задача обрабатывается
4. Покажи Telegram - сообщение пришло
5. Покажи GitHub PR - комментарий появился

**Время: 2 минуты**


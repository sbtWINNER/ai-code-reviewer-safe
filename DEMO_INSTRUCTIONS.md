# 📋 Инструкция для демонстрации AI Code Reviewer

## 🚀 Быстрый старт

### 1. Запуск системы

**Терминал 1 - Webhook сервер:**
```bash
cd ai-code-reviewer-safe
npm start
```
Ожидаемый вывод: `🚀 Webhook server running at http://0.0.0.0:4000`

**Терминал 2 - Worker (обработчик задач):**
```bash
cd ai-code-reviewer-safe
npm run start:worker
```
Ожидаемый вывод: `Review worker started and waiting for jobs...`

**Терминал 3 - Bull Dashboard (опционально, для мониторинга):**
```bash
cd ai-code-reviewer-safe
npx ts-node src/server/bull-board.ts
```
Открой в браузере: http://localhost:3000/admin/queues

---

## 📊 Bull Dashboard - Мониторинг очереди

### Что видно в Dashboard:
- **Queues** - список очередей (должна быть `review-queue`)
- **Jobs** - все задачи в очереди:
  - `waiting` - ожидают обработки
  - `active` - обрабатываются сейчас
  - `completed` - успешно завершены
  - `failed` - завершились с ошибкой
- **Job Details** - детали каждой задачи (данные, результат, ошибки)

### Как использовать:
1. Открой http://localhost:3000/admin/queues
2. Выбери очередь `review-queue`
3. Смотри статус задач после отправки webhook
4. Кликни на задачу, чтобы увидеть детали

---

## 🔧 Настройка автоматических webhook при push/PR

### Вариант 1: GitHub Webhook (рекомендуется)

1. **Зайди в GitHub репозиторий:**
   - `sbtWINNER/Rick-Morty` → Settings → Webhooks → Add webhook

2. **Настрой webhook:**
   - **Payload URL:** `http://твой-домен:4000/webhook/github` 
     (для локальной разработки используй ngrok: `ngrok http 4000`)
   - **Content type:** `application/json`
   - **Secret:** значение из `.env` → `GITHUB_WEBHOOK_SECRET`
   - **Events:** выбери:
     - ✅ `Pull requests` (opened, synchronize)
     - ✅ `Pushes` (опционально, если хочешь проверять push)

3. **Сохрани webhook**

4. **Теперь при создании PR или push:**
   - GitHub автоматически отправит webhook
   - Задача появится в Bull Dashboard
   - Воркер обработает и отправит результаты

### Вариант 2: Ngrok для локальной разработки

```bash
# Установи ngrok (если нет)
# Windows: скачай с https://ngrok.com/download

# Запусти ngrok
ngrok http 4000

# Скопируй URL (например: https://abc123.ngrok.io)
# Используй его в GitHub webhook Payload URL
```

---

## ✅ Проверка работы системы

### 1. Health Check
```bash
curl http://localhost:4000/
```
Должно вернуть: `Webhook server is running!`

### 2. Ручная отправка webhook (тест)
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

### 3. Проверка результатов

**Telegram:**
- Открой чат с ботом
- Должно прийти сообщение: `✅ AI Review Completed`

**GitHub:**
- Открой PR #3 в `sbtWINNER/Rick-Morty`
- Вкладка "Conversation"
- Должен быть комментарий от бота с результатами

**Slack:**
- Проверь канал (если настроен `SLACK_CHANNEL_ID`)
- Должно быть сообщение с результатами

**Bull Dashboard:**
- Открой http://localhost:3000/admin/queues
- Выбери `review-queue`
- Смотри задачи: должны быть в статусе `completed`

**База данных:**
```bash
docker exec -it reviewer-db psql -U postgres -d reviewer -c "SELECT id, summary FROM \"Review\" ORDER BY id DESC LIMIT 3;"
```

---

## 🔍 Диагностика проблем

### Проблема: Telegram не работает
**Проверь:**
```bash
# Проверь переменные
node -r dotenv/config -e "console.log('TELEGRAM_BOT_TOKEN:', (process.env.TELEGRAM_BOT_TOKEN||'').slice(0,10)); console.log('TELEGRAM_CHAT_ID:', process.env.TELEGRAM_CHAT_ID);"
```

### Проблема: Slack не работает
**Проверь:**
```bash
# Проверь переменные
node -r dotenv/config -e "console.log('SLACK_BOT_TOKEN:', (process.env.SLACK_BOT_TOKEN||'').slice(0,10)); console.log('SLACK_CHANNEL_ID:', process.env.SLACK_CHANNEL_ID);"
```

**Добавь в `.env`:**
```
SLACK_CHANNEL_ID=C1234567890  # ID канала Slack (начинается с C)
```

### Проблема: GitHub комментарии не появляются
**Проверь:**
- Токен `GITHUB_TOKEN` имеет права на запись в репозиторий
- PR существует и открыт
- Смотри логи воркера на ошибки `[GitHub] ❌`

### Проблема: Bull Dashboard не подключается
**Проверь:**
- Redis запущен: `docker ps | grep redis`
- В `.env` правильно указан `REDIS_HOST=localhost`

---

## 📝 Что нужно для полной работы

### Обязательные переменные в `.env`:
```
GITHUB_TOKEN=ghp_...           # GitHub PAT с правами repo
GITHUB_WEBHOOK_SECRET=...      # Секрет для webhook
OPENAI_API_KEY=sk-...          # OpenAI API ключ (или оставь пустым для работы без AI)
TELEGRAM_BOT_TOKEN=...         # Telegram бот токен
TELEGRAM_CHAT_ID=...           # ID чата Telegram
SLACK_BOT_TOKEN=xoxb-...       # Slack bot token (опционально)
SLACK_CHANNEL_ID=C...          # ID канала Slack (опционально)
REDIS_HOST=localhost
REDIS_PORT=6379
DATABASE_URL=postgresql://...
```

---

## 🎯 Для демонстрации жюри

### Покажи:
1. ✅ **Webhook принимает запросы** - отправь webhook, покажи логи
2. ✅ **Bull Dashboard** - открой http://localhost:3000/admin/queues, покажи задачи
3. ✅ **Telegram уведомления** - покажи сообщение в Telegram
4. ✅ **GitHub комментарии** - открой PR, покажи комментарий
5. ✅ **База данных** - покажи записи в БД
6. ✅ **Логи воркера** - покажи процесс обработки (Step 1-9)

### Говори:
- "Система автоматически анализирует PR через AI и статические правила"
- "Результаты отправляются в Telegram, Slack и GitHub"
- "Все задачи обрабатываются асинхронно через очередь BullMQ"
- "Bull Dashboard позволяет мониторить все задачи в реальном времени"


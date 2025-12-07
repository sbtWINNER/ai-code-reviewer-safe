# 🚀 Руководство по развертыванию AI Code Reviewer

## 📋 Варианты развертывания

### Вариант 1: Локальная демонстрация (РЕКОМЕНДУЕТСЯ для жюри)

**Плюсы:**
- ✅ Быстро и просто
- ✅ Не требует облачных сервисов
- ✅ Полный контроль
- ✅ Можно показать Bull Dashboard в реальном времени

**Минусы:**
- ⚠️ Нужен компьютер с Docker и Node.js
- ⚠️ Нужен ngrok для webhook (или показывать ручную отправку)

---

### Вариант 2: Railway.app (Облачный деплой)

**Плюсы:**
- ✅ Бесплатный tier (500 часов/месяц)
- ✅ Автоматический деплой из GitHub
- ✅ Поддержка PostgreSQL и Redis
- ✅ Простой интерфейс

**Минусы:**
- ⚠️ Нужна регистрация
- ⚠️ Может быть медленнее локального

---

## 🎬 Вариант 1: Локальная демонстрация (ДЛЯ ЖЮРИ)

### Шаг 1: Подготовка

1. **Убедись, что установлено:**
   - ✅ Docker Desktop (запущен)
   - ✅ Node.js 18+
   - ✅ Git

2. **Клонируй репозиторий:**
```bash
git clone <твой-репозиторий>
cd ai-code-reviewer-safe
```

3. **Настрой `.env` файл:**
```bash
# Скопируй пример
cp .env.example .env

# Заполни все переменные:
GITHUB_TOKEN=ghp_...
GITHUB_WEBHOOK_SECRET=mysupersecret
OPENAI_API_KEY=sk-...  # или оставь пустым для работы без AI
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=6400118613
SLACK_BOT_TOKEN=xoxb-...  # опционально
SLACK_CHANNEL_ID=C...     # опционально
REDIS_HOST=localhost
REDIS_PORT=6379
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/reviewer
```

---

### Шаг 2: Запуск системы

**Терминал 1 - Docker (Redis + PostgreSQL):**
```bash
docker-compose up -d
```

**Терминал 2 - Webhook сервер:**
```bash
npm install
npm start
```
Ожидаемый вывод: `🚀 Webhook server running at http://0.0.0.0:4000`

**Терминал 3 - Worker:**
```bash
npm run start:worker
```
Ожидаемый вывод: `Review worker started and waiting for jobs...`

**Терминал 4 - Bull Dashboard (опционально):**
```bash
npx ts-node src/server/bull-board.ts
```
Открой: http://localhost:3000/admin/queues

---

### Шаг 3: Демонстрация

**1. Покажи Health Check:**
```bash
curl http://localhost:4000/
```

**2. Отправь тестовый webhook:**
```bash
secret=$(grep ^GITHUB_WEBHOOK_SECRET .env | cut -d= -f2-)
body=$(cat payload.json)
sig=$(printf "%s" "$body" | openssl dgst -sha256 -hmac "$secret" | awk '{print "sha256="$2}')

curl -X POST http://localhost:4000/webhook/github \
  -H "x-github-event: pull_request" \
  -H "x-hub-signature-256: $sig" \
  -H "content-type: application/json" \
  --data "$body"
```

**3. Покажи результаты:**
- ✅ Bull Dashboard: http://localhost:3000/admin/queues
- ✅ Telegram: сообщение в чате
- ✅ GitHub PR: комментарий в PR #3
- ✅ Логи воркера: процесс обработки

---

## ☁️ Вариант 2: Railway.app (Облачный деплой)

### Шаг 1: Регистрация

1. Зайди на https://railway.app
2. Войди через GitHub
3. Создай новый проект

### Шаг 2: Настройка базы данных

1. **PostgreSQL:**
   - New → Database → PostgreSQL
   - Railway создаст БД автоматически
   - Скопируй `DATABASE_URL` из Variables

2. **Redis:**
   - New → Database → Redis
   - Скопируй `REDIS_HOST` и `REDIS_PORT`

### Шаг 3: Деплой приложения

1. **Подключи GitHub репозиторий:**
   - New → GitHub Repo
   - Выбери `ai-code-reviewer-safe`

2. **Настрой переменные окружения:**
   - Settings → Variables
   - Добавь все из `.env`:
     ```
     GITHUB_TOKEN=...
     GITHUB_WEBHOOK_SECRET=...
     OPENAI_API_KEY=...
     TELEGRAM_BOT_TOKEN=...
     TELEGRAM_CHAT_ID=...
     REDIS_HOST=... (из Redis сервиса)
     REDIS_PORT=... (из Redis сервиса)
     DATABASE_URL=... (из PostgreSQL сервиса)
     ```

3. **Настрой команды запуска:**
   - Settings → Deploy
   - Build Command: `npm install`
   - Start Command: `npm start`

4. **Создай второй сервис для воркера:**
   - New → GitHub Repo (тот же репозиторий)
   - Start Command: `npm run start:worker`
   - Те же переменные окружения

5. **Создай третий сервис для Bull Board:**
   - New → GitHub Repo (тот же репозиторий)
   - Start Command: `npx ts-node src/server/bull-board.ts`
   - Те же переменные окружения

### Шаг 4: Получи URL

1. Railway даст URL для каждого сервиса:
   - Webhook: `https://your-app.railway.app`
   - Bull Board: `https://your-board.railway.app`

2. **Настрой GitHub webhook:**
   - Репозиторий → Settings → Webhooks
   - Payload URL: `https://your-app.railway.app/webhook/github`
   - Secret: значение `GITHUB_WEBHOOK_SECRET`
   - Events: `Pull requests`, `Pushes`

---

## 📝 Чеклист для демонстрации

### Перед демонстрацией:
- [ ] Docker запущен
- [ ] Все сервисы запущены (webhook, worker, dashboard)
- [ ] `.env` настроен
- [ ] Telegram бот работает
- [ ] GitHub токен валиден
- [ ] Тестовый PR создан

### Во время демонстрации:
- [ ] Покажи архитектуру (3 сервиса)
- [ ] Покажи Bull Dashboard
- [ ] Отправь webhook
- [ ] Покажи обработку в логах
- [ ] Покажи результаты в Telegram
- [ ] Покажи комментарий в GitHub PR
- [ ] Покажи данные в БД

---

## 🎥 Скрипт для 2-минутного видео

См. файл `VIDEO_SCRIPT.md`

---

## 🔧 Troubleshooting

### Проблема: Docker не запускается
```bash
# Проверь статус
docker ps

# Перезапусти
docker-compose down
docker-compose up -d
```

### Проблема: Порт 4000 занят
```bash
# Измени порт в .env или в server.ts
PORT=4001
```

### Проблема: Redis не подключается
```bash
# Проверь, что Redis запущен
docker ps | grep redis

# Проверь подключение
docker exec -it reviewer-redis redis-cli ping
```

### Проблема: PostgreSQL не подключается
```bash
# Проверь, что PostgreSQL запущен
docker ps | grep postgres

# Проверь подключение
docker exec -it reviewer-db psql -U postgres -d reviewer -c "SELECT 1;"
```


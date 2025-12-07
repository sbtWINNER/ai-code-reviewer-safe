# 🤖 AI Code Reviewer

Автоматическая система анализа кода через AI и статические правила. Анализирует Pull Requests и отправляет результаты в Telegram, Slack и GitHub.

## 🚀 Быстрый старт (для тестирования)

### Требования
- ✅ Docker Desktop (запущен)
- ✅ Node.js 18+ 
- ✅ Git

### Шаг 1: Клонирование и установка

```bash
# Клонируй репозиторий
git clone <repository-url>
cd ai-code-reviewer-safe

# Установи зависимости
npm install
```

### Шаг 2: Настройка переменных окружения

```bash
# Скопируй пример файла
cp .env.example .env

# Открой .env и заполни обязательные переменные:
# - GITHUB_TOKEN (GitHub Personal Access Token с правами repo)
# - GITHUB_WEBHOOK_SECRET (любая строка для безопасности)
# - TELEGRAM_BOT_TOKEN (токен Telegram бота)
# - TELEGRAM_CHAT_ID (ID чата, куда отправлять)
```

**Минимальная конфигурация для теста:**
```env
GITHUB_TOKEN=ghp_ваш_токен
GITHUB_WEBHOOK_SECRET=test_secret_123
TELEGRAM_BOT_TOKEN=ваш_токен_бота
TELEGRAM_CHAT_ID=6400118613
OPENAI_API_KEY=  # опционально, можно оставить пустым
REDIS_HOST=localhost
REDIS_PORT=6379
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/reviewer
```

### Шаг 3: Запуск Docker контейнеров

```bash
# Запусти PostgreSQL и Redis
docker-compose up -d postgres redis

# Подожди 5 секунд, пока БД запустится
# Затем создай таблицы
npx prisma generate
npx prisma db push
```

### Шаг 4: Запуск сервисов

**Открой 3 терминала:**

**Терминал 1 - Webhook сервер:**
```bash
npm start
```
Ожидаемый вывод: `🚀 Webhook server running at http://0.0.0.0:4000`

**Терминал 2 - Worker (обработчик задач):**
```bash
npm run start:worker
```
Ожидаемый вывод: `Review worker started and waiting for jobs...`

**Терминал 3 - Bull Dashboard (мониторинг):**
```bash
npx ts-node src/server/bull-board.ts
```
Ожидаемый вывод: `✅ Bull Board running at http://localhost:3000/admin/queues`

### Шаг 5: Тестирование

**1. Проверь, что сервер работает:**
```bash
curl http://localhost:4000/
```
Должно вернуть: `Webhook server is running!`

**2. Открой Bull Dashboard:**
- Браузер: http://localhost:3000/admin/queues
- Должна быть очередь `review-queue`

**3. Отправь тестовый webhook:**
```bash
# Windows (PowerShell)
$secret = (Get-Content .env | Select-String "^GITHUB_WEBHOOK_SECRET=").ToString().Split('=')[1]
$body = Get-Content payload.json -Raw
$sig = [System.Convert]::ToBase64String([System.Security.Cryptography.HMACSHA256]::new([System.Text.Encoding]::UTF8.GetBytes($secret)).ComputeHash([System.Text.Encoding]::UTF8.GetBytes($body)))
$sig = "sha256=" + ([System.BitConverter]::ToString([System.Security.Cryptography.SHA256]::Create().ComputeHash([System.Text.Encoding]::UTF8.GetBytes($body + $secret))).Replace("-", "").ToLower())

# Или используй готовый скрипт (см. ниже)
```

**Или используй готовый скрипт:**
```bash
# Создай файл test-webhook.sh (Linux/Mac) или test-webhook.ps1 (Windows)
# См. раздел "Готовые скрипты" ниже
```

**4. Проверь результаты:**
- ✅ **Bull Dashboard**: задача должна появиться и завершиться
- ✅ **Telegram**: должно прийти сообщение
- ✅ **Логи воркера**: должны быть шаги [Step 1-9]

---

## 📋 Готовые скрипты для тестирования

### Windows (PowerShell) - `test-webhook.ps1`

```powershell
# test-webhook.ps1
$envContent = Get-Content .env
$secret = ($envContent | Where-Object { $_ -match "^GITHUB_WEBHOOK_SECRET=" }) -replace "GITHUB_WEBHOOK_SECRET=", ""
$body = Get-Content payload.json -Raw

# Генерируем подпись
$hmac = New-Object System.Security.Cryptography.HMACSHA256
$hmac.Key = [System.Text.Encoding]::UTF8.GetBytes($secret)
$hash = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($body))
$sig = "sha256=" + ([System.BitConverter]::ToString($hash) -replace "-", "").ToLower()

# Отправляем запрос
Invoke-RestMethod -Uri "http://localhost:4000/webhook/github" `
  -Method POST `
  -Headers @{
    "x-github-event" = "pull_request"
    "x-hub-signature-256" = $sig
    "content-type" = "application/json"
  } `
  -Body $body
```

**Использование:**
```powershell
.\test-webhook.ps1
```

### Linux/Mac (Bash) - `test-webhook.sh`

```bash
#!/bin/bash
# test-webhook.sh

secret=$(grep ^GITHUB_WEBHOOK_SECRET .env | cut -d= -f2-)
body=$(cat payload.json)
sig=$(printf "%s" "$body" | openssl dgst -sha256 -hmac "$secret" | awk '{print "sha256="$2}')

curl -X POST http://localhost:4000/webhook/github \
  -H "x-github-event: pull_request" \
  -H "x-hub-signature-256: $sig" \
  -H "content-type: application/json" \
  --data "$body"
```

**Использование:**
```bash
chmod +x test-webhook.sh
./test-webhook.sh
```

---

## 🔍 Что проверить

### ✅ Функциональность

1. **Webhook принимает запросы:**
   - `curl http://localhost:4000/` → `Webhook server is running!`
   - Отправка webhook → статус `OK`

2. **Worker обрабатывает задачи:**
   - Логи показывают: `[Step 1]`, `[Step 2]`, ... `[Step 9]`
   - Задача завершается: `✅ Completed review`

3. **Bull Dashboard показывает задачи:**
   - http://localhost:3000/admin/queues
   - Задачи в статусе `completed`

4. **Результаты отправляются:**
   - Telegram: сообщение приходит
   - GitHub: комментарий в PR (если настроен токен)
   - Slack: сообщение в канале (если настроен)

### 📊 База данных

```bash
# Подключись к PostgreSQL
docker exec -it reviewer-db psql -U postgres -d reviewer

# Проверь записи
SELECT * FROM "Review" ORDER BY id DESC LIMIT 5;
SELECT * FROM "PR" ORDER BY id DESC LIMIT 5;
SELECT * FROM "Repos" ORDER BY id DESC LIMIT 5;

# Выйди
\q
```

---

## 🛠️ Troubleshooting

### Проблема: Docker не запускается
```bash
# Проверь статус
docker ps

# Перезапусти
docker-compose down
docker-compose up -d postgres redis
```

### Проблема: Порт занят
```bash
# Измени порт в .env
PORT=4001
```

### Проблема: Redis не подключается
```bash
# Проверь, что Redis запущен
docker ps | grep redis

# Проверь подключение
docker exec -it reviewer-redis redis-cli ping
# Должно вернуть: PONG
```

### Проблема: PostgreSQL не подключается
```bash
# Проверь, что PostgreSQL запущен
docker ps | grep postgres

# Проверь подключение
docker exec -it reviewer-db psql -U postgres -d reviewer -c "SELECT 1;"
```

### Проблема: Telegram не работает
```bash
# Проверь переменные
node -r dotenv/config -e "console.log('TELEGRAM_BOT_TOKEN:', (process.env.TELEGRAM_BOT_TOKEN||'').slice(0,10)); console.log('TELEGRAM_CHAT_ID:', process.env.TELEGRAM_CHAT_ID);"
```

---

## 📁 Структура проекта

```
ai-code-reviewer-safe/
├── src/
│   ├── server/          # Webhook сервер
│   ├── jobs/            # Worker и задачи
│   ├── services/        # GitHub, AI, Slack, Telegram
│   ├── rules/           # Статические правила
│   └── config/          # Конфигурация
├── docker-compose.yml   # Docker контейнеры
├── .env                 # Переменные окружения (создай сам)
├── .env.example         # Пример переменных
└── README.md           # Этот файл
```

---

## 🎯 Основные компоненты

1. **Webhook Server** (`src/server/webhook.ts`)
   - Принимает webhook от GitHub
   - Верифицирует подпись
   - Добавляет задачи в очередь

2. **Worker** (`src/jobs/worker.ts`)
   - Обрабатывает задачи из очереди
   - Анализирует код через AI и правила
   - Отправляет результаты

3. **Bull Dashboard** (`src/server/bull-board.ts`)
   - Мониторинг очереди в реальном времени
   - Просмотр задач и их статусов

---

## 📝 Дополнительная информация

- **Полная документация**: `PROJECT_DOCUMENTATION.md`
- **Инструкция по деплою**: `DEPLOYMENT_GUIDE.md`
- **Скрипт для видео**: `VIDEO_SCRIPT.md`
- **Быстрый старт**: `QUICK_START.md`

---

## ❓ Вопросы?

Если что-то не работает:
1. Проверь логи всех терминалов
2. Убедись, что Docker запущен
3. Проверь переменные в `.env`
4. Смотри раздел Troubleshooting выше

---

## 📄 Лицензия

MIT

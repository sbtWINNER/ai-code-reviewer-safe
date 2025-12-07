# 🧪 Руководство по тестированию для жюри

## 📋 Чеклист для тестирования

### Подготовка (5 минут)

- [ ] Docker Desktop установлен и запущен
- [ ] Node.js 18+ установлен
- [ ] Репозиторий склонирован
- [ ] Зависимости установлены (`npm install`)
- [ ] Файл `.env` создан и заполнен
- [ ] Docker контейнеры запущены (`docker-compose up -d postgres redis`)

### Запуск системы (2 минуты)

- [ ] **Терминал 1**: `npm start` → сервер запущен
- [ ] **Терминал 2**: `npm run start:worker` → воркер запущен
- [ ] **Терминал 3**: `npx ts-node src/server/bull-board.ts` → dashboard запущен
- [ ] **Браузер**: http://localhost:3000/admin/queues открыт

### Тестирование функциональности (5 минут)

#### 1. Health Check
```bash
curl http://localhost:4000/
```
**Ожидаемый результат:** `Webhook server is running!`

#### 2. Отправка webhook

**Windows:**
```powershell
.\test-webhook.ps1
```

**Linux/Mac:**
```bash
chmod +x test-webhook.sh
./test-webhook.sh
```

**Ожидаемый результат:** `✅ Webhook отправлен успешно!`

#### 3. Проверка Bull Dashboard

- Открой http://localhost:3000/admin/queues
- Выбери очередь `review-queue`
- Должна появиться задача со статусом:
  - `waiting` → `active` → `completed`
- Кликни на задачу, чтобы увидеть детали

#### 4. Проверка логов воркера

В терминале 2 должны появиться логи:
```
[INFO] 🚀 Starting review for sbtWINNER/Rick-Morty PR #3
[INFO] [Step 1] Getting PR diff...
[INFO] [Step 1] ✅ Got diff (3272 chars)
[INFO] [Step 2] Getting PR files...
[INFO] [Step 2] ✅ Got 4 files
[INFO] [Step 3] Getting project profile...
[INFO] [Step 3] ✅ Got context
[INFO] [Step 4] Running AI analysis...
[INFO] [Step 5] Running static rules...
[INFO] [Step 6] Sending Slack message...
[INFO] [Step 7] Posting GitHub comment...
[INFO] [Step 8] Sending Telegram message...
[INFO] ✅ Completed review for PR #3
```

#### 5. Проверка результатов

**Telegram:**
- Открой Telegram
- Найди чат с ботом (ID: 6400118613)
- Должно прийти сообщение: `✅ AI Review Completed`

**GitHub (если настроен токен):**
- Открой PR #3 в репозитории `sbtWINNER/Rick-Morty`
- Вкладка "Conversation"
- Должен быть комментарий от бота

**База данных:**
```bash
docker exec -it reviewer-db psql -U postgres -d reviewer -c "SELECT id, summary FROM \"Review\" ORDER BY id DESC LIMIT 3;"
```

---

## ✅ Критерии успешного тестирования

### Обязательные проверки:

1. ✅ **Webhook принимает запросы**
   - Health check возвращает `Webhook server is running!`
   - Отправка webhook возвращает `OK`

2. ✅ **Worker обрабатывает задачи**
   - Задача появляется в Bull Dashboard
   - Логи показывают все шаги (Step 1-9)
   - Задача завершается успешно

3. ✅ **Результаты отправляются**
   - Telegram: сообщение приходит
   - GitHub: комментарий появляется (если настроен)
   - Slack: сообщение в канале (если настроен)

4. ✅ **База данных работает**
   - Записи сохраняются в таблицах `Review`, `PR`, `Repos`

### Дополнительные проверки:

5. ✅ **Bull Dashboard показывает задачи**
   - Очередь видна
   - Статусы задач обновляются
   - Детали задач доступны

6. ✅ **Обработка ошибок**
   - Если OpenAI недоступен, система продолжает работу
   - Ошибки логируются, но не останавливают процесс

---

## 🐛 Что делать, если что-то не работает

### Проблема: Docker не запускается
```bash
# Проверь статус
docker ps

# Перезапусти
docker-compose down
docker-compose up -d postgres redis
```

### Проблема: Сервер не запускается
- Проверь, что порт 4000 свободен
- Проверь переменные в `.env`
- Смотри логи в терминале

### Проблема: Worker не обрабатывает задачи
- Проверь, что Redis запущен: `docker ps | grep redis`
- Проверь подключение: `docker exec -it reviewer-redis redis-cli ping`
- Должно вернуть: `PONG`

### Проблема: Telegram не работает
- Проверь `TELEGRAM_BOT_TOKEN` в `.env`
- Проверь `TELEGRAM_CHAT_ID` в `.env`
- Убедись, что бот запущен и доступен

### Проблема: База данных не работает
- Проверь, что PostgreSQL запущен: `docker ps | grep postgres`
- Проверь подключение: `docker exec -it reviewer-db psql -U postgres -d reviewer -c "SELECT 1;"`
- Создай таблицы: `npx prisma db push`

---

## 📊 Оценка функциональности

### Базовый функционал (обязательно):
- [ ] Webhook принимает запросы
- [ ] Worker обрабатывает задачи
- [ ] Результаты отправляются в Telegram
- [ ] База данных сохраняет записи

### Расширенный функционал (желательно):
- [ ] Результаты отправляются в GitHub
- [ ] Результаты отправляются в Slack
- [ ] Bull Dashboard показывает задачи
- [ ] AI анализ работает (если настроен OpenAI)

### Дополнительные возможности:
- [ ] Обработка ошибок работает корректно
- [ ] Система масштабируется (можно запустить несколько воркеров)
- [ ] Логи информативны и понятны

---

## 📝 Отчет о тестировании

После тестирования заполни:

**Дата тестирования:** ___________

**Тестировал:** ___________

**Результаты:**
- Webhook: ✅ / ❌
- Worker: ✅ / ❌
- Telegram: ✅ / ❌
- GitHub: ✅ / ❌
- Slack: ✅ / ❌
- База данных: ✅ / ❌
- Bull Dashboard: ✅ / ❌

**Найденные проблемы:**
1. ___________
2. ___________

**Общая оценка:** ___________

---

## 💡 Советы для тестирования

1. **Начни с простого:** сначала проверь health check
2. **Смотри логи:** они покажут, где проблема
3. **Проверяй по шагам:** не переходи к следующему, пока не работает текущее
4. **Используй готовые скрипты:** `test-webhook.ps1` или `test-webhook.sh`
5. **Проверь Bull Dashboard:** он покажет статус всех задач

---

## 🎯 Ключевые моменты для оценки

1. **Архитектура:** система состоит из 3 компонентов (webhook, worker, dashboard)
2. **Асинхронность:** задачи обрабатываются через очередь (BullMQ)
3. **Масштабируемость:** можно запустить несколько воркеров
4. **Интеграции:** Telegram, Slack, GitHub
5. **Мониторинг:** Bull Dashboard для отслеживания задач
6. **Надежность:** обработка ошибок, fallback при недоступности AI


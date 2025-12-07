#!/bin/bash
# Bash скрипт для отправки тестового webhook
# Использование: ./test-webhook.sh

echo "🚀 Отправка тестового webhook..."

# Проверяем наличие файлов
if [ ! -f .env ]; then
    echo "❌ Ошибка: файл .env не найден"
    exit 1
fi

if [ ! -f payload.json ]; then
    echo "❌ Ошибка: файл payload.json не найден"
    exit 1
fi

# Получаем секрет из .env
secret=$(grep ^GITHUB_WEBHOOK_SECRET .env | cut -d= -f2-)

if [ -z "$secret" ]; then
    echo "❌ Ошибка: GITHUB_WEBHOOK_SECRET не найден в .env"
    exit 1
fi

# Читаем payload
body=$(cat payload.json)

# Генерируем подпись
sig=$(printf "%s" "$body" | openssl dgst -sha256 -hmac "$secret" | awk '{print "sha256="$2}')

echo "📝 Подпись: $sig"

# Отправляем запрос
response=$(curl -s -X POST http://localhost:4000/webhook/github \
  -H "x-github-event: pull_request" \
  -H "x-hub-signature-256: $sig" \
  -H "content-type: application/json" \
  --data "$body" \
  -w "\nHTTP_CODE:%{http_code}")

http_code=$(echo "$response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
body_response=$(echo "$response" | sed 's/HTTP_CODE:[0-9]*$//')

if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
    echo "✅ Webhook отправлен успешно! (HTTP $http_code)"
    echo "Ответ: $body_response"
else
    echo "❌ Ошибка при отправке webhook (HTTP $http_code)"
    echo "Ответ: $body_response"
    exit 1
fi


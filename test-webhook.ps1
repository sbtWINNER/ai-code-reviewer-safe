# PowerShell скрипт для отправки тестового webhook
# Использование: .\test-webhook.ps1

Write-Host "🚀 Отправка тестового webhook..." -ForegroundColor Cyan

# Читаем .env файл
$envContent = Get-Content .env -ErrorAction Stop
$secret = ($envContent | Where-Object { $_ -match "^GITHUB_WEBHOOK_SECRET=" }) -replace "GITHUB_WEBHOOK_SECRET=", ""

if ([string]::IsNullOrWhiteSpace($secret)) {
    Write-Host "❌ Ошибка: GITHUB_WEBHOOK_SECRET не найден в .env" -ForegroundColor Red
    exit 1
}

# Читаем payload
$body = Get-Content payload.json -Raw -ErrorAction Stop

# Генерируем подпись SHA256
$hmac = New-Object System.Security.Cryptography.HMACSHA256
$hmac.Key = [System.Text.Encoding]::UTF8.GetBytes($secret)
$hash = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($body))
$sig = "sha256=" + ([System.BitConverter]::ToString($hash) -replace "-", "").ToLower()

Write-Host "📝 Подпись: $sig" -ForegroundColor Gray

# Отправляем запрос
try {
    $response = Invoke-RestMethod -Uri "http://localhost:4000/webhook/github" `
        -Method POST `
        -Headers @{
            "x-github-event" = "pull_request"
            "x-hub-signature-256" = $sig
            "content-type" = "application/json"
        } `
        -Body $body `
        -ErrorAction Stop
    
    Write-Host "✅ Webhook отправлен успешно!" -ForegroundColor Green
    Write-Host "Ответ: $response" -ForegroundColor Gray
} catch {
    Write-Host "❌ Ошибка при отправке webhook:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}


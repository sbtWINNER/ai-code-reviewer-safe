import TelegramBot from 'node-telegram-bot-api';

const token = process.env.TELEGRAM_BOT_TOKEN || "";
export const chatId = process.env.TELEGRAM_CHAT_ID || "";

// Если нет токена или chatId — не инициализируем бота
export const bot = token && chatId ? new TelegramBot(token, { polling: false }) : null;

export function sendTelegramMessage(message: string) {
  if (!bot || !chatId) {
    console.warn("Telegram не настроен: TELEGRAM_BOT_TOKEN или TELEGRAM_CHAT_ID пусты");
    return;
  }
  bot.sendMessage(chatId, message)
     .then(() => console.log('Сообщение отправлено в Telegram'))
     .catch(err => console.error('Ошибка отправки в Telegram:', err));
}

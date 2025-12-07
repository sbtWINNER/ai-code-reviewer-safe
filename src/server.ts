import express from 'express';
import { Queue } from 'bullmq';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter'; // <-- используем адаптер
import { ExpressAdapter } from '@bull-board/express';
import { sendTelegramMessage } from './utils/telegram.ts';
import { config } from './config/env.ts';

const app = express();
app.use(express.json());

// Подключение очереди к Redis (используем конфиг вместо хардкода)
const reviewQueue = new Queue('review-queue', {
  connection: {
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    password: config.REDIS_PASSWORD || undefined,
  },
});

// Настройка BullBoard
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullMQAdapter(reviewQueue)], // <-- оборачиваем в BullMQAdapter
  serverAdapter,
});

app.use('/admin/queues', serverAdapter.getRouter());

// Эндпоинт для отправки кода
app.post('/review', async (req, res) => {
  const { code, repo, pr_number } = req.body;

  // Добавляем задачу в очередь
  await reviewQueue.add('review-job', { code, repo, pr_number });

  // Отправка Telegram уведомления
  await sendTelegramMessage(`Новый код на проверку!\nRepo: ${repo}\nPR: ${pr_number}\nCode: ${code}`);

  res.send({ status: 'ok', message: 'Код отправлен в очередь и Telegram' });
});

app.listen(process.env.PORT || 4000, async () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 4000}`);
  await sendTelegramMessage('Сервер запущен и готов принимать задания!');
});

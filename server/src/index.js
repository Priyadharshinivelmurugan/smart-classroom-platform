import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { setupLiveQuizSocket } from './socket/liveQuiz.js';
import { ensureDefaultAchievements } from './utils/gamification.js';

const startServer = async () => {
  await connectDB();
  await ensureDefaultAchievements();

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: 15000,
    pingTimeout: 20000,
  });

  setupLiveQuizSocket(io);

  server.listen(env.port, () => {
    console.log(`[Lectio API] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

startServer().catch((err) => {
  console.error('[Startup Failed]', err);
  process.exit(1);
});

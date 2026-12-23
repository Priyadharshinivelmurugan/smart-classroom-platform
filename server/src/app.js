import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { uploadsDir } from './middleware/upload.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import classRoutes from './routes/class.routes.js';
import studentRoutes from './routes/student.routes.js';
import questionRoutes from './routes/question.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import sessionRoutes from './routes/session.routes.js';
import resultRoutes from './routes/result.routes.js';
import assignmentRoutes from './routes/assignment.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import doubtRoutes from './routes/doubt.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import gamificationRoutes from './routes/gamification.routes.js';
import learningRoutes from './routes/learning.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import reportRoutes from './routes/report.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

export const createApp = () => {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Rate limiting on auth endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    message: { message: 'Too many authentication attempts. Please try again later.' },
  });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register/student', authLimiter);
  app.use('/api/auth/register/teacher', authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);
  app.use('/api/auth/reset-password', authLimiter);
  app.use('/api/auth/resend-verification', authLimiter);

  // Uploaded files
  app.use('/uploads', express.static(uploadsDir));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'lectio-api', timestamp: new Date().toISOString() });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/classes', classRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/questions', questionRoutes);
  app.use('/api/quizzes', quizRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/results', resultRoutes);
  app.use('/api/assignments', assignmentRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/doubts', doubtRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/gamification', gamificationRoutes);
  app.use('/api/learning', learningRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

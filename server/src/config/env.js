import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lectio',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'lectio_dev_secret_change_in_production_2026'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  teacherInviteCode: process.env.TEACHER_INVITE_CODE || '',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'Lectio <no-reply@lectio.app>',
  },
  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    apiUrl: process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email',
  },
  ai: {
    apiKey: process.env.AI_API_KEY || '',
    apiUrl: process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
  },
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 8,
};

export const isBrevoConfigured = () => Boolean(env.brevo.apiKey);
export const isSmtpConfigured = () => Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
export const isEmailConfigured = () => isBrevoConfigured() || isSmtpConfigured();
export const isEmailVerificationRequired = () =>
  Boolean(isEmailConfigured() || process.env.REQUIRE_EMAIL_VERIFICATION === 'true');
export const isAiConfigured = () => Boolean(env.ai.apiKey && env.ai.apiUrl);

if (env.nodeEnv === 'production' && !env.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production environment.');
}

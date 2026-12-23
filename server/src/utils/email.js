import nodemailer from 'nodemailer';
import { env, isEmailConfigured } from '../config/env.js';

let cachedTransporter = null;

const getTransporter = () => {
  if (!isEmailConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[Email] SMTP not configured. Skipped email to ${to}: "${subject}"`);
    return {
      sent: false,
      configured: false,
      message: 'Email service is not configured yet. Set SMTP variables in server/.env.',
    };
  }
  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });
  return { sent: true, configured: true };
};

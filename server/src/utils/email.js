import nodemailer from 'nodemailer';
import { env, isBrevoConfigured, isEmailConfigured, isSmtpConfigured } from '../config/env.js';

const BREVO_TIMEOUT_MS = 15000;
let cachedTransporter = null;

/**
 * Parses EMAIL_FROM values like:
 * - "Smart Classroom Platform <sender@example.com>"
 * - "sender@example.com"
 */
const parseSenderAddress = (rawFrom) => {
  const value = String(rawFrom || '').trim();
  const angleMatch = value.match(/^(?:"?([^"<]+?)"?\s*)?<([^>\s]+@[^>\s]+)>$/);
  if (angleMatch) {
    const name = (angleMatch[1] || '').trim();
    const email = angleMatch[2].trim();
    return name ? { name, email } : { email };
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { email: value };
  }
  const err = new Error(
    'EMAIL_FROM must contain a valid sender email address verified in Brevo (e.g. "Smart Classroom Platform <sender@yourdomain.com>").'
  );
  err.statusCode = 500;
  throw err;
};

const sendViaBrevo = async ({ to, subject, html, text }) => {
  let apiUrl;
  try {
    apiUrl = new URL(env.brevo.apiUrl);
  } catch {
    const err = new Error('BREVO_API_URL is not a valid URL.');
    err.statusCode = 500;
    throw err;
  }
  if (!['http:', 'https:'].includes(apiUrl.protocol)) {
    const err = new Error('BREVO_API_URL must use http or https protocol.');
    err.statusCode = 500;
    throw err;
  }

  const sender = parseSenderAddress(env.smtp.from);
  const payload = {
    sender,
    to: [{ email: String(to).trim() }],
    subject,
    ...(html ? { htmlContent: html } : {}),
    ...(text ? { textContent: text } : {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BREVO_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(apiUrl.toString(), {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'api-key': env.brevo.apiKey,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Brevo email API request timed out.');
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }
    const netErr = new Error('Could not reach the Brevo email API.');
    netErr.statusCode = 502;
    throw netErr;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const reason = data?.message || data?.code || `HTTP ${res.status}`;
    const err = new Error(`Brevo email API rejected the request (${res.status}): ${String(reason).slice(0, 180)}`);
    err.statusCode = 502;
    throw err;
  }

  return { sent: true, configured: true, provider: 'brevo' };
};

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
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
  if (isBrevoConfigured()) {
    return sendViaBrevo({ to, subject, html, text });
  }

  const transporter = getTransporter();
  if (!transporter || !isEmailConfigured()) {
    console.warn(`[Email] No email provider configured. Skipped email to ${to}: "${subject}"`);
    return {
      sent: false,
      configured: false,
      message: 'Email service is not configured yet. Configure BREVO_API_KEY (recommended on Render Free) or SMTP variables.',
    };
  }
  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });
  return { sent: true, configured: true, provider: 'smtp' };
};

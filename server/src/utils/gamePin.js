import crypto from 'crypto';
import { QuizSession } from '../models/index.js';

export const generateUniqueGamePin = async () => {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const pin = String(crypto.randomInt(100000, 999999));
    const existing = await QuizSession.findOne({
      gamePin: pin,
      status: { $ne: 'ended' },
    }).lean();
    if (!existing) return pin;
  }
  throw new Error('Could not generate a unique Game PIN. Please try again.');
};

export const generateClassCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
};

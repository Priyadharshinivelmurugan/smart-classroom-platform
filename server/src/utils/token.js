import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export const signAuthToken = (user, rememberMe = false) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: rememberMe ? env.jwtRememberExpiresIn : env.jwtExpiresIn,
  });

export const verifyAuthToken = (token) => jwt.verify(token, env.jwtSecret);

export const generateRandomToken = () => {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
};

export const hashToken = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

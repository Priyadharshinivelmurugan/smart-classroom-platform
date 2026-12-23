import jwt from 'jsonwebtoken';
import { env, isEmailConfigured, isEmailVerificationRequired } from '../config/env.js';
import { User } from '../models/index.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    let token = '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please sign in.' });
    }
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account not found or deactivated.' });
    }
    if (user.role === 'teacher' && !user.isApproved) {
      return res.status(403).json({
        code: 'TEACHER_PENDING_APPROVAL',
        message: 'Your teacher account is awaiting approval from an administrator.',
      });
    }
    if (isEmailVerificationRequired() && !user.isEmailVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        emailServiceConfigured: isEmailConfigured(),
        message: 'Please verify your email address before accessing your workspace.',
      });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    }
    return res.status(401).json({ message: 'Invalid authentication token.' });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      message: 'You do not have permission to access this resource.',
    });
  }
  next();
};

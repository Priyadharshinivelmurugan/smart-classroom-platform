import express from 'express';
import { body } from 'express-validator';
import { User } from '../models/index.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateRandomToken, hashToken, signAuthToken } from '../utils/token.js';
import { sendEmail } from '../utils/email.js';
import { env, isEmailConfigured, isEmailVerificationRequired } from '../config/env.js';
import { uploadImage, formatUploadedFile } from '../middleware/upload.js';

const router = express.Router();

// POST /api/auth/register/student
router.post(
  '/register/student',
  [
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required.'),
    body('studentId').trim().isLength({ min: 2, max: 40 }).withMessage('Student ID is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('department').trim().notEmpty().withMessage('Department is required.'),
    body('className').trim().notEmpty().withMessage('Class is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const { fullName, studentId, email, password, department, className } = req.body;
    const normalizedId = String(studentId).trim().toUpperCase();

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const existingSid = await User.findOne({ studentId: normalizedId });
    if (existingSid) {
      return res.status(409).json({ message: 'This Student ID is already registered.' });
    }

    const { raw, hash } = generateRandomToken();
    const user = await User.create({
      fullName,
      studentId: normalizedId,
      email,
      password,
      department,
      className,
      role: 'student',
      isApproved: true,
      emailVerifyToken: hash,
      emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = `${env.clientUrl}/verify-email?token=${raw}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Verify your Lectio student account',
      text: `Welcome to Lectio, ${user.fullName}. Verify your email: ${verifyUrl}`,
      html: `<p>Welcome to <strong>Lectio</strong>, ${user.fullName}.</p><p>Click below to verify your email address:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    const verificationRequired = isEmailVerificationRequired();
    res.status(201).json({
      message: emailResult.sent
        ? 'Student account created. Please check your inbox and verify your email before signing in.'
        : 'Student account created, but email verification could not be sent because SMTP is not configured on this server. Your account remains unverified until email is configured.',
      verificationRequired,
      emailServiceConfigured: emailResult.configured,
      user: user.toSafeObject(),
    });
  })
);

// POST /api/auth/register/teacher (controlled registration with invite code or approval queue)
router.post(
  '/register/teacher',
  [
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('institutionName').trim().notEmpty().withMessage('Institution name is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const { fullName, email, password, institutionName, inviteCode = '' } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const codeValid =
      Boolean(env.teacherInviteCode) &&
      String(inviteCode).trim() === String(env.teacherInviteCode).trim();

    const { raw, hash } = generateRandomToken();
    const user = await User.create({
      fullName,
      email,
      password,
      institutionName,
      role: 'teacher',
      isApproved: codeValid,
      emailVerifyToken: hash,
      emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = `${env.clientUrl}/verify-email?token=${raw}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Verify your Lectio educator account',
      text: `Hello ${user.fullName}, verify your educator email: ${verifyUrl}`,
      html: `<p>Hello <strong>${user.fullName}</strong>,</p><p>Verify your educator email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    const verificationRequired = isEmailVerificationRequired();
    if (!codeValid) {
      const pendingMessage = verificationRequired
        ? emailResult.sent
          ? 'Teacher registration received. Please check your inbox to verify your email, and wait for an approved administrator to activate your account.'
          : 'Teacher registration received and is pending administrator approval, but email verification is required and could not be sent because SMTP is unavailable. Contact your administrator.'
        : 'Teacher registration received. Your account is pending approval by an authorized administrator.';

      return res.status(201).json({
        pendingApproval: true,
        verificationRequired,
        emailServiceConfigured: emailResult.configured,
        emailSent: emailResult.sent,
        message: pendingMessage,
      });
    }

    const approvedMessage = verificationRequired
      ? emailResult.sent
        ? 'Faculty registration successful. Your account is approved. Please check your inbox to verify your email before signing in.'
        : 'Your account was created, but email verification is required and the verification email could not be sent because SMTP is unavailable. Do not sign in until email verification is available; contact your administrator.'
      : 'Faculty registration successful. Your account is approved. You can now sign in.';

    res.status(201).json({
      pendingApproval: false,
      verificationRequired,
      emailServiceConfigured: emailResult.configured,
      emailSent: emailResult.sent,
      message: approvedMessage,
      user: user.toSafeObject(),
    });
  })
);

// POST /api/auth/login (supports Teacher email & Student email OR Student ID)
router.post(
  '/login',
  [
    body('identifier').trim().notEmpty().withMessage('Email or Student ID is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const { identifier, password, role, rememberMe = false } = req.body;
    const rawId = String(identifier).trim();

    let query;
    if (role === 'teacher') {
      query = { email: rawId.toLowerCase(), role: 'teacher' };
    } else if (role === 'student') {
      query = rawId.includes('@')
        ? { email: rawId.toLowerCase(), role: 'student' }
        : { studentId: rawId.toUpperCase(), role: 'student' };
    } else {
      query = rawId.includes('@')
        ? { email: rawId.toLowerCase() }
        : { studentId: rawId.toUpperCase() };
    }

    const user = await User.findOne(query).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials. Please try again.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials. Please try again.' });
    }

    if (user.role === 'teacher' && !user.isApproved) {
      return res.status(403).json({
        code: 'TEACHER_PENDING_APPROVAL',
        message: 'Your teacher account is still pending approval. Contact your institution admin.',
      });
    }

    if (isEmailVerificationRequired() && !user.isEmailVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        emailServiceConfigured: isEmailConfigured(),
        message: isEmailConfigured()
          ? 'Please verify your email address before signing in. You can request a new verification link below.'
          : 'Email verification is required, but SMTP is not configured on this server. Contact your administrator.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(user, Boolean(rememberMe));
    res.json({
      message: 'Signed in successfully.',
      token,
      emailServiceConfigured: isEmailConfigured(),
      emailVerificationRequired: isEmailVerificationRequired(),
      user: user.toSafeObject(),
    });
  })
);

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  res.json({
    user: req.user,
    emailServiceConfigured: isEmailConfigured(),
    emailVerificationRequired: isEmailVerificationRequired(),
  });
});

// POST /api/auth/resend-verification
router.post(
  '/resend-verification',
  [body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address.')],
  handleValidation,
  asyncHandler(async (req, res) => {
    if (!isEmailConfigured()) {
      return res.status(503).json({
        emailServiceConfigured: false,
        message:
          'Verification email cannot be sent because SMTP email service is not configured in server/.env yet.',
      });
    }

    const user = await User.findOne({ email: req.body.email });
    if (user && !user.isEmailVerified && user.isActive) {
      const { raw, hash } = generateRandomToken();
      user.emailVerifyToken = hash;
      user.emailVerifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();

      const verifyUrl = `${env.clientUrl}/verify-email?token=${raw}`;
      await sendEmail({
        to: user.email,
        subject: 'Verify your Lectio account',
        text: `Verify your Lectio email (valid for 24 hours): ${verifyUrl}`,
        html: `<p>Hello <strong>${user.fullName}</strong>,</p><p>Click below to verify your email address (valid for 24 hours):</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
      });
    }

    res.json({
      emailServiceConfigured: true,
      message:
        'If an unverified account exists for that email, a new verification link has been sent.',
    });
  })
);

// PATCH /api/auth/profile
router.patch(
  '/profile',
  protect,
  uploadImage.single('avatar'),
  asyncHandler(async (req, res) => {
    const allowed = ['fullName', 'bio', 'department', 'className', 'institutionName', 'designation', 'themePreference'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (req.body.notificationPrefs) {
      try {
        updates.notificationPrefs =
          typeof req.body.notificationPrefs === 'string'
            ? JSON.parse(req.body.notificationPrefs)
            : req.body.notificationPrefs;
      } catch {
        return res.status(400).json({ message: 'Invalid notification preferences payload.' });
      }
    }
    if (req.file) {
      updates.avatarUrl = formatUploadedFile(req.file).url;
    }

    const updated = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true });
    res.json({ message: 'Profile updated.', user: updated.toSafeObject() });
  })
);

// POST /api/auth/change-password
router.post(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+password');
    const match = await user.comparePassword(req.body.currentPassword);
    if (!match) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = req.body.newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  })
);

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address.')],
  handleValidation,
  asyncHandler(async (req, res) => {
    // Check SMTP availability before querying the user to avoid account enumeration
    if (!isEmailConfigured()) {
      return res.status(503).json({
        message:
          'Password reset email cannot be sent because SMTP email service is not configured in server/.env yet.',
        emailServiceConfigured: false,
      });
    }

    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.json({
        message: 'If an account exists for that email, a password reset link has been sent.',
        emailServiceConfigured: true,
      });
    }

    const { raw, hash } = generateRandomToken();
    user.resetPasswordToken = hash;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${raw}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your Lectio password',
      text: `Reset your password (valid for 1 hour): ${resetUrl}`,
      html: `<p>You requested a password reset for your <strong>Lectio</strong> account.</p><p><a href="${resetUrl}">Reset Password</a> (valid for 1 hour)</p>`,
    });

    res.json({
      message: 'If an account exists for that email, a password reset link has been sent.',
      emailServiceConfigured: true,
    });
  })
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const hash = hashToken(req.body.token);
    const user = await User.findOne({
      resetPasswordToken: hash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. You can now sign in.' });
  })
);

// POST /api/auth/verify-email
router.post(
  '/verify-email',
  [body('token').notEmpty().withMessage('Verification token is required.')],
  handleValidation,
  asyncHandler(async (req, res) => {
    const hash = hashToken(req.body.token);
    const user = await User.findOne({
      emailVerifyToken: hash,
      emailVerifyExpires: { $gt: new Date() },
    }).select('+emailVerifyToken +emailVerifyExpires');

    if (!user) {
      return res.status(400).json({ message: 'Verification link is invalid or has expired.' });
    }

    user.isEmailVerified = true;
    user.emailVerifyToken = undefined;
    user.emailVerifyExpires = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully.' });
  })
);

export default router;

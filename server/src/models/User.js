import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const notificationPrefsSchema = new mongoose.Schema(
  {
    quizAlerts: { type: Boolean, default: true },
    assignmentAlerts: { type: Boolean, default: true },
    announcementAlerts: { type: Boolean, default: true },
    doubtReplies: { type: Boolean, default: true },
    emailUpdates: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ['teacher', 'student'],
      required: true,
    },
    // Teacher/Admin approval workflow (controlled registration)
    isApproved: {
      type: Boolean,
      default: function () {
        return this.role === 'student';
      },
    },
    // Student-specific fields
    studentId: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      unique: true,
    },
    department: { type: String, trim: true, default: '' },
    className: { type: String, trim: true, default: '' },
    // Teacher-specific fields
    institutionName: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: 'Educator' },
    // Shared profile
    avatarUrl: { type: String, default: '' },
    bio: { type: String, maxlength: 300, default: '' },
    // Auth & verification
    isEmailVerified: { type: Boolean, default: false },
    emailVerifyToken: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    lastLoginAt: { type: Date },
    // Gamification (students)
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    streak: { type: Number, default: 0, min: 0 },
    longestStreak: { type: Number, default: 0, min: 0 },
    lastActivityDate: { type: Date },
    weeklyXp: { type: Number, default: 0 },
    monthlyXp: { type: Number, default: 0 },
    // Mistake notebook references (questions student answered incorrectly)
    mistakeNotebook: [
      {
        question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
        quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' },
        topic: { type: String, default: 'General' },
        lastWrongAnswer: { type: mongoose.Schema.Types.Mixed },
        wrongCount: { type: Number, default: 1 },
        resolved: { type: Boolean, default: false },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    // Settings
    themePreference: {
      type: String,
      enum: ['light', 'slate'],
      default: 'light',
    },
    notificationPrefs: {
      type: notificationPrefsSchema,
      default: () => ({}),
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ xp: -1 });
userSchema.index({ weeklyXp: -1 });
userSchema.index({ monthlyXp: -1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  delete obj.emailVerifyToken;
  delete obj.emailVerifyExpires;
  return obj;
};

export const User = mongoose.model('User', userSchema);

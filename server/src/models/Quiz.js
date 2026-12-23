import mongoose from 'mongoose';

const quizQuestionRefSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    order: { type: Number, required: true },
    marks: { type: Number, default: 10, min: 1 },
    timeLimit: { type: Number, default: 30, min: 5 },
  },
  { _id: false }
);

const answerSettingsSchema = new mongoose.Schema(
  {
    showAnswersImmediately: { type: Boolean, default: false },
    showAnswersAfterQuiz: { type: Boolean, default: true },
    showExplanations: { type: Boolean, default: true },
    allowLaterReview: { type: Boolean, default: true },
  },
  { _id: false }
);

const powerUpSettingsSchema = new mongoose.Schema(
  {
    fiftyFifty: { type: Boolean, default: true },
    extraTime: { type: Boolean, default: true },
    hint: { type: Boolean, default: true },
    secondChance: { type: Boolean, default: false },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
      maxlength: 160,
    },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    subject: { type: String, trim: true, default: 'General' },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    mode: {
      type: String,
      enum: [
        'live_battle',
        'practice',
        'team_battle',
        'homework',
        'speed_challenge',
        'scheduled',
        'daily_challenge',
      ],
      default: 'live_battle',
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'scheduled', 'archived'],
      default: 'draft',
    },
    questions: [quizQuestionRefSchema],
    totalMarks: { type: Number, default: 0 },
    scheduledStart: { type: Date, default: null },
    scheduledEnd: { type: Date, default: null },
    shuffleQuestions: { type: Boolean, default: false },
    shuffleOptions: { type: Boolean, default: false },
    allowPowerUps: { type: Boolean, default: true },
    powerUps: {
      type: powerUpSettingsSchema,
      default: () => ({}),
    },
    answerSettings: {
      type: answerSettingsSchema,
      default: () => ({}),
    },
    reviewMode: {
      type: String,
      enum: ['instant', 'end_of_quiz', 'detailed'],
      default: 'end_of_quiz',
    },
    passPercentage: { type: Number, default: 50, min: 0, max: 100 },
    dailyDate: { type: String, default: null }, // YYYY-MM-DD for daily challenge
    // Private student-generated revision quizzes stay isolated from class/teacher lists
    isPersonalRevision: { type: Boolean, default: false },
    ownerStudent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

quizSchema.index({ teacher: 1, status: 1, createdAt: -1 });
quizSchema.index({ classId: 1, status: 1 });
quizSchema.index({ mode: 1, status: 1 });

quizSchema.methods.recalculateTotalMarks = function () {
  this.totalMarks = this.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
};

export const Quiz = mongoose.model('Quiz', quizSchema);

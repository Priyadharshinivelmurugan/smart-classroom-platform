import mongoose from 'mongoose';

const topicBreakdownSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    total: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizSession',
      default: null,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
        'revision',
      ],
      default: 'practice',
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },
    totalQuestions: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    marksEarned: { type: Number, default: 0 },
    speedBonusTotal: { type: Number, default: 0 },
    scoreWithBonus: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    unansweredCount: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
    averageResponseTimeMs: { type: Number, default: 0 },
    rank: { type: Number, default: null },
    xpEarned: { type: Number, default: 0 },
    teamName: { type: String, default: '' },
    topicBreakdown: [topicBreakdownSchema],
    powerUpsUsed: [{ type: String }],
    answers: [
      {
        question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
        selectedAnswers: [{ type: String }],
        isCorrect: { type: Boolean, default: false },
        isUnanswered: { type: Boolean, default: false },
        marksEarned: { type: Number, default: 0 },
        maxMarks: { type: Number, default: 10 },
        speedBonus: { type: Number, default: 0 },
        responseTimeMs: { type: Number, default: 0 },
        topic: { type: String, default: 'General' },
        powerUpUsed: { type: String, default: null },
      },
    ],
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

resultSchema.index({ user: 1, completedAt: -1 });
resultSchema.index({ quiz: 1, scoreWithBonus: -1 });
resultSchema.index({ classId: 1, createdAt: -1 });
resultSchema.index({ session: 1, user: 1 });

export const Result = mongoose.model('Result', resultSchema);

import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    result: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Result',
      default: null,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizSession',
      default: null,
    },
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    selectedAnswers: {
      type: [String],
      default: [],
    },
    isCorrect: { type: Boolean, default: false },
    isUnanswered: { type: Boolean, default: false },
    marksEarned: { type: Number, default: 0 },
    maxMarks: { type: Number, default: 10 },
    speedBonus: { type: Number, default: 0 },
    responseTimeMs: { type: Number, default: 0 },
    topic: { type: String, default: 'General' },
    powerUpUsed: { type: String, default: null },
    attemptNumber: { type: Number, default: 1 },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate submissions in a live session for the same question & student
answerSchema.index(
  { session: 1, question: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: { session: { $type: 'objectId' } },
  }
);
answerSchema.index({ user: 1, topic: 1 });
answerSchema.index({ quiz: 1, question: 1 });

export const Answer = mongoose.model('Answer', answerSchema);

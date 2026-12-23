import mongoose from 'mongoose';

const quizSessionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    gamePin: {
      type: String,
      required: true,
      unique: true,
      length: 6,
    },
    mode: {
      type: String,
      enum: ['live_battle', 'team_battle', 'speed_challenge'],
      default: 'live_battle',
    },
    status: {
      type: String,
      enum: ['lobby', 'active', 'paused', 'question_review', 'ended'],
      default: 'lobby',
    },
    currentQuestionIndex: { type: Number, default: -1 },
    questionStartedAt: { type: Date, default: null },
    questionEndsAt: { type: Date, default: null },
    pausedAt: { type: Date, default: null },
    remainingMsOnPause: { type: Number, default: 0 },
    teams: [
      {
        name: { type: String, required: true },
        color: { type: String, default: '#5548C8' },
        score: { type: Number, default: 0 },
      },
    ],
    answerSettingsSnapshot: {
      showAnswersImmediately: { type: Boolean, default: true },
      showAnswersAfterQuiz: { type: Boolean, default: true },
      showExplanations: { type: Boolean, default: true },
      allowLaterReview: { type: Boolean, default: true },
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

quizSessionSchema.index({ host: 1, status: 1, createdAt: -1 });
quizSessionSchema.index({ status: 1 });

export const QuizSession = mongoose.model('QuizSession', quizSessionSchema);

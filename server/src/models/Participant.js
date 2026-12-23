import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizSession',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    displayName: { type: String, required: true, trim: true },
    teamName: { type: String, default: '' },
    socketId: { type: String, default: '' },
    connected: { type: Boolean, default: true },
    score: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    totalResponseTimeMs: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    powerUpsUsed: [{ type: String }],
    joinedAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

participantSchema.index({ session: 1, user: 1 }, { unique: true });
participantSchema.index({ session: 1, score: -1 });

export const Participant = mongoose.model('Participant', participantSchema);

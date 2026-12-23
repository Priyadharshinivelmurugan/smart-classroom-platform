import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ['quizzes', 'streak', 'accuracy', 'social', 'milestone'],
      default: 'milestone',
    },
    icon: { type: String, default: 'award' },
    xpReward: { type: Number, default: 50 },
    unlockedBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        unlockedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const Achievement = mongoose.model('Achievement', achievementSchema);

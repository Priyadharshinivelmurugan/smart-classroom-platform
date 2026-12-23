import { Achievement, Notification, Result, User } from '../models/index.js';
import { calculateLevel } from './scoring.js';

export const DEFAULT_ACHIEVEMENTS = [
  {
    code: 'FIRST_QUIZ',
    title: 'First Step',
    description: 'Complete your first quiz on Lectio.',
    category: 'quizzes',
    icon: 'flag',
    xpReward: 50,
  },
  {
    code: 'FIVE_QUIZZES',
    title: 'Steady Learner',
    description: 'Complete 5 quizzes across any mode.',
    category: 'quizzes',
    icon: 'book-open',
    xpReward: 120,
  },
  {
    code: 'PERFECT_SCORE',
    title: 'Precision Scholar',
    description: 'Achieve 100% accuracy on a quiz with at least 3 questions.',
    category: 'accuracy',
    icon: 'target',
    xpReward: 150,
  },
  {
    code: 'STREAK_3',
    title: 'Consistent Habit',
    description: 'Maintain a 3-day learning streak.',
    category: 'streak',
    icon: 'flame',
    xpReward: 80,
  },
  {
    code: 'STREAK_7',
    title: 'Week Warrior',
    description: 'Maintain a 7-day learning streak.',
    category: 'streak',
    icon: 'zap',
    xpReward: 200,
  },
  {
    code: 'LEVEL_5',
    title: 'Rising Strategist',
    description: 'Reach Level 5 by earning XP.',
    category: 'milestone',
    icon: 'award',
    xpReward: 180,
  },
  {
    code: 'LIVE_PODIUM',
    title: 'Podium Finish',
    description: 'Finish in the top 3 of a live classroom session.',
    category: 'social',
    icon: 'trophy',
    xpReward: 140,
  },
];

export const ensureDefaultAchievements = async () => {
  for (const badge of DEFAULT_ACHIEVEMENTS) {
    await Achievement.updateOne({ code: badge.code }, { $setOnInsert: badge }, { upsert: true });
  }
};

export const awardXpAndCheckAchievements = async ({ userId, xpGain = 0, result = null }) => {
  const user = await User.findById(userId);
  if (!user || user.role !== 'student') return { xpAwarded: 0, newBadges: [] };

  // Update daily streak
  const todayStr = new Date().toISOString().slice(0, 10);
  const lastStr = user.lastActivityDate ? user.lastActivityDate.toISOString().slice(0, 10) : null;
  if (lastStr !== todayStr) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    user.streak = lastStr === yesterday ? (user.streak || 0) + 1 : 1;
    user.longestStreak = Math.max(user.longestStreak || 0, user.streak);
    user.lastActivityDate = new Date();
  }

  user.xp = (user.xp || 0) + Math.max(0, Math.round(xpGain));
  user.weeklyXp = (user.weeklyXp || 0) + Math.max(0, Math.round(xpGain));
  user.monthlyXp = (user.monthlyXp || 0) + Math.max(0, Math.round(xpGain));
  user.level = calculateLevel(user.xp).level;

  await ensureDefaultAchievements();

  const totalCompleted = await Result.countDocuments({ user: userId, status: 'completed' });
  const eligibleCodes = [];
  if (totalCompleted >= 1) eligibleCodes.push('FIRST_QUIZ');
  if (totalCompleted >= 5) eligibleCodes.push('FIVE_QUIZZES');
  if (result && result.accuracy === 100 && result.totalQuestions >= 3) {
    eligibleCodes.push('PERFECT_SCORE');
  }
  if (user.streak >= 3) eligibleCodes.push('STREAK_3');
  if (user.streak >= 7) eligibleCodes.push('STREAK_7');
  if (user.level >= 5) eligibleCodes.push('LEVEL_5');
  if (result && result.session && result.rank && result.rank <= 3) {
    eligibleCodes.push('LIVE_PODIUM');
  }

  const newBadges = [];
  if (eligibleCodes.length > 0) {
    const achievements = await Achievement.find({ code: { $in: eligibleCodes } });
    for (const ach of achievements) {
      const alreadyHas = ach.unlockedBy.some((u) => u.user.toString() === userId.toString());
      if (!alreadyHas) {
        ach.unlockedBy.push({ user: userId, unlockedAt: new Date() });
        await ach.save();
        user.xp += ach.xpReward;
        user.weeklyXp += ach.xpReward;
        user.monthlyXp += ach.xpReward;
        user.level = calculateLevel(user.xp).level;
        newBadges.push({ code: ach.code, title: ach.title, xpReward: ach.xpReward });
        await Notification.create({
          user: userId,
          type: 'achievement',
          title: `Badge Unlocked: ${ach.title}`,
          message: `${ach.description} (+${ach.xpReward} XP)`,
          link: '/student/achievements',
        });
      }
    }
  }

  await user.save();
  const levelInfo = calculateLevel(user.xp);
  return {
    xpAwarded: Math.max(0, Math.round(xpGain)),
    totalXp: user.xp,
    level: levelInfo.level,
    levelProgress: {
      currentLevelBase: levelInfo.currentLevelBase,
      nextLevelXp: levelInfo.nextLevelXp,
      progressPercent: levelInfo.progressPercent,
    },
    streak: user.streak,
    newBadges,
  };
};

export const recordMistakes = async (userId, quizId, evaluatedAnswers = []) => {
  const user = await User.findById(userId);
  if (!user || user.role !== 'student') return;

  for (const ans of evaluatedAnswers) {
    const qId = String(ans.question);
    const existingIdx = user.mistakeNotebook.findIndex(
      (m) => m.question && m.question.toString() === qId
    );
    if (!ans.isCorrect) {
      if (existingIdx >= 0) {
        user.mistakeNotebook[existingIdx].wrongCount += 1;
        user.mistakeNotebook[existingIdx].lastWrongAnswer = ans.selectedAnswers;
        user.mistakeNotebook[existingIdx].resolved = false;
        user.mistakeNotebook[existingIdx].updatedAt = new Date();
      } else {
        user.mistakeNotebook.push({
          question: ans.question,
          quiz: quizId,
          topic: ans.topic || 'General',
          lastWrongAnswer: ans.selectedAnswers,
          wrongCount: 1,
          resolved: false,
          updatedAt: new Date(),
        });
      }
    } else if (existingIdx >= 0) {
      user.mistakeNotebook[existingIdx].resolved = true;
      user.mistakeNotebook[existingIdx].updatedAt = new Date();
    }
  }

  await user.save();
};

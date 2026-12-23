import express from 'express';
import { Achievement, User } from '../models/index.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { calculateLevel } from '../utils/scoring.js';
import { ensureDefaultAchievements } from '../utils/gamification.js';

const router = express.Router();
router.use(protect);

// GET /api/gamification/leaderboards?period=weekly|monthly|all
router.get(
  '/leaderboards',
  asyncHandler(async (req, res) => {
    const period = req.query.period || 'all';
    const field =
      period === 'weekly' ? 'weeklyXp' : period === 'monthly' ? 'monthlyXp' : 'xp';

    const students = await User.find({ role: 'student', isActive: true })
      .select('fullName studentId department className xp weeklyXp monthlyXp level streak avatarUrl')
      .sort({ [field]: -1, streak: -1 })
      .limit(50)
      .lean();

    const rankings = students.map((s, idx) => ({
      rank: idx + 1,
      userId: String(s._id),
      fullName: s.fullName,
      studentId: s.studentId,
      department: s.department,
      className: s.className,
      xp: s[field] || 0,
      totalXp: s.xp || 0,
      level: s.level || 1,
      streak: s.streak || 0,
      avatarUrl: s.avatarUrl || '',
      isMe: String(s._id) === String(req.user._id),
    }));

    const myRank = rankings.find((r) => r.isMe)?.rank || null;

    res.json({ period, rankings, myRank });
  })
);

// GET /api/gamification/achievements
router.get(
  '/achievements',
  asyncHandler(async (req, res) => {
    await ensureDefaultAchievements();
    const all = await Achievement.find().sort({ xpReward: 1 }).lean();

    const achievements = all.map((a) => {
      const unlock = (a.unlockedBy || []).find(
        (u) => String(u.user) === String(req.user._id)
      );
      return {
        _id: a._id,
        code: a.code,
        title: a.title,
        description: a.description,
        category: a.category,
        icon: a.icon,
        xpReward: a.xpReward,
        unlocked: Boolean(unlock),
        unlockedAt: unlock?.unlockedAt || null,
        totalUnlocked: a.unlockedBy?.length || 0,
      };
    });

    const levelInfo = calculateLevel(req.user.xp || 0);
    res.json({
      achievements,
      stats: {
        xp: req.user.xp || 0,
        ...levelInfo,
        streak: req.user.streak || 0,
        longestStreak: req.user.longestStreak || 0,
        unlockedCount: achievements.filter((a) => a.unlocked).length,
        totalCount: achievements.length,
      },
    });
  })
);

export default router;

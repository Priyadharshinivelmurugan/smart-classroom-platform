import express from 'express';
import {
  Announcement,
  Assignment,
  Class,
  ClassMember,
  Doubt,
  Quiz,
  Result,
} from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { calculateLevel } from '../utils/scoring.js';

const router = express.Router();
router.use(protect);

// GET /api/dashboard/teacher
router.get(
  '/teacher',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const myClasses = await Class.find({ teacher: req.user._id, isArchived: false })
      .select('_id name code subject')
      .lean();
    const classIds = myClasses.map((c) => c._id);

    const [totalStudentsIds, quizzes, openDoubts, activeAssignments] = await Promise.all([
      ClassMember.distinct('studentId', { classId: { $in: classIds }, status: 'active' }),
      Quiz.find({ teacher: req.user._id, isPersonalRevision: { $ne: true } }).select('title status mode classId scheduledStart createdAt').sort({ createdAt: -1 }).lean(),
      Doubt.countDocuments({ status: 'open' }),
      Assignment.countDocuments({ teacher: req.user._id, status: 'active' }),
    ]);

    const quizIds = quizzes.map((q) => q._id);
    const results = await Result.find({ quiz: { $in: quizIds }, status: 'completed' })
      .populate('quiz', 'title')
      .populate('user', 'fullName')
      .sort({ completedAt: -1 })
      .limit(50)
      .lean();

    const avgPerformance = results.length
      ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length)
      : 0;

    const upcomingQuizzes = quizzes
      .filter((q) => q.status === 'scheduled' || q.status === 'published')
      .slice(0, 5);

    const recentActivity = results.slice(0, 6).map((r) => ({
      id: r._id,
      type: 'quiz_completed',
      title: `${r.user?.fullName || 'Student'} completed ${r.quiz?.title || 'Quiz'}`,
      meta: `${r.accuracy}% accuracy`,
      timestamp: r.completedAt,
    }));

    // Last 7 days trend
    const trendMap = new Map();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      trendMap.set(key, {
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        attempts: 0,
        sumAcc: 0,
      });
    }
    for (const r of results) {
      if (!r.completedAt) continue;
      const key = new Date(r.completedAt).toISOString().slice(0, 10);
      if (trendMap.has(key)) {
        const entry = trendMap.get(key);
        entry.attempts += 1;
        entry.sumAcc += r.accuracy;
      }
    }
    const performanceTrend = [...trendMap.values()].map((t) => ({
      label: t.label,
      attempts: t.attempts,
      avgAccuracy: t.attempts ? Math.round(t.sumAcc / t.attempts) : 0,
    }));

    res.json({
      stats: {
        totalStudents: totalStudentsIds.length,
        totalClasses: myClasses.length,
        totalQuizzes: quizzes.length,
        completedQuizzes: results.length,
        avgPerformance,
        openDoubts,
        activeAssignments,
      },
      upcomingQuizzes,
      recentActivity,
      performanceTrend,
    });
  })
);

// GET /api/dashboard/student
router.get(
  '/student',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const memberships = await ClassMember.find({ studentId: req.user._id, status: 'active' })
      .select('classId')
      .lean();
    const classIds = memberships.map((m) => m.classId);

    const [upcomingQuizzes, recentResults, announcements, dailyQuiz] = await Promise.all([
      Quiz.find({
        status: { $in: ['published', 'scheduled'] },
        isPersonalRevision: { $ne: true },
        $or: [{ classId: null }, { classId: { $in: classIds } }],
      })
        .populate('classId', 'name')
        .select('title subject mode scheduledStart totalMarks questions')
        .sort({ scheduledStart: 1, createdAt: -1 })
        .limit(5)
        .lean(),
      Result.find({ user: req.user._id, status: 'completed' })
        .populate('quiz', 'title subject mode')
        .sort({ completedAt: -1 })
        .limit(6)
        .lean(),
      Announcement.find({
        $or: [{ classIds: { $size: 0 } }, { classIds: { $in: classIds } }],
      })
        .sort({ createdAt: -1 })
        .limit(3)
        .lean(),
      Quiz.findOne({ mode: 'daily_challenge', status: 'published' })
        .sort({ createdAt: -1 })
        .select('title subject totalMarks questions')
        .lean(),
    ]);

    // Rank across all active students
    const { User } = await import('../models/index.js');
    const higherXpCount = await User.countDocuments({
      role: 'student',
      isActive: true,
      xp: { $gt: req.user.xp || 0 },
    });

    const levelInfo = calculateLevel(req.user.xp || 0);
    const unresolvedMistakes = (req.user.mistakeNotebook || []).filter((m) => !m.resolved).length;

    const avgAccuracy = recentResults.length
      ? Math.round(recentResults.reduce((s, r) => s + r.accuracy, 0) / recentResults.length)
      : 0;

    res.json({
      profile: {
        fullName: req.user.fullName,
        studentId: req.user.studentId,
        department: req.user.department,
        className: req.user.className,
        avatarUrl: req.user.avatarUrl,
        xp: req.user.xp || 0,
        streak: req.user.streak || 0,
        ...levelInfo,
        leaderboardRank: higherXpCount + 1,
        avgAccuracy,
        unresolvedMistakes,
      },
      upcomingQuizzes: upcomingQuizzes.map((q) => ({
        ...q,
        questionCount: q.questions?.length || 0,
        questions: undefined,
      })),
      recentResults,
      announcements: announcements.map((a) => ({
        ...a,
        isRead: (a.readBy || []).some((id) => String(id) === String(req.user._id)),
      })),
      dailyChallenge: dailyQuiz
        ? { ...dailyQuiz, questionCount: dailyQuiz.questions?.length || 0, questions: undefined }
        : null,
    });
  })
);

export default router;

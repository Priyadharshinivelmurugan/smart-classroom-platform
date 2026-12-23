import express from 'express';
import { Answer, Class, ClassMember, Quiz, Result } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();
router.use(protect);

// GET /api/analytics/teacher
router.get(
  '/teacher',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const { classId = '', quizId = '' } = req.query;
    const myClasses = await Class.find({ teacher: req.user._id }).select('_id name subject').lean();
    const myQuizzes = await Quiz.find({ teacher: req.user._id }).select('_id title subject mode totalMarks').lean();

    const quizFilter = quizId
      ? [quizId]
      : myQuizzes.map((q) => q._id);

    const resultFilter = { status: 'completed', quiz: { $in: quizFilter } };
    if (classId) resultFilter.classId = classId;

    const results = await Result.find(resultFilter)
      .populate('quiz', 'title subject')
      .populate('user', 'fullName studentId')
      .sort({ completedAt: -1 })
      .lean();

    const avgScore = results.length
      ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length)
      : 0;
    const avgResponseSec = results.length
      ? Number(
          (
            results.reduce((s, r) => s + (r.averageResponseTimeMs || 0), 0) /
            results.length /
            1000
          ).toFixed(1)
        )
      : 0;

    // Quiz-wise performance
    const quizMap = new Map();
    for (const r of results) {
      const qid = String(r.quiz?._id || r.quiz);
      const entry = quizMap.get(qid) || {
        quizId: qid,
        title: r.quiz?.title || 'Quiz',
        attempts: 0,
        sumAccuracy: 0,
        correct: 0,
        incorrect: 0,
      };
      entry.attempts += 1;
      entry.sumAccuracy += r.accuracy;
      entry.correct += r.correctCount;
      entry.incorrect += r.incorrectCount;
      quizMap.set(qid, entry);
    }
    const quizPerformance = [...quizMap.values()].map((e) => ({
      ...e,
      avgAccuracy: e.attempts ? Math.round(e.sumAccuracy / e.attempts) : 0,
    }));

    // Topic-wise analysis
    const topicMap = new Map();
    for (const r of results) {
      for (const tb of r.topicBreakdown || []) {
        const entry = topicMap.get(tb.topic) || { topic: tb.topic, total: 0, correct: 0 };
        entry.total += tb.total;
        entry.correct += tb.correct;
        topicMap.set(tb.topic, entry);
      }
    }
    const topicAnalysis = [...topicMap.values()].map((t) => ({
      ...t,
      accuracy: t.total ? Math.round((t.correct / t.total) * 100) : 0,
    }));

    // Class-wise comparison
    const classComparison = await Promise.all(
      myClasses.map(async (cls) => {
        const memberCount = await ClassMember.countDocuments({ classId: cls._id, status: 'active' });
        const clsResults = results.filter((r) => String(r.classId) === String(cls._id));
        const clsAvg = clsResults.length
          ? Math.round(clsResults.reduce((s, r) => s + r.accuracy, 0) / clsResults.length)
          : 0;
        return {
          classId: cls._id,
          name: cls.name,
          subject: cls.subject,
          students: memberCount,
          attempts: clsResults.length,
          avgAccuracy: clsAvg,
        };
      })
    );

    // Question difficulty (top hardest questions)
    const answers = await Answer.find({ quiz: { $in: quizFilter } })
      .populate('question', 'text topic difficulty')
      .limit(2000)
      .lean();
    const qStats = new Map();
    for (const a of answers) {
      if (!a.question) continue;
      const key = String(a.question._id);
      const entry = qStats.get(key) || {
        questionId: key,
        text: a.question.text,
        topic: a.question.topic,
        total: 0,
        correct: 0,
        avgMs: 0,
      };
      entry.total += 1;
      if (a.isCorrect) entry.correct += 1;
      entry.avgMs += a.responseTimeMs || 0;
      qStats.set(key, entry);
    }
    const questionDifficulty = [...qStats.values()]
      .map((q) => ({
        ...q,
        accuracy: q.total ? Math.round((q.correct / q.total) * 100) : 0,
        avgResponseSec: q.total ? Number((q.avgMs / q.total / 1000).toFixed(1)) : 0,
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 10);

    // Top student participation
    const studentMap = new Map();
    for (const r of results) {
      if (!r.user) continue;
      const key = String(r.user._id);
      const entry = studentMap.get(key) || {
        studentId: key,
        name: r.user.fullName,
        code: r.user.studentId || '',
        attempts: 0,
        sumAccuracy: 0,
      };
      entry.attempts += 1;
      entry.sumAccuracy += r.accuracy;
      studentMap.set(key, entry);
    }
    const studentPerformance = [...studentMap.values()]
      .map((s) => ({
        ...s,
        avgAccuracy: s.attempts ? Math.round(s.sumAccuracy / s.attempts) : 0,
      }))
      .sort((a, b) => b.avgAccuracy - a.avgAccuracy)
      .slice(0, 20);

    res.json({
      overview: {
        totalAttempts: results.length,
        avgScore,
        avgResponseSec,
        correctPct: avgScore,
        incorrectPct: results.length ? Math.max(0, 100 - avgScore) : 0,
      },
      classes: myClasses,
      quizzes: myQuizzes,
      quizPerformance,
      topicAnalysis,
      classComparison,
      questionDifficulty,
      studentPerformance,
    });
  })
);

// GET /api/analytics/student
router.get(
  '/student',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const results = await Result.find({ user: req.user._id, status: 'completed' })
      .populate('quiz', 'title subject mode')
      .sort({ completedAt: 1 })
      .lean();

    const totalQuizzes = results.length;
    const avgScore = totalQuizzes
      ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / totalQuizzes)
      : 0;
    const bestScore = totalQuizzes ? Math.max(...results.map((r) => r.accuracy)) : 0;
    const avgResponseSec = totalQuizzes
      ? Number(
          (
            results.reduce((s, r) => s + (r.averageResponseTimeMs || 0), 0) /
            totalQuizzes /
            1000
          ).toFixed(1)
        )
      : 0;

    // Topic breakdown & weak topics
    const topicMap = new Map();
    for (const r of results) {
      for (const tb of r.topicBreakdown || []) {
        const entry = topicMap.get(tb.topic) || { topic: tb.topic, total: 0, correct: 0 };
        entry.total += tb.total;
        entry.correct += tb.correct;
        topicMap.set(tb.topic, entry);
      }
    }
    const topics = [...topicMap.values()]
      .map((t) => ({
        ...t,
        accuracy: t.total ? Math.round((t.correct / t.total) * 100) : 0,
      }))
      .sort((a, b) => a.accuracy - b.accuracy);

    const weakTopics = topics.filter((t) => t.accuracy < 65);
    const strongTopics = topics.filter((t) => t.accuracy >= 75);

    const progressSeries = results.slice(-15).map((r) => ({
      date: r.completedAt ? new Date(r.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
      quiz: r.quiz?.title?.slice(0, 18) || 'Quiz',
      accuracy: r.accuracy,
      score: r.scoreWithBonus,
    }));

    res.json({
      summary: {
        totalQuizzes,
        avgScore,
        bestScore,
        avgResponseSec,
        totalXp: req.user.xp || 0,
        level: req.user.level || 1,
        streak: req.user.streak || 0,
      },
      topics,
      weakTopics,
      strongTopics,
      progressSeries,
    });
  })
);

export default router;

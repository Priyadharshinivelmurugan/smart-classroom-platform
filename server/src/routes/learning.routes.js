import express from 'express';
import { Question, Quiz, Result, User } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();
router.use(protect, authorize('student'));

// GET /api/learning/mistake-notebook
router.get(
  '/mistake-notebook',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'mistakeNotebook.question',
        select: 'text type options correctAnswers explanation topic difficulty',
      })
      .populate('mistakeNotebook.quiz', 'title subject')
      .lean();

    const items = (user?.mistakeNotebook || [])
      .filter((m) => m.question)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.json({
      mistakes: items,
      unresolvedCount: items.filter((i) => !i.resolved).length,
    });
  })
);

// PATCH /api/learning/mistake-notebook/:questionId/resolve
router.patch(
  '/mistake-notebook/:questionId/resolve',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const item = user.mistakeNotebook.find(
      (m) => String(m.question) === String(req.params.questionId)
    );
    if (!item) return res.status(404).json({ message: 'Entry not found.' });
    item.resolved = Boolean(req.body.resolved !== false);
    item.updatedAt = new Date();
    await user.save();
    res.json({ message: item.resolved ? 'Marked as mastered.' : 'Moved back to review.', item });
  })
);

// GET /api/learning/weak-topics
router.get(
  '/weak-topics',
  asyncHandler(async (req, res) => {
    const results = await Result.find({ user: req.user._id, status: 'completed' })
      .select('topicBreakdown')
      .lean();

    const map = new Map();
    for (const r of results) {
      for (const tb of r.topicBreakdown || []) {
        const cur = map.get(tb.topic) || { topic: tb.topic, total: 0, correct: 0 };
        cur.total += tb.total;
        cur.correct += tb.correct;
        map.set(tb.topic, cur);
      }
    }

    const topics = [...map.values()]
      .map((t) => ({
        ...t,
        accuracy: t.total ? Math.round((t.correct / t.total) * 100) : 0,
      }))
      .sort((a, b) => a.accuracy - b.accuracy);

    res.json({
      weakTopics: topics.filter((t) => t.accuracy < 65),
      allTopics: topics,
    });
  })
);

// POST /api/learning/revision-quiz (auto-generates a personalized revision quiz from weak topics / mistake bank)
router.post(
  '/revision-quiz',
  asyncHandler(async (req, res) => {
    const requestedTopic = String(req.body.topic || '').trim();
    const user = await User.findById(req.user._id).lean();
    const unresolvedIds = (user.mistakeNotebook || [])
      .filter((m) => !m.resolved && m.question)
      .map((m) => m.question);

    let questions = [];
    if (requestedTopic) {
      questions = await Question.find({ topic: requestedTopic, inBank: true }).limit(8).lean();
    } else if (unresolvedIds.length > 0) {
      questions = await Question.find({ _id: { $in: unresolvedIds } }).limit(10).lean();
    }

    if (questions.length < 3) {
      const more = await Question.find({
        _id: { $nin: questions.map((q) => q._id) },
        inBank: true,
      })
        .limit(8 - questions.length)
        .lean();
      questions = [...questions, ...more];
    }

    if (questions.length === 0) {
      return res.status(404).json({
        message: 'No questions available in the bank yet to build a revision quiz.',
      });
    }

    const quiz = await Quiz.create({
      title: requestedTopic
        ? `Revision: ${requestedTopic}`
        : `Personalized Revision Quiz (${new Date().toLocaleDateString()})`,
      description: 'Auto-generated from your weak topics and mistake notebook.',
      subject: requestedTopic || 'Revision',
      teacher: questions[0].createdBy,
      mode: 'practice',
      status: 'published',
      isPersonalRevision: true,
      ownerStudent: req.user._id,
      reviewMode: 'instant',
      allowPowerUps: true,
      answerSettings: {
        showAnswersImmediately: true,
        showAnswersAfterQuiz: true,
        showExplanations: true,
        allowLaterReview: true,
      },
      questions: questions.map((q, idx) => ({
        question: q._id,
        order: idx,
        marks: q.marks || 10,
        timeLimit: q.timeLimit || 30,
      })),
    });
    quiz.recalculateTotalMarks();
    await quiz.save();

    res.status(201).json({
      message: 'Personalized revision quiz ready.',
      quizId: quiz._id,
      questionCount: questions.length,
    });
  })
);

// GET /api/learning/daily-challenge
router.get(
  '/daily-challenge',
  asyncHandler(async (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    let challenge = await Quiz.findOne({ mode: 'daily_challenge', dailyDate: today, status: 'published' })
      .select('title description subject totalMarks questions mode dailyDate')
      .lean();

    if (!challenge) {
      challenge = await Quiz.findOne({ mode: 'daily_challenge', status: 'published' })
        .sort({ createdAt: -1 })
        .select('title description subject totalMarks questions mode dailyDate')
        .lean();
    }

    const completedToday = challenge
      ? await Result.findOne({
          quiz: challenge._id,
          user: req.user._id,
          status: 'completed',
        }).lean()
      : null;

    res.json({
      dailyChallenge: challenge
        ? {
            ...challenge,
            questionCount: challenge.questions?.length || 0,
            questions: undefined,
          }
        : null,
      completedResultId: completedToday?._id || null,
      streak: req.user.streak || 0,
    });
  })
);

export default router;

import express from 'express';
import { Participant, Quiz, QuizSession } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateUniqueGamePin } from '../utils/gamePin.js';

const router = express.Router();
router.use(protect);

// POST /api/sessions (teacher starts a new live quiz session)
router.post(
  '/',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const { quizId, mode = 'live_battle', teams = [] } = req.body;
    const quiz = await Quiz.findOne({ _id: quizId, teacher: req.user._id });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found.' });
    if (!quiz.questions || quiz.questions.length === 0) {
      return res.status(400).json({ message: 'Add at least one question before starting a live session.' });
    }

    const gamePin = await generateUniqueGamePin();
    const defaultTeams =
      mode === 'team_battle'
        ? teams.length >= 2
          ? teams.map((t, idx) => ({
              name: t.name || `Team ${idx + 1}`,
              color: t.color || ['#5548C8', '#0F766E', '#1D4ED8', '#B45309'][idx % 4],
              score: 0,
            }))
          : [
              { name: 'Team Indigo', color: '#5548C8', score: 0 },
              { name: 'Team Slate', color: '#0F766E', score: 0 },
            ]
        : [];

    const session = await QuizSession.create({
      quiz: quiz._id,
      host: req.user._id,
      classId: quiz.classId || null,
      gamePin,
      mode: ['live_battle', 'team_battle', 'speed_challenge'].includes(mode) ? mode : 'live_battle',
      status: 'lobby',
      teams: defaultTeams,
      answerSettingsSnapshot: {
        showAnswersImmediately: quiz.answerSettings?.showAnswersImmediately ?? true,
        showAnswersAfterQuiz: quiz.answerSettings?.showAnswersAfterQuiz ?? true,
        showExplanations: quiz.answerSettings?.showExplanations ?? true,
        allowLaterReview: quiz.answerSettings?.allowLaterReview ?? true,
      },
    });

    res.status(201).json({
      message: 'Live session created.',
      session,
    });
  })
);

// GET /api/sessions (teacher's sessions)
router.get(
  '/',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const sessions = await QuizSession.find({ host: req.user._id })
      .populate('quiz', 'title subject mode totalMarks')
      .populate('classId', 'name')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const enriched = await Promise.all(
      sessions.map(async (s) => ({
        ...s,
        participantCount: await Participant.countDocuments({ session: s._id }),
      }))
    );

    res.json({ sessions: enriched });
  })
);

// GET /api/sessions/lookup/:pin (validate PIN before entering player view)
router.get(
  '/lookup/:pin',
  asyncHandler(async (req, res) => {
    const pin = String(req.params.pin || '').trim();
    if (!/^\d{6}$/.test(pin)) {
      return res.status(400).json({ message: 'Game PIN must be 6 digits.' });
    }
    const session = await QuizSession.findOne({ gamePin: pin })
      .populate('quiz', 'title subject mode description')
      .populate('host', 'fullName')
      .lean();

    if (!session) return res.status(404).json({ message: 'No live session found with that Game PIN.' });
    if (session.status === 'ended') {
      return res.status(410).json({ message: 'This live session has already ended.' });
    }

    const participantCount = await Participant.countDocuments({ session: session._id });
    res.json({
      session: {
        _id: session._id,
        gamePin: session.gamePin,
        status: session.status,
        mode: session.mode,
        teams: session.teams,
        quizTitle: session.quiz?.title,
        subject: session.quiz?.subject,
        hostName: session.host?.fullName,
        participantCount,
      },
    });
  })
);

// GET /api/sessions/:id
router.get(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const session = await QuizSession.findOne({ _id: req.params.id, host: req.user._id })
      .populate('quiz', 'title subject mode totalMarks questions')
      .populate('classId', 'name')
      .lean();
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    res.json({ session });
  })
);

export default router;

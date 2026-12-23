import express from 'express';
import { body } from 'express-validator';
import { Class, ClassMember, Notification, Question, Quiz } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();
router.use(protect);

// GET /api/quizzes
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status = '', mode = '', classId = '', search = '' } = req.query;

    if (req.user.role === 'teacher') {
      const filter = { teacher: req.user._id, isPersonalRevision: { $ne: true } };
      if (status) filter.status = status;
      if (mode) filter.mode = mode;
      if (classId) filter.classId = classId;
      if (search) filter.title = new RegExp(String(search).trim(), 'i');

      const quizzes = await Quiz.find(filter)
        .populate('classId', 'name code subject')
        .sort({ updatedAt: -1 })
        .lean();
      return res.json({ quizzes });
    }

    // Student sees published/scheduled quizzes assigned to their classes or open (classId null)
    const memberships = await ClassMember.find({ studentId: req.user._id, status: 'active' })
      .select('classId')
      .lean();
    const classIds = memberships.map((m) => m.classId);

    const filter = {
      status: { $in: ['published', 'scheduled'] },
      isPersonalRevision: { $ne: true },
      $or: [{ classId: null }, { classId: { $in: classIds } }],
    };
    if (mode) filter.mode = mode;
    if (search) filter.title = new RegExp(String(search).trim(), 'i');

    const quizzes = await Quiz.find(filter)
      .populate('classId', 'name subject')
      .populate('teacher', 'fullName')
      .select('-questions.question') // never leak question refs before attempt
      .sort({ createdAt: -1 })
      .lean();

    const formatted = quizzes.map((q) => ({
      ...q,
      questionCount: q.questions?.length || 0,
      questions: undefined,
    }));

    res.json({ quizzes: formatted });
  })
);

// GET /api/quizzes/:id (teacher gets full key; student gets sanitized metadata only)
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const quiz = await Quiz.findById(req.params.id)
      .populate('classId', 'name code subject')
      .populate('teacher', 'fullName')
      .populate('questions.question');

    if (!quiz) return res.status(404).json({ message: 'Quiz not found.' });

    if (req.user.role === 'teacher') {
      if (String(quiz.teacher._id) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Access denied.' });
      }
      return res.json({ quiz });
    }

    if (!['published', 'scheduled'].includes(quiz.status)) {
      return res.status(403).json({ message: 'This quiz is not available.' });
    }
    if (quiz.isPersonalRevision && String(quiz.ownerStudent) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This revision quiz belongs to another student.' });
    }

    res.json({
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        subject: quiz.subject,
        mode: quiz.mode,
        classId: quiz.classId,
        teacher: quiz.teacher,
        totalMarks: quiz.totalMarks,
        questionCount: quiz.questions.length,
        scheduledStart: quiz.scheduledStart,
        scheduledEnd: quiz.scheduledEnd,
        allowPowerUps: quiz.allowPowerUps,
        powerUps: quiz.powerUps,
        answerSettings: quiz.answerSettings,
        reviewMode: quiz.reviewMode,
      },
    });
  })
);

// POST /api/quizzes (create quiz with inline or bank questions)
router.post(
  '/',
  authorize('teacher'),
  [body('title').trim().isLength({ min: 2, max: 160 }).withMessage('Quiz title is required.')],
  handleValidation,
  asyncHandler(async (req, res) => {
    const {
      title,
      description = '',
      subject = 'General',
      classId = null,
      mode = 'live_battle',
      status = 'draft',
      questions = [],
      scheduledStart = null,
      scheduledEnd = null,
      shuffleQuestions = false,
      shuffleOptions = false,
      allowPowerUps = true,
      powerUps,
      answerSettings,
      reviewMode = 'end_of_quiz',
      passPercentage = 50,
      dailyDate = null,
    } = req.body;

    if (classId) {
      const ownedClass = await Class.findOne({ _id: classId, teacher: req.user._id }).lean();
      if (!ownedClass) {
        return res.status(403).json({ message: 'Selected class does not belong to you.' });
      }
    }

    const refs = [];
    for (let i = 0; i < questions.length; i += 1) {
      const qInput = questions[i];
      if (qInput._id && !qInput.isNew) {
        const ownedQ = await Question.findOneAndUpdate(
          { _id: qInput._id, createdBy: req.user._id },
          { $inc: { usageCount: 1 } }
        ).lean();
        if (!ownedQ) {
          return res.status(403).json({ message: `Question ${i + 1} was not found in your library.` });
        }
        refs.push({
          question: ownedQ._id,
          order: i,
          marks: Number(qInput.marks) || 10,
          timeLimit: Number(qInput.timeLimit) || 30,
        });
      } else {
        const created = await Question.create({
          createdBy: req.user._id,
          type: qInput.type || 'mcq',
          text: qInput.text,
          imageUrl: qInput.imageUrl || '',
          options: qInput.options || [],
          correctAnswers: qInput.correctAnswers || [],
          explanation: qInput.explanation || '',
          hint: qInput.hint || '',
          topic: qInput.topic || subject || 'General',
          subject: qInput.subject || subject || 'General',
          difficulty: qInput.difficulty || 'medium',
          marks: Number(qInput.marks) || 10,
          timeLimit: Number(qInput.timeLimit) || 30,
          tags: qInput.tags || [],
          inBank: qInput.saveToBank !== false,
          source: qInput.source || 'manual',
        });
        refs.push({
          question: created._id,
          order: i,
          marks: created.marks,
          timeLimit: created.timeLimit,
        });
      }
    }

    const quiz = new Quiz({
      title,
      description,
      subject,
      teacher: req.user._id,
      classId: classId || null,
      mode,
      status,
      questions: refs,
      scheduledStart: scheduledStart || null,
      scheduledEnd: scheduledEnd || null,
      shuffleQuestions,
      shuffleOptions,
      allowPowerUps,
      ...(powerUps ? { powerUps } : {}),
      ...(answerSettings ? { answerSettings } : {}),
      reviewMode,
      passPercentage,
      dailyDate,
    });
    quiz.recalculateTotalMarks();
    await quiz.save();

    // Notify enrolled students if published to a class
    if (quiz.status === 'published' && quiz.classId) {
      const members = await ClassMember.find({ classId: quiz.classId, status: 'active' }).select('studentId').lean();
      if (members.length > 0) {
        await Notification.insertMany(
          members.map((m) => ({
            user: m.studentId,
            type: 'quiz',
            title: `New Quiz Published: ${quiz.title}`,
            message: `Mode: ${quiz.mode.replace('_', ' ')} • ${quiz.questions.length} questions`,
            link: '/student/practice',
          }))
        );
      }
    }

    res.status(201).json({ message: `Quiz ${status === 'published' ? 'published' : 'saved'}.`, quiz });
  })
);

// PATCH /api/quizzes/:id
router.patch(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const quiz = await Quiz.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found.' });
    const prevStatus = quiz.status;

    if (req.body.classId) {
      const ownedClass = await Class.findOne({ _id: req.body.classId, teacher: req.user._id }).lean();
      if (!ownedClass) {
        return res.status(403).json({ message: 'Selected class does not belong to you.' });
      }
    }

    const simpleFields = [
      'title', 'description', 'subject', 'classId', 'mode', 'status',
      'scheduledStart', 'scheduledEnd', 'shuffleQuestions', 'shuffleOptions',
      'allowPowerUps', 'powerUps', 'answerSettings', 'reviewMode', 'passPercentage', 'dailyDate',
    ];
    for (const f of simpleFields) {
      if (req.body[f] !== undefined) quiz[f] = req.body[f];
    }

    if (Array.isArray(req.body.questions)) {
      const refs = [];
      for (let i = 0; i < req.body.questions.length; i += 1) {
        const qInput = req.body.questions[i];
        if (qInput._id && !qInput.isNew && !qInput.modified) {
          const ownedQ = await Question.findOne({ _id: qInput._id, createdBy: req.user._id }).lean();
          if (!ownedQ) {
            return res.status(403).json({ message: `Question ${i + 1} was not found in your library.` });
          }
          refs.push({
            question: ownedQ._id,
            order: i,
            marks: Number(qInput.marks) || 10,
            timeLimit: Number(qInput.timeLimit) || 30,
          });
        } else if (qInput._id && qInput.modified) {
          const updatedQ = await Question.findOneAndUpdate(
            { _id: qInput._id, createdBy: req.user._id },
            {
              $set: {
                type: qInput.type,
                text: qInput.text,
                imageUrl: qInput.imageUrl || '',
                options: qInput.options || [],
                correctAnswers: qInput.correctAnswers || [],
                explanation: qInput.explanation || '',
                hint: qInput.hint || '',
                topic: qInput.topic || 'General',
                difficulty: qInput.difficulty || 'medium',
                marks: Number(qInput.marks) || 10,
                timeLimit: Number(qInput.timeLimit) || 30,
              },
            }
          ).lean();
          if (!updatedQ) {
            return res.status(403).json({ message: `Question ${i + 1} was not found in your library.` });
          }
          refs.push({
            question: updatedQ._id,
            order: i,
            marks: Number(qInput.marks) || 10,
            timeLimit: Number(qInput.timeLimit) || 30,
          });
        } else {
          const created = await Question.create({
            createdBy: req.user._id,
            type: qInput.type || 'mcq',
            text: qInput.text,
            imageUrl: qInput.imageUrl || '',
            options: qInput.options || [],
            correctAnswers: qInput.correctAnswers || [],
            explanation: qInput.explanation || '',
            hint: qInput.hint || '',
            topic: qInput.topic || quiz.subject || 'General',
            subject: qInput.subject || quiz.subject || 'General',
            difficulty: qInput.difficulty || 'medium',
            marks: Number(qInput.marks) || 10,
            timeLimit: Number(qInput.timeLimit) || 30,
            inBank: qInput.saveToBank !== false,
            source: qInput.source || 'manual',
          });
          refs.push({
            question: created._id,
            order: i,
            marks: created.marks,
            timeLimit: created.timeLimit,
          });
        }
      }
      quiz.questions = refs;
    }

    quiz.recalculateTotalMarks();
    await quiz.save();

    if (prevStatus !== 'published' && quiz.status === 'published' && quiz.classId) {
      const members = await ClassMember.find({ classId: quiz.classId, status: 'active' }).select('studentId').lean();
      if (members.length > 0) {
        await Notification.insertMany(
          members.map((m) => ({
            user: m.studentId,
            type: 'quiz',
            title: `New Quiz Published: ${quiz.title}`,
            message: `Mode: ${quiz.mode.replace('_', ' ')} • ${quiz.questions.length} questions`,
            link: '/student/practice',
          }))
        );
      }
    }

    res.json({ message: 'Quiz updated.', quiz });
  })
);

// DELETE /api/quizzes/:id
router.delete(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, teacher: req.user._id });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found.' });
    res.json({ message: 'Quiz deleted.' });
  })
);

export default router;

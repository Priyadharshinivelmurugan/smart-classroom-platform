import express from 'express';
import { Answer, ClassMember, Question, Quiz, Result } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { buildTopicBreakdown, calculateSpeedBonus, evaluateAnswer } from '../utils/scoring.js';
import { awardXpAndCheckAchievements, recordMistakes } from '../utils/gamification.js';

const router = express.Router();
router.use(protect);

// POST /api/results/start (start self-paced quiz attempt: practice, homework, speed_challenge, scheduled, daily_challenge, revision)
router.post(
  '/start',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const { quizId } = req.body;
    const quiz = await Quiz.findById(quizId).populate('questions.question');
    if (!quiz || !['published', 'scheduled'].includes(quiz.status)) {
      return res.status(404).json({ message: 'Quiz not found or unavailable.' });
    }
    if (!quiz.questions.length) {
      return res.status(400).json({ message: 'This quiz has no questions yet.' });
    }
    if (quiz.isPersonalRevision && String(quiz.ownerStudent) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This revision quiz belongs to another student.' });
    }
    if (quiz.classId && !quiz.isPersonalRevision) {
      const enrolled = await ClassMember.findOne({
        classId: quiz.classId,
        studentId: req.user._id,
        status: 'active',
      }).lean();
      if (!enrolled) {
        return res.status(403).json({ message: 'Enroll in the assigned class before attempting this quiz.' });
      }
    }
    if (quiz.status === 'scheduled') {
      const now = Date.now();
      if (quiz.scheduledStart && now < new Date(quiz.scheduledStart).getTime()) {
        return res.status(403).json({ message: 'This scheduled quiz has not opened yet.' });
      }
      if (quiz.scheduledEnd && now > new Date(quiz.scheduledEnd).getTime()) {
        return res.status(403).json({ message: 'This scheduled quiz window has closed.' });
      }
    }

    const totalMarks = quiz.questions.reduce(
      (s, item) => s + (item.marks || item.question?.marks || 10),
      0
    );

    const result = await Result.create({
      quiz: quiz._id,
      classId: quiz.classId || null,
      user: req.user._id,
      mode: quiz.mode === 'live_battle' ? 'practice' : quiz.mode,
      status: 'in_progress',
      totalQuestions: quiz.questions.length,
      totalMarks,
      startedAt: new Date(),
    });

    // Strictly sanitize questions so correctAnswers & explanation are never leaked prior to submission
    const sanitizedQuestions = quiz.questions.map((item, idx) => {
      const q = item.question;
      let options = q.options || [];
      if (quiz.shuffleOptions && options.length > 1) {
        options = [...options].sort(() => Math.random() - 0.5);
      }
      return {
        index: idx,
        _id: q._id,
        type: q.type,
        text: q.text,
        imageUrl: q.imageUrl,
        options,
        topic: q.topic,
        difficulty: q.difficulty,
        marks: item.marks || q.marks || 10,
        timeLimit:
          quiz.mode === 'speed_challenge'
            ? Math.max(8, Math.round((item.timeLimit || q.timeLimit || 30) * 0.6))
            : item.timeLimit || q.timeLimit || 30,
        hasHint: Boolean(q.hint),
      };
    });

    res.status(201).json({
      resultId: result._id,
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        subject: quiz.subject,
        mode: quiz.mode,
        reviewMode: quiz.reviewMode,
        allowPowerUps: quiz.allowPowerUps,
        powerUps: quiz.powerUps,
        answerSettings: quiz.answerSettings,
        totalMarks,
      },
      questions: quiz.shuffleQuestions
        ? [...sanitizedQuestions].sort(() => Math.random() - 0.5)
        : sanitizedQuestions,
    });
  })
);

// POST /api/results/:resultId/powerup
router.post(
  '/:resultId/powerup',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const { questionId, powerUp } = req.body;
    const result = await Result.findOne({ _id: req.params.resultId, user: req.user._id });
    if (!result || result.status !== 'in_progress') {
      return res.status(400).json({ message: 'Active attempt not found.' });
    }
    const quiz = await Quiz.findById(result.quiz);
    if (!quiz?.allowPowerUps) {
      return res.status(403).json({ message: 'Power-ups are disabled for this quiz.' });
    }
    if (result.powerUpsUsed.includes(powerUp)) {
      return res.status(400).json({ message: 'Power-up already used in this attempt.' });
    }
    const question = await Question.findById(questionId);
    if (!question) return res.status(404).json({ message: 'Question not found.' });

    let payload = {};
    if (powerUp === 'fifty_fifty' && quiz.powerUps?.fiftyFifty) {
      const wrong = question.options.filter((o) => !question.correctAnswers.includes(o.id));
      payload = { removeOptionIds: wrong.slice(0, 2).map((o) => o.id) };
    } else if (powerUp === 'hint' && quiz.powerUps?.hint) {
      payload = { hint: question.hint || 'Focus on the defining principle in the question stem.' };
    } else if (powerUp === 'extra_time' && quiz.powerUps?.extraTime) {
      payload = { extraSeconds: 15 };
    } else if (powerUp === 'second_chance' && quiz.powerUps?.secondChance) {
      payload = { secondChanceArmed: true };
    } else {
      return res.status(400).json({ message: 'This power-up is not enabled for this quiz.' });
    }

    result.powerUpsUsed.push(powerUp);
    await result.save();
    res.json({ ok: true, powerUp, ...payload });
  })
);

// POST /api/results/:resultId/answer (submit single question during self-paced attempt; supports Mode 1 Instant Review)
router.post(
  '/:resultId/answer',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const { questionId, selectedAnswers = [], responseTimeMs = 0, usedSecondChance = false } = req.body;
    const result = await Result.findOne({ _id: req.params.resultId, user: req.user._id });
    if (!result || result.status !== 'in_progress') {
      return res.status(400).json({ message: 'Active quiz attempt not found.' });
    }

    const quiz = await Quiz.findById(result.quiz);
    const quizItem = quiz.questions.find((item) => String(item.question) === String(questionId));
    if (!quizItem) return res.status(404).json({ message: 'Question not part of this quiz.' });

    const existingIdx = result.answers.findIndex((a) => String(a.question) === String(questionId));
    const canRetryWithSecondChance =
      Boolean(usedSecondChance) &&
      result.powerUpsUsed.includes('second_chance') &&
      !(await Answer.exists({
        result: result._id,
        question: questionId,
        user: req.user._id,
        attemptNumber: 2,
      }));
    if (existingIdx >= 0 && !canRetryWithSecondChance) {
      return res.status(409).json({ message: 'Answer already submitted for this question.' });
    }

    const question = await Question.findById(questionId);
    const evaluation = evaluateAnswer(question, selectedAnswers, quizItem.marks || question.marks || 10);
    const speedBonus = calculateSpeedBonus(
      evaluation.isCorrect,
      responseTimeMs,
      quizItem.timeLimit || question.timeLimit || 30,
      quizItem.marks || question.marks || 10
    );

    const entry = {
      question: question._id,
      selectedAnswers: evaluation.normalizedSelected,
      isCorrect: evaluation.isCorrect,
      isUnanswered: evaluation.isUnanswered,
      marksEarned: evaluation.marksEarned,
      maxMarks: quizItem.marks || question.marks || 10,
      speedBonus,
      responseTimeMs: Math.max(0, Number(responseTimeMs) || 0),
      topic: question.topic || 'General',
    };

    if (existingIdx >= 0) {
      result.answers[existingIdx] = entry;
    } else {
      result.answers.push(entry);
    }
    await result.save();

    await Answer.create({
      result: result._id,
      quiz: quiz._id,
      question: question._id,
      user: req.user._id,
      selectedAnswers: entry.selectedAnswers,
      isCorrect: entry.isCorrect,
      isUnanswered: entry.isUnanswered,
      marksEarned: entry.marksEarned,
      maxMarks: entry.maxMarks,
      speedBonus: entry.speedBonus,
      responseTimeMs: entry.responseTimeMs,
      topic: entry.topic,
      attemptNumber: canRetryWithSecondChance ? 2 : 1,
    });

    const revealNow = Boolean(quiz.answerSettings?.showAnswersImmediately);

    res.json({
      saved: true,
      revealNow,
      ...(revealNow
        ? {
            isCorrect: entry.isCorrect,
            selectedAnswers: entry.selectedAnswers,
            correctAnswers: question.correctAnswers,
            marksEarned: entry.marksEarned,
            speedBonus: entry.speedBonus,
            explanation: quiz.answerSettings?.showExplanations ? question.explanation : '',
          }
        : {}),
    });
  })
);

// POST /api/results/:resultId/finish
router.post(
  '/:resultId/finish',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const result = await Result.findOne({ _id: req.params.resultId, user: req.user._id });
    if (!result) return res.status(404).json({ message: 'Result not found.' });
    if (result.status === 'completed') {
      return res.json({ result });
    }

    const quiz = await Quiz.findById(result.quiz).populate('questions.question');
    const ansByQ = new Map(result.answers.map((a) => [String(a.question), a]));

    const finalAnswers = quiz.questions.map((item) => {
      const q = item.question;
      const existing = ansByQ.get(String(q._id));
      if (existing) return existing;
      return {
        question: q._id,
        selectedAnswers: [],
        isCorrect: false,
        isUnanswered: true,
        marksEarned: 0,
        maxMarks: item.marks || q.marks || 10,
        speedBonus: 0,
        responseTimeMs: 0,
        topic: q.topic || 'General',
      };
    });

    const totalQuestions = finalAnswers.length;
    const correctCount = finalAnswers.filter((a) => a.isCorrect).length;
    const unansweredCount = finalAnswers.filter((a) => a.isUnanswered).length;
    const incorrectCount = totalQuestions - correctCount - unansweredCount;
    const marksEarned = finalAnswers.reduce((s, a) => s + a.marksEarned, 0);
    const speedBonusTotal = finalAnswers.reduce((s, a) => s + a.speedBonus, 0);
    const times = finalAnswers.filter((a) => !a.isUnanswered).map((a) => a.responseTimeMs);
    const averageResponseTimeMs = times.length
      ? Math.round(times.reduce((s, t) => s + t, 0) / times.length)
      : 0;
    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const xpEarned = Math.max(15, Math.round(marksEarned + speedBonusTotal * 0.5 + accuracy * 0.5));

    result.answers = finalAnswers;
    result.totalQuestions = totalQuestions;
    result.correctCount = correctCount;
    result.incorrectCount = incorrectCount;
    result.unansweredCount = unansweredCount;
    result.marksEarned = marksEarned;
    result.speedBonusTotal = speedBonusTotal;
    result.scoreWithBonus = marksEarned + speedBonusTotal;
    result.accuracy = accuracy;
    result.averageResponseTimeMs = averageResponseTimeMs;
    result.topicBreakdown = buildTopicBreakdown(finalAnswers);
    result.xpEarned = xpEarned;
    result.status = 'completed';
    result.completedAt = new Date();
    await result.save();

    // Compute rank among completed attempts for this quiz
    const betterCount = await Result.countDocuments({
      quiz: quiz._id,
      status: 'completed',
      scoreWithBonus: { $gt: result.scoreWithBonus },
    });
    result.rank = betterCount + 1;
    await result.save();

    const gamification = await awardXpAndCheckAchievements({
      userId: req.user._id,
      xpGain: xpEarned,
      result,
    });
    await recordMistakes(req.user._id, quiz._id, finalAnswers);

    res.json({ result, gamification });
  })
);

// GET /api/results/history (current student's quiz history)
router.get(
  '/history',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const results = await Result.find({ user: req.user._id, status: 'completed' })
      .populate('quiz', 'title subject mode totalMarks answerSettings reviewMode')
      .sort({ completedAt: -1 })
      .limit(100)
      .lean();
    res.json({ results });
  })
);

// GET /api/results/:id (Mode 2 & Mode 3 Detailed Result Review — respects teacher answer visibility)
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await Result.findById(req.params.id)
      .populate('quiz', 'title subject mode totalMarks answerSettings reviewMode teacher classId')
      .populate('user', 'fullName studentId email')
      .populate('answers.question')
      .lean();

    if (!result) return res.status(404).json({ message: 'Result not found.' });

    const isOwner = String(result.user._id) === String(req.user._id);
    const isQuizTeacher =
      req.user.role === 'teacher' && String(result.quiz?.teacher) === String(req.user._id);
    if (!isOwner && !isQuizTeacher) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    if (!isQuizTeacher && result.status !== 'completed') {
      return res.status(403).json({ message: 'Complete the quiz before reviewing answers.' });
    }

    const settings = result.quiz?.answerSettings || {};
    const allowAnswers =
      isQuizTeacher ||
      Boolean(
        settings.showAnswersAfterQuiz ||
          settings.showAnswersImmediately ||
          settings.allowLaterReview
      );
    const allowExplanations = isQuizTeacher || Boolean(settings.showExplanations);

    const reviewItems = (result.answers || []).map((ans) => {
      const q = ans.question;
      return {
        questionId: q?._id,
        type: q?.type,
        text: q?.text,
        imageUrl: q?.imageUrl,
        options: q?.options || [],
        topic: ans.topic || q?.topic || 'General',
        difficulty: q?.difficulty,
        selectedAnswers: ans.selectedAnswers || [],
        isCorrect: ans.isCorrect,
        isUnanswered: ans.isUnanswered,
        marksEarned: ans.marksEarned,
        maxMarks: ans.maxMarks,
        speedBonus: ans.speedBonus,
        responseTimeMs: ans.responseTimeMs,
        correctAnswers: allowAnswers ? q?.correctAnswers || [] : [],
        explanation: allowAnswers && allowExplanations ? q?.explanation || '' : '',
      };
    });

    res.json({
      result: {
        ...result,
        answers: undefined,
      },
      reviewItems,
      answerVisibility: {
        answersRevealed: allowAnswers,
        explanationsRevealed: allowAnswers && allowExplanations,
      },
    });
  })
);

export default router;

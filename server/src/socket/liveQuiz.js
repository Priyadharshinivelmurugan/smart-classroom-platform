import {
  Answer,
  Participant,
  Quiz,
  QuizSession,
  Result,
  User,
} from '../models/index.js';
import { verifyAuthToken } from '../utils/token.js';
import { isEmailVerificationRequired } from '../config/env.js';
import { buildTopicBreakdown, calculateSpeedBonus, evaluateAnswer } from '../utils/scoring.js';
import { awardXpAndCheckAchievements, recordMistakes } from '../utils/gamification.js';

const activeTimers = new Map(); // sessionId -> NodeJS.Timeout

const clearSessionTimer = (sessionId) => {
  const key = String(sessionId);
  if (activeTimers.has(key)) {
    clearTimeout(activeTimers.get(key));
    activeTimers.delete(key);
  }
};

const roomName = (pin) => `session:${pin}`;

const buildLeaderboard = async (sessionId) => {
  const participants = await Participant.find({ session: sessionId })
    .sort({ score: -1, totalResponseTimeMs: 1 })
    .select('user displayName teamName score correctCount incorrectCount connected currentStreak')
    .lean();

  return participants.map((p, idx) => ({
    rank: idx + 1,
    userId: String(p.user),
    displayName: p.displayName,
    teamName: p.teamName || '',
    score: p.score,
    correctCount: p.correctCount,
    incorrectCount: p.incorrectCount,
    connected: p.connected,
    currentStreak: p.currentStreak,
  }));
};

const buildTeamLeaderboard = (participants = [], teams = []) => {
  const totals = new Map();
  for (const t of teams) {
    totals.set(t.name, { name: t.name, color: t.color, score: 0, members: 0 });
  }
  for (const p of participants) {
    if (!p.teamName) continue;
    const cur = totals.get(p.teamName) || {
      name: p.teamName,
      color: '#5548C8',
      score: 0,
      members: 0,
    };
    cur.score += p.score;
    cur.members += 1;
    totals.set(p.teamName, cur);
  }
  return [...totals.values()].sort((a, b) => b.score - a.score);
};

const loadSessionQuiz = async (sessionId) => {
  const session = await QuizSession.findById(sessionId);
  if (!session) return { session: null, quiz: null };
  const quiz = await Quiz.findById(session.quiz).populate('questions.question');
  return { session, quiz };
};

const formatQuestionPayload = (quizItem, index, total, endsAt, remainingMs) => {
  const q = quizItem.question;
  return {
    index,
    total,
    question: {
      _id: String(q._id),
      type: q.type,
      text: q.text,
      imageUrl: q.imageUrl,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty,
      marks: quizItem.marks || q.marks || 10,
      timeLimit: quizItem.timeLimit || q.timeLimit || 30,
      hasHint: Boolean(q.hint),
    },
    endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    remainingMs: Math.max(0, remainingMs ?? 0),
  };
};

const finalizeSession = async (io, sessionId) => {
  clearSessionTimer(sessionId);
  const { session, quiz } = await loadSessionQuiz(sessionId);
  if (!session || !quiz || session.status === 'ended') return;

  session.status = 'ended';
  session.endedAt = new Date();
  await session.save();

  const participants = await Participant.find({ session: session._id })
    .sort({ score: -1, totalResponseTimeMs: 1 });
  const leaderboard = await buildLeaderboard(session._id);
  const teamLeaderboard =
    session.mode === 'team_battle' ? buildTeamLeaderboard(participants, session.teams) : [];

  const totalQuestions = quiz.questions.length;
  const totalMarks = quiz.questions.reduce((s, item) => s + (item.marks || item.question?.marks || 10), 0);

  for (let i = 0; i < participants.length; i += 1) {
    const p = participants[i];
    const rank = i + 1;
    const answers = await Answer.find({ session: session._id, user: p.user }).lean();
    const answerByQ = new Map(answers.map((a) => [String(a.question), a]));

    const compiledAnswers = quiz.questions.map((item) => {
      const q = item.question;
      const existing = answerByQ.get(String(q._id));
      if (existing) {
        return {
          question: q._id,
          selectedAnswers: existing.selectedAnswers,
          isCorrect: existing.isCorrect,
          isUnanswered: existing.isUnanswered,
          marksEarned: existing.marksEarned,
          maxMarks: existing.maxMarks,
          speedBonus: existing.speedBonus,
          responseTimeMs: existing.responseTimeMs,
          topic: q.topic || 'General',
          powerUpUsed: existing.powerUpUsed,
        };
      }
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
        powerUpUsed: null,
      };
    });

    const correctCount = compiledAnswers.filter((a) => a.isCorrect).length;
    const unansweredCount = compiledAnswers.filter((a) => a.isUnanswered).length;
    const incorrectCount = totalQuestions - correctCount - unansweredCount;
    const marksEarned = compiledAnswers.reduce((s, a) => s + a.marksEarned, 0);
    const speedBonusTotal = compiledAnswers.reduce((s, a) => s + a.speedBonus, 0);
    const answeredTimes = compiledAnswers.filter((a) => !a.isUnanswered).map((a) => a.responseTimeMs);
    const averageResponseTimeMs = answeredTimes.length
      ? Math.round(answeredTimes.reduce((s, t) => s + t, 0) / answeredTimes.length)
      : 0;
    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const xpEarned = Math.max(20, Math.round(marksEarned + speedBonusTotal + (rank <= 3 ? (4 - rank) * 25 : 0)));

    const existingResult = await Result.findOne({ session: session._id, user: p.user });
    const resultDoc =
      existingResult ||
      (await Result.create({
        quiz: quiz._id,
        session: session._id,
        classId: session.classId,
        user: p.user,
        mode: session.mode,
        status: 'completed',
        totalQuestions,
        totalMarks,
        marksEarned,
        speedBonusTotal,
        scoreWithBonus: marksEarned + speedBonusTotal,
        correctCount,
        incorrectCount,
        unansweredCount,
        accuracy,
        averageResponseTimeMs,
        rank,
        xpEarned,
        teamName: p.teamName || '',
        topicBreakdown: buildTopicBreakdown(compiledAnswers),
        powerUpsUsed: p.powerUpsUsed || [],
        answers: compiledAnswers,
        startedAt: session.startedAt || session.createdAt,
        completedAt: new Date(),
      }));

    let gamification = null;
    if (!existingResult) {
      gamification = await awardXpAndCheckAchievements({
        userId: p.user,
        xpGain: xpEarned,
        result: resultDoc,
      });
      await recordMistakes(p.user, quiz._id, compiledAnswers);
    }

    if (p.socketId) {
      io.to(p.socketId).emit('session:personal_result', {
        resultId: String(resultDoc._id),
        rank,
        score: resultDoc.scoreWithBonus,
        accuracy,
        xpEarned,
        ...(gamification
          ? {
              totalXp: gamification.totalXp,
              level: gamification.level,
              levelProgress: gamification.levelProgress,
              newBadges: gamification.newBadges || [],
            }
          : {}),
      });
    }
  }

  io.to(roomName(session.gamePin)).emit('session:ended', {
    gamePin: session.gamePin,
    leaderboard,
    teamLeaderboard,
    answerSettings: session.answerSettingsSnapshot,
  });
};

const revealCurrentQuestionSummary = async (io, sessionId) => {
  clearSessionTimer(sessionId);
  const { session, quiz } = await loadSessionQuiz(sessionId);
  if (!session || !quiz) return;
  if (session.status === 'ended' || session.currentQuestionIndex < 0) return;

  const item = quiz.questions[session.currentQuestionIndex];
  if (!item) return;

  session.status = 'question_review';
  await session.save();

  const q = item.question;
  const answers = await Answer.find({ session: session._id, question: q._id }).lean();
  const totalParticipants = await Participant.countDocuments({ session: session._id });
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const optionCounts = {};
  for (const opt of q.options || []) optionCounts[opt.id] = 0;
  for (const ans of answers) {
    for (const sel of ans.selectedAnswers || []) {
      optionCounts[sel] = (optionCounts[sel] || 0) + 1;
    }
  }

  const leaderboard = await buildLeaderboard(session._id);
  const participants = await Participant.find({ session: session._id }).lean();
  const teamLeaderboard =
    session.mode === 'team_battle' ? buildTeamLeaderboard(participants, session.teams) : [];

  const revealAnswersNow = Boolean(session.answerSettingsSnapshot?.showAnswersImmediately);
  io.to(roomName(session.gamePin)).emit('question:summary', {
    index: session.currentQuestionIndex,
    total: quiz.questions.length,
    answeredCount: answers.length,
    totalParticipants,
    correctCount,
    optionCounts,
    correctAnswers: revealAnswersNow ? q.correctAnswers : [],
    explanation:
      revealAnswersNow && session.answerSettingsSnapshot?.showExplanations ? q.explanation : '',
    leaderboard: leaderboard.slice(0, 15),
    teamLeaderboard,
  });
};

const scheduleQuestionEnd = (io, sessionId, delayMs) => {
  clearSessionTimer(sessionId);
  const timer = setTimeout(() => {
    revealCurrentQuestionSummary(io, sessionId).catch((err) =>
      console.error('[Socket Timer Error]', err)
    );
  }, Math.max(500, delayMs));
  activeTimers.set(String(sessionId), timer);
};

const pushQuestion = async (io, sessionId, index) => {
  const { session, quiz } = await loadSessionQuiz(sessionId);
  if (!session || !quiz) return;
  if (index >= quiz.questions.length) {
    await finalizeSession(io, sessionId);
    return;
  }

  const item = quiz.questions[index];
  const timeLimitSec = item.timeLimit || item.question.timeLimit || 30;
  const now = Date.now();
  const endsAt = new Date(now + timeLimitSec * 1000);

  session.status = 'active';
  session.currentQuestionIndex = index;
  session.questionStartedAt = new Date(now);
  session.questionEndsAt = endsAt;
  session.pausedAt = null;
  session.remainingMsOnPause = 0;
  if (!session.startedAt) session.startedAt = new Date(now);
  await session.save();

  io.to(roomName(session.gamePin)).emit(
    'question:show',
    formatQuestionPayload(item, index, quiz.questions.length, endsAt, timeLimitSec * 1000)
  );
  scheduleQuestionEnd(io, session._id, timeLimitSec * 1000);
};

export const setupLiveQuizSocket = (io) => {
  // Authenticate every socket connection via JWT
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) return next(new Error('Authentication token required'));
      const decoded = verifyAuthToken(token);
      const user = await User.findById(decoded.id).select('fullName role isApproved isActive isEmailVerified studentId avatarUrl');
      if (!user || !user.isActive) return next(new Error('Account inactive or not found'));
      if (user.role === 'teacher' && !user.isApproved) {
        return next(new Error('Teacher account pending approval'));
      }
      if (isEmailVerificationRequired() && !user.isEmailVerified) {
        return next(new Error('Email verification required'));
      }
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid or expired session token'));
    }
  });

  io.on('connection', (socket) => {
    // HOST: join control room
    socket.on('host:join', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Only teachers can host.' });
        const { session, quiz } = await loadSessionQuiz(sessionId);
        if (!session || String(session.host) !== String(socket.user._id)) {
          return cb?.({ error: 'Session not found.' });
        }
        socket.join(roomName(session.gamePin));
        socket.data.sessionId = String(session._id);
        socket.data.gamePin = session.gamePin;

        const leaderboard = await buildLeaderboard(session._id);
        const participants = await Participant.find({ session: session._id }).lean();
        const teamLeaderboard =
          session.mode === 'team_battle' ? buildTeamLeaderboard(participants, session.teams) : [];

        const currentQuestion =
          session.currentQuestionIndex >= 0 && quiz.questions[session.currentQuestionIndex]
            ? formatQuestionPayload(
                quiz.questions[session.currentQuestionIndex],
                session.currentQuestionIndex,
                quiz.questions.length,
                session.questionEndsAt,
                session.status === 'paused'
                  ? session.remainingMsOnPause
                  : session.questionEndsAt
                  ? session.questionEndsAt.getTime() - Date.now()
                  : 0
              )
            : null;

        const activeQuestionId =
          session.currentQuestionIndex >= 0 && quiz.questions[session.currentQuestionIndex]
            ? quiz.questions[session.currentQuestionIndex].question._id
            : null;
        const answeredCount = activeQuestionId
          ? await Answer.countDocuments({ session: session._id, question: activeQuestionId })
          : 0;

        cb?.({
          ok: true,
          session: {
            _id: String(session._id),
            gamePin: session.gamePin,
            status: session.status,
            mode: session.mode,
            quizTitle: quiz.title,
            totalQuestions: quiz.questions.length,
            currentQuestionIndex: session.currentQuestionIndex,
            teams: session.teams,
            answerSettings: session.answerSettingsSnapshot,
          },
          progress: { answeredCount, totalParticipants: leaderboard.length },
          leaderboard,
          teamLeaderboard,
          currentQuestion,
        });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // STUDENT: join or reconnect via Game PIN
    socket.on('student:join', async ({ gamePin, teamName = '' }, cb) => {
      try {
        if (socket.user.role !== 'student') return cb?.({ error: 'Only students can join as participants.' });
        const cleanPin = String(gamePin || '').trim();
        if (!/^\d{6}$/.test(cleanPin)) return cb?.({ error: 'Enter a valid 6-digit Game PIN.' });

        const session = await QuizSession.findOne({ gamePin: cleanPin });
        if (!session) return cb?.({ error: 'No live session found for that Game PIN.' });
        if (session.status === 'ended') return cb?.({ error: 'This quiz session has already ended.' });

        const quiz = await Quiz.findById(session.quiz).populate('questions.question');
        if (!quiz) return cb?.({ error: 'Quiz data unavailable.' });

        let assignedTeam = teamName;
        if (session.mode === 'team_battle' && session.teams?.length > 0 && !assignedTeam) {
          const existingCount = await Participant.countDocuments({ session: session._id });
          assignedTeam = session.teams[existingCount % session.teams.length].name;
        }

        const participant = await Participant.findOneAndUpdate(
          { session: session._id, user: socket.user._id },
          {
            $set: {
              displayName: socket.user.fullName,
              socketId: socket.id,
              connected: true,
              lastSeenAt: new Date(),
              ...(assignedTeam ? { teamName: assignedTeam } : {}),
            },
            $setOnInsert: {
              joinedAt: new Date(),
              score: 0,
            },
          },
          { upsert: true, new: true }
        );

        socket.join(roomName(cleanPin));
        socket.data.sessionId = String(session._id);
        socket.data.gamePin = cleanPin;

        const leaderboard = await buildLeaderboard(session._id);
        io.to(roomName(cleanPin)).emit('lobby:updated', {
          participantCount: leaderboard.length,
          leaderboard,
        });

        let currentQuestion = null;
        let alreadyAnswered = false;
        if (
          ['active', 'paused', 'question_review'].includes(session.status) &&
          session.currentQuestionIndex >= 0 &&
          quiz.questions[session.currentQuestionIndex]
        ) {
          const item = quiz.questions[session.currentQuestionIndex];
          currentQuestion = formatQuestionPayload(
            item,
            session.currentQuestionIndex,
            quiz.questions.length,
            session.questionEndsAt,
            session.status === 'paused'
              ? session.remainingMsOnPause
              : session.questionEndsAt
              ? session.questionEndsAt.getTime() - Date.now()
              : 0
          );
          const existingAns = await Answer.findOne({
            session: session._id,
            question: item.question._id,
            user: socket.user._id,
          }).lean();
          alreadyAnswered = Boolean(existingAns);
        }

        cb?.({
          ok: true,
          session: {
            _id: String(session._id),
            gamePin: session.gamePin,
            status: session.status,
            mode: session.mode,
            quizTitle: quiz.title,
            totalQuestions: quiz.questions.length,
            currentQuestionIndex: session.currentQuestionIndex,
            powerUps: quiz.allowPowerUps ? quiz.powerUps : null,
            answerSettings: session.answerSettingsSnapshot,
          },
          participant: {
            displayName: participant.displayName,
            teamName: participant.teamName,
            score: participant.score,
            powerUpsUsed: participant.powerUpsUsed,
          },
          leaderboard,
          currentQuestion,
          alreadyAnswered,
        });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // HOST: start quiz
    socket.on('host:start_quiz', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Unauthorized' });
        const session = await QuizSession.findOne({ _id: sessionId, host: socket.user._id });
        if (!session) return cb?.({ error: 'Session not found' });
        if (session.status !== 'lobby') return cb?.({ error: 'Quiz has already started.' });
        await pushQuestion(io, session._id, 0);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // HOST: next question
    socket.on('host:next_question', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Unauthorized' });
        const session = await QuizSession.findOne({ _id: sessionId, host: socket.user._id });
        if (!session) return cb?.({ error: 'Session not found' });
        await pushQuestion(io, session._id, session.currentQuestionIndex + 1);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // HOST: reveal summary early
    socket.on('host:reveal_answer', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Unauthorized' });
        const session = await QuizSession.findOne({ _id: sessionId, host: socket.user._id });
        if (!session) return cb?.({ error: 'Session not found' });
        await revealCurrentQuestionSummary(io, session._id);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // HOST: pause
    socket.on('host:pause', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Unauthorized' });
        const session = await QuizSession.findOne({ _id: sessionId, host: socket.user._id });
        if (!session || session.status !== 'active') return cb?.({ error: 'Cannot pause now' });
        clearSessionTimer(session._id);
        session.status = 'paused';
        session.pausedAt = new Date();
        session.remainingMsOnPause = session.questionEndsAt
          ? Math.max(1000, session.questionEndsAt.getTime() - Date.now())
          : 10000;
        await session.save();
        io.to(roomName(session.gamePin)).emit('session:paused', {
          remainingMs: session.remainingMsOnPause,
        });
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // HOST: resume
    socket.on('host:resume', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Unauthorized' });
        const session = await QuizSession.findOne({ _id: sessionId, host: socket.user._id });
        if (!session || session.status !== 'paused') return cb?.({ error: 'Session is not paused' });
        const remaining = Math.max(1000, session.remainingMsOnPause || 10000);
        session.status = 'active';
        session.questionEndsAt = new Date(Date.now() + remaining);
        session.pausedAt = null;
        session.remainingMsOnPause = 0;
        await session.save();
        io.to(roomName(session.gamePin)).emit('session:resumed', {
          endsAt: session.questionEndsAt.toISOString(),
          remainingMs: remaining,
        });
        scheduleQuestionEnd(io, session._id, remaining);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // HOST: end quiz
    socket.on('host:end_quiz', async ({ sessionId }, cb) => {
      try {
        if (socket.user.role !== 'teacher') return cb?.({ error: 'Unauthorized' });
        const session = await QuizSession.findOne({ _id: sessionId, host: socket.user._id });
        if (!session) return cb?.({ error: 'Session not found' });
        await finalizeSession(io, session._id);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // STUDENT: use power-up (fair: cannot change correctness or inflate score)
    socket.on('student:powerup', async ({ sessionId, powerUp }, cb) => {
      try {
        if (socket.user.role !== 'student') return cb?.({ error: 'Only students can use power-ups.' });
        const { session, quiz } = await loadSessionQuiz(sessionId);
        if (!session || !quiz || session.status !== 'active') {
          return cb?.({ error: 'Power-ups are only available during an active question.' });
        }
        if (!quiz.allowPowerUps) return cb?.({ error: 'Power-ups are disabled for this quiz.' });

        const participant = await Participant.findOne({ session: session._id, user: socket.user._id });
        if (!participant) return cb?.({ error: 'Not a participant.' });
        if (participant.powerUpsUsed.includes(powerUp)) {
          return cb?.({ error: 'You already used this power-up in this session.' });
        }

        const item = quiz.questions[session.currentQuestionIndex];
        if (!item) return cb?.({ error: 'No active question.' });
        const q = item.question;

        let payload = {};
        if (powerUp === 'fifty_fifty' && quiz.powerUps?.fiftyFifty) {
          if (!['mcq', 'image_based'].includes(q.type)) {
            return cb?.({ error: '50:50 is only available on single-choice questions.' });
          }
          const wrong = q.options.filter((o) => !q.correctAnswers.includes(o.id));
          const removeIds = wrong.slice(0, Math.max(0, Math.floor(wrong.length / 2) + (wrong.length >= 2 ? 1 : 0))).slice(0, 2).map((o) => o.id);
          payload = { removeOptionIds: removeIds };
        } else if (powerUp === 'hint' && quiz.powerUps?.hint) {
          payload = { hint: q.hint || 'Eliminate options that contradict the core concept.' };
        } else {
          return cb?.({ error: 'Power-up unavailable in live mode.' });
        }

        participant.powerUpsUsed.push(powerUp);
        await participant.save();
        cb?.({ ok: true, powerUp, ...payload });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    // STUDENT: submit answer (server-side validation & duplicate prevention)
    socket.on('student:submit_answer', async ({ sessionId, questionId, selectedAnswers }, cb) => {
      try {
        if (socket.user.role !== 'student') return cb?.({ error: 'Only students can submit answers.' });
        const { session, quiz } = await loadSessionQuiz(sessionId);
        if (!session || !quiz) return cb?.({ error: 'Session not found.' });
        if (session.status !== 'active') {
          return cb?.({ error: 'Submissions are closed for this question.' });
        }
        const item = quiz.questions[session.currentQuestionIndex];
        if (!item || String(item.question._id) !== String(questionId)) {
          return cb?.({ error: 'Question mismatch. Please refresh.' });
        }

        const existing = await Answer.findOne({
          session: session._id,
          question: item.question._id,
          user: socket.user._id,
        }).lean();
        if (existing) {
          return cb?.({ error: 'You have already submitted an answer for this question.' });
        }

        const now = Date.now();
        const startedAtMs = session.questionStartedAt ? session.questionStartedAt.getTime() : now;
        const responseTimeMs = Math.max(0, now - startedAtMs);
        const maxMarks = item.marks || item.question.marks || 10;
        const timeLimitSec = item.timeLimit || item.question.timeLimit || 30;

        const evaluation = evaluateAnswer(item.question, selectedAnswers, maxMarks);
        const speedBonus = calculateSpeedBonus(evaluation.isCorrect, responseTimeMs, timeLimitSec, maxMarks);
        const totalPoints = evaluation.marksEarned + speedBonus;

        await Answer.create({
          session: session._id,
          quiz: quiz._id,
          question: item.question._id,
          user: socket.user._id,
          selectedAnswers: evaluation.normalizedSelected,
          isCorrect: evaluation.isCorrect,
          isUnanswered: evaluation.isUnanswered,
          marksEarned: evaluation.marksEarned,
          maxMarks,
          speedBonus,
          responseTimeMs,
          topic: item.question.topic || 'General',
          submittedAt: new Date(),
        });

        const participant = await Participant.findOne({ session: session._id, user: socket.user._id });
        if (participant) {
          participant.score += totalPoints;
          participant.totalResponseTimeMs += responseTimeMs;
          if (evaluation.isCorrect) {
            participant.correctCount += 1;
            participant.currentStreak += 1;
          } else {
            participant.incorrectCount += 1;
            participant.currentStreak = 0;
          }
          await participant.save();
        }

        const answeredCount = await Answer.countDocuments({
          session: session._id,
          question: item.question._id,
        });
        const totalParticipants = await Participant.countDocuments({ session: session._id });

        io.to(roomName(session.gamePin)).emit('question:progress', {
          answeredCount,
          totalParticipants,
        });

        // Respect teacher answer visibility settings strictly
        const revealNow = Boolean(session.answerSettingsSnapshot?.showAnswersImmediately);
        cb?.({
          ok: true,
          submitted: true,
          revealNow,
          ...(revealNow
            ? {
                isCorrect: evaluation.isCorrect,
                selectedAnswers: evaluation.normalizedSelected,
                correctAnswers: item.question.correctAnswers,
                marksEarned: evaluation.marksEarned,
                speedBonus,
                explanation: session.answerSettingsSnapshot?.showExplanations
                  ? item.question.explanation
                  : '',
              }
            : {
                message: 'Answer locked in. Results will be shown after the question.',
              }),
        });

        // Auto-reveal if every connected participant has answered
        if (totalParticipants > 0 && answeredCount >= totalParticipants) {
          revealCurrentQuestionSummary(io, session._id).catch(() => {});
        }
      } catch (err) {
        if (err.code === 11000) {
          return cb?.({ error: 'Duplicate submission prevented.' });
        }
        cb?.({ error: err.message });
      }
    });

    socket.on('disconnect', async () => {
      try {
        if (socket.data.sessionId && socket.user) {
          await Participant.updateOne(
            { session: socket.data.sessionId, user: socket.user._id },
            { $set: { connected: false, lastSeenAt: new Date() } }
          );
          if (socket.data.gamePin) {
            const leaderboard = await buildLeaderboard(socket.data.sessionId);
            io.to(roomName(socket.data.gamePin)).emit('lobby:updated', {
              participantCount: leaderboard.length,
              leaderboard,
            });
          }
        }
      } catch {
        // Ignore disconnect cleanup errors
      }
    });
  });
};

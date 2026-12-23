import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Clock,
  ArrowRight,
  Scissors,
  Lightbulb,
  Timer,
} from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { Badge, Button, LoadingState } from '../../components/ui';
import {
  CorrectAnswerBubble,
  QuestionTransition,
  QuizOptionCard,
  QuizStartToast,
  TimerProgressBar,
  WrongAnswerBubble,
} from '../../components/quiz/QuizFeedbackMotion';
import { useToast } from '../../context/ToastContext';
import { formatModeLabel } from '../../utils/format';

export const QuizAttemptPage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const reduced = useReducedMotion();

  const [loading, setLoading] = useState(true);
  const [resultId, setResultId] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState([]);
  const [shortText, setShortText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [locked, setLocked] = useState(false);
  const [instantFeedback, setInstantFeedback] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [usedPowerUps, setUsedPowerUps] = useState([]);
  const [removedOptions, setRemovedOptions] = useState([]);
  const [hintText, setHintText] = useState('');
  const [questionMaxSec, setQuestionMaxSec] = useState(30);
  const [showStartToast, setShowStartToast] = useState(false);
  const qStartRef = useRef(Date.now());
  const submittingRef = useRef(false);
  const startToastTimerRef = useRef(null);

  useEffect(() => {
    api
      .post('/results/start', { quizId })
      .then(({ data }) => {
        setResultId(data.resultId);
        setQuiz(data.quiz);
        setQuestions(data.questions || []);
        const initialSec = data.questions?.[0]?.timeLimit || 30;
        setSecondsLeft(initialSec);
        setQuestionMaxSec(initialSec);
        qStartRef.current = Date.now();
        setShowStartToast(true);
        startToastTimerRef.current = setTimeout(() => setShowStartToast(false), 2400);
      })
      .catch((err) => {
        toast.error(err.message);
        navigate('/student/practice');
      })
      .finally(() => setLoading(false));
    return () => clearTimeout(startToastTimerRef.current);
  }, [quizId]);

  const currentQ = questions[idx];

  // Auto-submit when timer expires
  useEffect(() => {
    if (loading || !currentQ || locked) return;
    if (secondsLeft <= 0) {
      submitCurrent(true);
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft, loading, locked, currentQ?._id]);

  const submitCurrent = async (timedOut = false) => {
    if (submittingRef.current || locked || !currentQ) return;
    submittingRef.current = true;
    setLocked(true);
    const answers = timedOut
      ? currentQ.type === 'short_answer'
        ? shortText.trim()
          ? [shortText.trim()]
          : []
        : selected
      : currentQ.type === 'short_answer'
      ? [shortText.trim()].filter(Boolean)
      : selected;

    const responseTimeMs = Math.max(0, Date.now() - qStartRef.current);
    try {
      const { data } = await api.post(`/results/${resultId}/answer`, {
        questionId: currentQ._id,
        selectedAnswers: answers,
        responseTimeMs,
      });
      if (data.revealNow) {
        setInstantFeedback(data);
      } else {
        advanceOrFinish();
      }
    } catch (err) {
      toast.error(err.message);
      submittingRef.current = false;
      setLocked(false);
    }
  };

  const advanceOrFinish = async () => {
    if (idx + 1 < questions.length) {
      const next = idx + 1;
      setIdx(next);
      setSelected([]);
      setShortText('');
      submittingRef.current = false;
      setLocked(false);
      setInstantFeedback(null);
      setRemovedOptions([]);
      setHintText('');
      const nextSec = questions[next].timeLimit || 30;
      setSecondsLeft(nextSec);
      setQuestionMaxSec(nextSec);
      qStartRef.current = Date.now();
    } else {
      setFinishing(true);
      try {
        const { data } = await api.post(`/results/${resultId}/finish`);
        navigate(`/results/${resultId}`, {
          state: { gamification: data.gamification || null },
        });
      } catch (err) {
        toast.error(err.message);
        setFinishing(false);
      }
    }
  };

  const usePowerUp = async (powerUp) => {
    try {
      const { data } = await api.post(`/results/${resultId}/powerup`, {
        questionId: currentQ._id,
        powerUp,
      });
      setUsedPowerUps((p) => [...p, powerUp]);
      if (data.removeOptionIds) setRemovedOptions(data.removeOptionIds);
      if (data.hint) setHintText(data.hint);
      if (data.extraSeconds) {
        setSecondsLeft((s) => s + data.extraSeconds);
        setQuestionMaxSec((m) => Math.max(m, secondsLeft + data.extraSeconds));
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading || !currentQ) return <LoadingState label="Starting quiz attempt..." />;

  const pct = Math.round(((idx + 1) / questions.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Progress Header */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-accent">{formatModeLabel(quiz.mode)}</p>
          <h1 className="text-sm font-bold text-navy-900">{quiz.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {idx + 1} / {questions.length}
          </span>
          <motion.span
            animate={secondsLeft <= 5 && secondsLeft > 0 && !locked && !reduced ? { scale: [1, 1.07, 1] } : undefined}
            transition={{ duration: 0.6, repeat: Infinity }}
            className={`font-mono text-base font-bold inline-flex items-center gap-1.5 tabular-nums px-2.5 py-1 rounded-lg border ${
              secondsLeft <= 5 && !locked
                ? 'text-amber-900 bg-amber-50 border-amber-300'
                : 'text-navy-900 bg-slate-50 border-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" /> {secondsLeft}s
          </motion.span>
        </div>
        <div className="w-full space-y-1.5">
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${pct}%` }}
              transition={{ duration: reduced ? 0 : 0.35, ease: 'easeOut' }}
              className="h-full bg-accent rounded-full"
            />
          </div>
          <TimerProgressBar secondsLeft={secondsLeft} totalSeconds={questionMaxSec} paused={locked} />
        </div>
      </div>

      {/* Question Card with energetic transition */}
      <QuizStartToast show={showStartToast} title="Quiz started!" subtitle="Take your time and learn." />
      <AnimatePresence mode="wait">
      <QuestionTransition questionKey={currentQ._id}>
      <div className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Badge tone="navy">{currentQ.topic}</Badge>
            <Badge tone="accent">{currentQ.marks} marks</Badge>
          </div>
          {quiz.allowPowerUps && !locked && (
            <div className="flex flex-wrap gap-1.5">
              {quiz.powerUps?.fiftyFifty && ['mcq', 'image_based'].includes(currentQ.type) && (
                <Button size="sm" variant="lavender" disabled={usedPowerUps.includes('fifty_fifty')} onClick={() => usePowerUp('fifty_fifty')}>
                  <Scissors className="w-3 h-3" /> 50:50
                </Button>
              )}
              {quiz.powerUps?.extraTime && (
                <Button size="sm" variant="lavender" disabled={usedPowerUps.includes('extra_time')} onClick={() => usePowerUp('extra_time')}>
                  <Timer className="w-3 h-3" /> +15s
                </Button>
              )}
              {quiz.powerUps?.hint && (
                <Button size="sm" variant="lavender" disabled={usedPowerUps.includes('hint')} onClick={() => usePowerUp('hint')}>
                  <Lightbulb className="w-3 h-3" /> Hint
                </Button>
              )}
            </div>
          )}
        </div>

        <h2 className="font-display text-xl font-bold text-navy-900 leading-snug">{currentQ.text}</h2>

        {currentQ.imageUrl && (
          <img src={resolveAssetUrl(currentQ.imageUrl)} alt="Question visual" className="max-h-64 rounded-lg border border-slate-200 mx-auto" />
        )}

        {hintText && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <strong>Hint:</strong> {hintText}
          </div>
        )}

        {currentQ.type === 'short_answer' ? (
          (() => {
            const shortWrong = Boolean(instantFeedback?.revealNow && !instantFeedback?.isCorrect);
            const shortCorrect = Boolean(instantFeedback?.revealNow && instantFeedback?.isCorrect);
            const realPts = (Number(instantFeedback?.marksEarned) || 0) + (Number(instantFeedback?.speedBonus) || 0);
            return (
              <div className={`relative ${shortWrong || shortCorrect ? 'z-30' : ''}`}>
                <AnimatePresence>
                  {shortWrong && <WrongAnswerBubble />}
                  {shortCorrect && <CorrectAnswerBubble points={realPts} />}
                </AnimatePresence>
                <input
                  className={`input-field ${
                    shortCorrect
                      ? 'border-2 border-emerald-500 bg-emerald-50/40'
                      : shortWrong
                      ? 'border-2 border-rose-500 bg-rose-50/40'
                      : ''
                  }`}
                  disabled={locked}
                  value={shortText}
                  onChange={(e) => setShortText(e.target.value)}
                  placeholder="Write your short answer..."
                />
              </div>
            );
          })()
        ) : (() => {
          const visibleOpts = (currentQ.options || []).filter((o) => !removedOptions.includes(o.id));
          const firstWrongChosenId = instantFeedback?.revealNow
            ? visibleOpts.find(
                (o) =>
                  selected.includes(o.id) &&
                  !instantFeedback?.correctAnswers?.includes(o.id)
              )?.id
            : null;
          const firstCorrectChosenId = instantFeedback?.revealNow && instantFeedback?.isCorrect
            ? visibleOpts.find(
                (o) =>
                  selected.includes(o.id) &&
                  instantFeedback?.correctAnswers?.includes(o.id)
              )?.id
            : null;
          const realPts =
            instantFeedback?.revealNow && instantFeedback?.isCorrect
              ? (Number(instantFeedback.marksEarned) || 0) + (Number(instantFeedback.speedBonus) || 0)
              : 0;

          return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(currentQ.options || []).map((opt, optionIdx) => {
              if (removedOptions.includes(opt.id)) return null;
              return (
                <QuizOptionCard
                  key={opt.id}
                  index={optionIdx}
                  label={opt.id}
                  text={opt.text}
                  chosen={selected.includes(opt.id)}
                  disabled={locked}
                  submitted={locked && !instantFeedback}
                  reveal={Boolean(instantFeedback?.revealNow)}
                  isCorrect={Boolean(instantFeedback?.correctAnswers?.includes(opt.id))}
                  showWrongBubble={opt.id === firstWrongChosenId}
                  showCorrectBubble={opt.id === firstCorrectChosenId}
                  pointsEarned={realPts}
                  onClick={() =>
                    setSelected((prev) =>
                      currentQ.type === 'multi_select'
                        ? prev.includes(opt.id)
                          ? prev.filter((x) => x !== opt.id)
                          : [...prev, opt.id]
                        : [opt.id]
                    )
                  }
                />
              );
            })}
          </div>
          );
        })()}

        {/* Teacher-allowed explanation rendered cleanly without duplicating feedback banners */}
        {instantFeedback?.revealNow && instantFeedback?.explanation && (
          <p className="text-xs text-slate-600 leading-relaxed px-1">
            <strong className="text-navy-900">Explanation:</strong> {instantFeedback.explanation}
          </p>
        )}

        <div className="flex justify-end pt-2">
          {!instantFeedback ? (
            <Button
              variant="primary"
              size="lg"
              loading={finishing}
              disabled={
                locked ||
                (currentQ.type === 'short_answer' ? !shortText.trim() : selected.length === 0)
              }
              onClick={() => submitCurrent(false)}
            >
              Submit Answer
            </Button>
          ) : (
            <Button variant="navy" size="lg" loading={finishing} onClick={advanceOrFinish}>
              {idx + 1 >= questions.length ? 'Finish & View Full Review' : 'Next Question'}{' '}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      </QuestionTransition>
      </AnimatePresence>
    </div>
  );
};

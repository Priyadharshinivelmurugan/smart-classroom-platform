import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Eye,
  Database,
  Save,
  Send,
} from 'lucide-react';
import { PdfQuizImportModal } from '../../components/quiz/PdfQuizImportModal';
import { api, resolveAssetUrl } from '../../services/api';
import { Badge, Button, ErrorAlert, Modal, PageHeader } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { formatQuestionType } from '../../utils/format';

const DEFAULT_ANSWER_SETTINGS = {
  showAnswersImmediately: true,
  showAnswersAfterQuiz: true,
  showExplanations: true,
  allowLaterReview: true,
};

const createEmptyQuestion = (type = 'mcq') => ({
  isNew: true,
  type,
  text: '',
  imageUrl: '',
  options:
    type === 'true_false'
      ? [
          { id: 'true', text: 'True' },
          { id: 'false', text: 'False' },
        ]
      : type === 'short_answer'
      ? []
      : [
          { id: 'a', text: '' },
          { id: 'b', text: '' },
          { id: 'c', text: '' },
          { id: 'd', text: '' },
        ],
  correctAnswers: type === 'true_false' ? ['true'] : type === 'short_answer' ? [''] : ['a'],
  explanation: '',
  hint: '',
  topic: '',
  difficulty: 'medium',
  marks: 10,
  timeLimit: 30,
  saveToBank: true,
});

export const CreateQuizPage = () => {
  const [params] = useSearchParams();
  const editId = params.get('id');
  const navigate = useNavigate();
  const toast = useToast();

  const [classes, setClasses] = useState([]);
  const [bankQuestions, setBankQuestions] = useState([]);

  const [meta, setMeta] = useState({
    title: '',
    description: '',
    subject: '',
    classId: '',
    mode: 'live_battle',
    reviewMode: 'end_of_quiz',
    scheduledStart: '',
    scheduledEnd: '',
    dailyDate: '',
    shuffleQuestions: false,
    shuffleOptions: false,
    allowPowerUps: true,
    answerSettings: DEFAULT_ANSWER_SETTINGS,
  });
  const [questions, setQuestions] = useState([createEmptyQuestion('mcq')]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  useEffect(() => {
    api.get('/classes').then((r) => setClasses(r.data.classes || [])).catch(() => {});

    if (editId) {
      api.get(`/quizzes/${editId}`).then(({ data }) => {
        const q = data.quiz;
        setMeta({
          title: q.title || '',
          description: q.description || '',
          subject: q.subject || '',
          classId: q.classId?._id || q.classId || '',
          mode: q.mode || 'live_battle',
          reviewMode: q.reviewMode || 'end_of_quiz',
          scheduledStart: q.scheduledStart ? q.scheduledStart.slice(0, 16) : '',
          scheduledEnd: q.scheduledEnd ? q.scheduledEnd.slice(0, 16) : '',
          dailyDate: q.dailyDate || '',
          shuffleQuestions: Boolean(q.shuffleQuestions),
          shuffleOptions: Boolean(q.shuffleOptions),
          allowPowerUps: q.allowPowerUps !== false,
          answerSettings: q.answerSettings || DEFAULT_ANSWER_SETTINGS,
        });
        setQuestions(
          (q.questions || []).map((ref) => ({
            ...ref.question,
            marks: ref.marks || ref.question.marks || 10,
            timeLimit: ref.timeLimit || ref.question.timeLimit || 30,
            isNew: false,
            modified: false,
          }))
        );
      });
    }
  }, [editId]);

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch, modified: !q.isNew } : q))
    );
  };

  const changeType = (idx, newType) => {
    const fresh = createEmptyQuestion(newType);
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === idx
          ? {
              ...fresh,
              _id: q._id,
              isNew: q.isNew,
              modified: !q.isNew,
              text: q.text,
              topic: q.topic,
              marks: q.marks,
              timeLimit: q.timeLimit,
            }
          : q
      )
    );
  };

  const moveQuestion = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleImageUpload = async (idx, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const { data } = await api.post('/questions/upload-image', fd);
      updateQuestion(idx, { imageUrl: data.imageUrl });
      toast.success('Image attached.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openBankPicker = async () => {
    setBankOpen(true);
    const { data } = await api.get('/questions');
    setBankQuestions(data.questions || []);
  };

  const saveQuiz = async (targetStatus) => {
    setError('');
    if (!meta.title.trim()) return setError('Quiz title is required.');
    if (questions.length === 0) return setError('Add at least one question.');
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.text.trim()) return setError(`Question ${i + 1} is missing text.`);
      const cleanAnswers = (q.correctAnswers || []).filter((a) => String(a).trim());
      if (cleanAnswers.length === 0) return setError(`Question ${i + 1} needs a correct answer.`);
    }

    setSaving(true);
    try {
      const payload = {
        ...meta,
        status: targetStatus,
        classId: meta.classId || null,
        scheduledStart: meta.scheduledStart || null,
        scheduledEnd: meta.scheduledEnd || null,
        dailyDate: meta.mode === 'daily_challenge' ? meta.dailyDate || null : null,
        questions,
      };
      if (editId) {
        await api.patch(`/quizzes/${editId}`, payload);
      } else {
        await api.post('/quizzes', payload);
      }
      toast.success(
        targetStatus === 'published'
          ? 'Quiz published and ready.'
          : targetStatus === 'scheduled'
          ? 'Quiz scheduled.'
          : 'Draft saved.'
      );
      navigate('/teacher/live-quiz');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const totalMarks = questions.reduce((s, q) => s + (Number(q.marks) || 0), 0);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Assessment Authoring"
        title={editId ? 'Edit Quiz' : 'Create Quiz'}
        subtitle={`${questions.length} question(s) • ${totalMarks} total marks`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setPreviewOpen(true)}>
              <Eye className="w-4 h-4" /> Preview
            </Button>
            <Button variant="secondary" loading={saving} onClick={() => saveQuiz('draft')}>
              <Save className="w-4 h-4" /> Save Draft
            </Button>
            <Button variant="primary" loading={saving} onClick={() => saveQuiz(meta.scheduledStart ? 'scheduled' : 'published')}>
              <Send className="w-4 h-4" /> {meta.scheduledStart ? 'Schedule Quiz' : 'Publish Quiz'}
            </Button>
          </>
        }
      />

      <ErrorAlert message={error} />

      {/* Quiz Metadata */}
      <div className="surface-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div>
            <label className="label-text">Quiz Title</label>
            <input className="input-field" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="e.g., Midterm Review: Trees & Graphs" />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea rows={2} className="input-field" value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} placeholder="Instructions or learning goals for students..." />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label-text">Subject</label>
              <input className="input-field" value={meta.subject} onChange={(e) => setMeta({ ...meta, subject: e.target.value })} placeholder="Computer Science" />
            </div>
            <div>
              <label className="label-text">Assign to Class</label>
              <select className="input-field" value={meta.classId} onChange={(e) => setMeta({ ...meta, classId: e.target.value })}>
                <option value="">All Students / Open</option>
                {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Quiz Mode</label>
              <select className="input-field" value={meta.mode} onChange={(e) => setMeta({ ...meta, mode: e.target.value })}>
                <option value="live_battle">Live Battle</option>
                <option value="practice">Individual Practice</option>
                <option value="team_battle">Team Battle</option>
                <option value="homework">Homework Quiz</option>
                <option value="speed_challenge">Speed Challenge</option>
                <option value="scheduled">Scheduled Quiz</option>
                <option value="daily_challenge">Daily Challenge</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">Scheduled Start (optional)</label>
              <input type="datetime-local" className="input-field" value={meta.scheduledStart} onChange={(e) => setMeta({ ...meta, scheduledStart: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Scheduled End (optional)</label>
              <input type="datetime-local" className="input-field" value={meta.scheduledEnd} onChange={(e) => setMeta({ ...meta, scheduledEnd: e.target.value })} />
            </div>
          </div>
          {meta.mode === 'daily_challenge' && (
            <div className="sm:max-w-[220px]">
              <label className="label-text">Daily Challenge Date</label>
              <input type="date" className="input-field" value={meta.dailyDate} onChange={(e) => setMeta({ ...meta, dailyDate: e.target.value })} />
            </div>
          )}
        </div>

        {/* Right column: Answer review & integrity controls */}
        <div className="lg:col-span-5 lavender-panel p-5 space-y-3">
          <h3 className="text-sm font-bold text-navy-900">Answer Review Controls</h3>
          <p className="text-xs text-slate-600">Decide when students may see correct answers and explanations.</p>
          <div className="space-y-2 pt-1 text-xs">
            {[
              ['showAnswersImmediately', 'Show answers immediately after submitting'],
              ['showAnswersAfterQuiz', 'Show answers after quiz completion'],
              ['showExplanations', 'Show detailed answer explanations'],
              ['allowLaterReview', 'Allow later review from Quiz History'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(meta.answerSettings?.[key])}
                  onChange={(e) =>
                    setMeta({
                      ...meta,
                      answerSettings: { ...meta.answerSettings, [key]: e.target.checked },
                    })
                  }
                  className="rounded border-slate-300 text-accent focus:ring-accent"
                />
                {label}
              </label>
            ))}
          </div>
          <div className="pt-3 border-t border-lavender-200 flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={meta.shuffleQuestions} onChange={(e) => setMeta({ ...meta, shuffleQuestions: e.target.checked })} className="rounded text-accent" />
              Shuffle questions
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={meta.allowPowerUps} onChange={(e) => setMeta({ ...meta, allowPowerUps: e.target.checked })} className="rounded text-accent" />
              Enable power-ups
            </label>
          </div>
        </div>
      </div>

      {/* Question Builder Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-navy-900">Questions ({questions.length})</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPdfOpen(true)}>Import from PDF</Button>
          <Button variant="secondary" size="sm" onClick={openBankPicker}>
            <Database className="w-3.5 h-3.5" /> Import from Bank
          </Button>
          <Button variant="navy" size="sm" onClick={() => setQuestions((p) => [...p, createEmptyQuestion('mcq')])}>
            <Plus className="w-3.5 h-3.5" /> Add Question
          </Button>
        </div>
      </div>

      {/* Questions list */}
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={idx} className="surface-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                  {idx + 1}
                </span>
                <select
                  className="input-field py-1 text-xs w-auto"
                  value={q.type}
                  onChange={(e) => changeType(idx, e.target.value)}
                >
                  <option value="mcq">Multiple Choice</option>
                  <option value="true_false">True or False</option>
                  <option value="multi_select">Multiple Select</option>
                  <option value="image_based">Image-based</option>
                  <option value="short_answer">Short Answer</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button onClick={() => moveQuestion(idx, -1)} disabled={idx === 0} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button onClick={() => moveQuestion(idx, 1)} disabled={idx === questions.length - 1} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button onClick={() => setQuestions((p) => p.filter((_, i) => i !== idx))} className="p-1.5 rounded text-rose-600 hover:bg-rose-50" aria-label="Delete question">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="label-text">Question Prompt</label>
              <textarea
                rows={2}
                className="input-field"
                value={q.text}
                onChange={(e) => updateQuestion(idx, { text: e.target.value })}
                placeholder="Write a clear, unambiguous question..."
              />
            </div>

            {/* Image attachment */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-accent cursor-pointer hover:underline">
                <ImageIcon className="w-4 h-4" /> {q.imageUrl ? 'Change image' : 'Attach image'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(idx, e.target.files?.[0])} />
              </label>
              {q.imageUrl && (
                <div className="flex items-center gap-2">
                  <img src={resolveAssetUrl(q.imageUrl)} alt="Question visual" className="h-14 rounded border border-slate-200 object-cover" />
                  <button onClick={() => updateQuestion(idx, { imageUrl: '' })} className="text-xs text-rose-600 hover:underline">Remove</button>
                </div>
              )}
            </div>

            {/* Options / Answers */}
            {q.type === 'short_answer' ? (
              <div>
                <label className="label-text">Accepted Answer(s) — comma-separated</label>
                <input
                  className="input-field"
                  value={(q.correctAnswers || []).join(', ')}
                  onChange={(e) =>
                    updateQuestion(idx, {
                      correctAnswers: e.target.value.split(',').map((s) => s.trim()),
                    })
                  }
                  placeholder="queue, a queue"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  {q.type === 'multi_select' ? 'Check all correct options' : 'Select the correct option'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(q.options || []).map((opt, optIdx) => {
                    const isCorrect = (q.correctAnswers || []).includes(opt.id);
                    return (
                      <div key={opt.id} className={`flex items-center gap-2 p-2 rounded-lg border ${isCorrect ? 'border-teal-600 bg-emerald-50/40' : 'border-slate-200 bg-white'}`}>
                        <input
                          type={q.type === 'multi_select' ? 'checkbox' : 'radio'}
                          name={`correct-${idx}`}
                          checked={isCorrect}
                          onChange={() => {
                            if (q.type === 'multi_select') {
                              const next = isCorrect
                                ? q.correctAnswers.filter((a) => a !== opt.id)
                                : [...(q.correctAnswers || []), opt.id];
                              updateQuestion(idx, { correctAnswers: next });
                            } else {
                              updateQuestion(idx, { correctAnswers: [opt.id] });
                            }
                          }}
                          className="text-teal-600 focus:ring-teal-500"
                        />
                        <input
                          className="flex-1 text-sm bg-transparent focus:outline-none"
                          value={opt.text}
                          readOnly={q.type === 'true_false'}
                          onChange={(e) => {
                            const nextOpts = q.options.map((o, i) =>
                              i === optIdx ? { ...o, text: e.target.value } : o
                            );
                            updateQuestion(idx, { options: nextOpts });
                          }}
                          placeholder={`Option ${opt.id.toUpperCase()}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Metadata row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="label-text">Topic</label>
                <input className="input-field py-1.5 text-xs" value={q.topic || ''} onChange={(e) => updateQuestion(idx, { topic: e.target.value })} placeholder="Trees, Optics..." />
              </div>
              <div>
                <label className="label-text">Difficulty</label>
                <select className="input-field py-1.5 text-xs" value={q.difficulty} onChange={(e) => updateQuestion(idx, { difficulty: e.target.value })}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="label-text">Marks</label>
                <input type="number" min={1} max={100} className="input-field py-1.5 text-xs" value={q.marks} onChange={(e) => updateQuestion(idx, { marks: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label-text">Timer (sec)</label>
                <input type="number" min={5} max={300} className="input-field py-1.5 text-xs" value={q.timeLimit} onChange={(e) => updateQuestion(idx, { timeLimit: Number(e.target.value) })} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label-text">Answer Explanation (shown during review)</label>
                <textarea rows={2} className="input-field text-xs" value={q.explanation || ''} onChange={(e) => updateQuestion(idx, { explanation: e.target.value })} placeholder="Explain why the answer is correct..." />
              </div>
              <div>
                <label className="label-text">Hint (optional power-up)</label>
                <textarea rows={2} className="input-field text-xs" value={q.hint || ''} onChange={(e) => updateQuestion(idx, { hint: e.target.value })} placeholder="Gentle hint without revealing the answer..." />
              </div>
            </div>
          </div>
        ))}
      </div>

      <PdfQuizImportModal open={pdfOpen} onClose={() => setPdfOpen(false)} onAdd={items => {
        setQuestions(prev => {
          const empty = prev.length === 1 && prev[0].isNew && !prev[0].text.trim() &&
            !prev[0].options?.some(o => o.text.trim()) && !prev[0].imageUrl;
          return [...(empty ? [] : prev), ...items];
        });
        toast.success('Approved questions added to quiz.');
      }} />

      {/* Preview Modal */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Quiz Preview" subtitle={`${meta.title || 'Untitled Quiz'} • ${totalMarks} marks`} maxWidth="max-w-2xl">
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div key={idx} className="p-4 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Q{idx + 1} • {formatQuestionType(q.type)}</span>
                <span>{q.marks} pts • {q.timeLimit}s</span>
              </div>
              <p className="text-sm font-semibold text-navy-900">{q.text || '(Empty prompt)'}</p>
              {q.options?.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs">
                  {q.options.map((o) => (
                    <li key={o.id} className={q.correctAnswers?.includes(o.id) ? 'text-teal-700 font-semibold' : 'text-slate-600'}>
                      • {o.text} {q.correctAnswers?.includes(o.id) ? '(Correct)' : ''}
                    </li>
                  ))}
                </ul>
              )}
              {q.explanation && <p className="text-xs text-slate-500 mt-2 bg-slate-50 p-2 rounded">Explanation: {q.explanation}</p>}
            </div>
          ))}
        </div>
      </Modal>

      {/* Bank Import Modal */}
      <Modal open={bankOpen} onClose={() => setBankOpen(false)} title="Import from Question Bank" maxWidth="max-w-2xl">
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {bankQuestions.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">Your question bank is empty.</p>
          ) : (
            bankQuestions.map((bq) => (
              <div key={bq._id} className="p-3 rounded-lg border border-slate-200 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-navy-900">{bq.text}</p>
                  <div className="flex gap-1.5 mt-1">
                    <Badge tone="accent">{bq.topic}</Badge>
                    <Badge>{bq.difficulty}</Badge>
                    <Badge>{bq.marks} pts</Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="lavender"
                  onClick={() => {
                    setQuestions((p) => [...p, { ...bq, isNew: false, modified: false }]);
                    toast.success('Added question to quiz.');
                  }}
                >
                  Add
                </Button>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};

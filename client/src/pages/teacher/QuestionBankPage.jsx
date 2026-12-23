import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Database } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, ErrorAlert, LoadingState, Modal, PageHeader } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { formatQuestionType } from '../../utils/format';

export const QuestionBankPage = () => {
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    type: 'mcq',
    text: '',
    topic: '',
    subject: '',
    difficulty: 'medium',
    marks: 10,
    timeLimit: 30,
    explanation: '',
    options: [
      { id: 'a', text: '' },
      { id: 'b', text: '' },
      { id: 'c', text: '' },
      { id: 'd', text: '' },
    ],
    correctAnswers: ['a'],
  });
  const toast = useToast();

  const load = async () => {
    try {
      const { data } = await api.get('/questions', { params: { search, topic, difficulty, type } });
      setQuestions(data.questions || []);
      setTopics(data.topics || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(load, 220);
    return () => clearTimeout(id);
  }, [search, topic, difficulty, type]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/questions', form);
      toast.success('Question saved to bank.');
      setModalOpen(false);
      setForm({ ...form, text: '', explanation: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question from your bank?')) return;
    await api.delete(`/questions/${id}`);
    toast.success('Deleted.');
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reusable Library"
        title="Question Bank"
        subtitle="Store, search, filter, and reuse vetted questions across quizzes and revision sets."
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Add Question
          </Button>
        }
      />

      <div className="surface-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-field pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search question text, topic, or tags..." />
        </div>
        <select className="input-field" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All Topics</option>
          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select className="input-field" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <select className="input-field" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Type</option>
            <option value="mcq">MCQ</option>
            <option value="true_false">T/F</option>
            <option value="multi_select">Multi</option>
            <option value="short_answer">Short</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : questions.length === 0 ? (
        <EmptyState icon={Database} title="No questions found" description="Add questions directly here or save them while building quizzes." />
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div key={q._id} className="surface-card p-5 flex items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="navy">{formatQuestionType(q.type)}</Badge>
                  <Badge tone="accent">{q.topic}</Badge>
                  <Badge tone={q.difficulty === 'hard' ? 'danger' : q.difficulty === 'easy' ? 'success' : 'warning'}>
                    {q.difficulty}
                  </Badge>
                  <span className="text-xs text-slate-500">{q.marks} pts • {q.timeLimit}s</span>
                </div>
                <p className="text-sm font-semibold text-navy-900">{q.text}</p>
                {q.explanation && (
                  <p className="text-xs text-slate-500">Explanation: {q.explanation}</p>
                )}
              </div>
              <button onClick={() => handleDelete(q._id)} className="p-2 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Question to Bank" maxWidth="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <ErrorAlert message={error} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Topic</label>
              <input className="input-field" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Graphs" required />
            </div>
            <div>
              <label className="label-text">Difficulty</label>
              <select className="input-field" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Question Text</label>
            <textarea rows={2} className="input-field" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {form.options.map((opt, idx) => (
              <div key={opt.id} className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <input
                  type="radio"
                  name="bank-ans"
                  checked={form.correctAnswers[0] === opt.id}
                  onChange={() => setForm({ ...form, correctAnswers: [opt.id] })}
                />
                <input
                  className="text-sm flex-1 focus:outline-none"
                  placeholder={`Option ${opt.id.toUpperCase()}`}
                  value={opt.text}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      options: form.options.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o)),
                    })
                  }
                  required
                />
              </div>
            ))}
          </div>
          <div>
            <label className="label-text">Explanation</label>
            <textarea rows={2} className="input-field" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Question</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

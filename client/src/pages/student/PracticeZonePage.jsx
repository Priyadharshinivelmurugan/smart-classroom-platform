import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Sparkles, UserPlus, Search, Zap } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { formatModeLabel } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export const PracticeZonePage = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [mode, setMode] = useState('');
  const [search, setSearch] = useState('');
  const [classCode, setClassCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const load = async () => {
    try {
      const { data } = await api.get('/quizzes', { params: { mode, search } });
      setQuizzes(data.quizzes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(load, 220);
    return () => clearTimeout(id);
  }, [mode, search]);

  const startRevisionQuiz = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post('/learning/revision-quiz');
      toast.success(`Generated ${data.questionCount}-question revision quiz.`);
      navigate(`/student/attempt/${data.quizId}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const joinClass = async (e) => {
    e.preventDefault();
    if (!classCode.trim()) return;
    try {
      const { data } = await api.post('/classes/join', { code: classCode.trim() });
      toast.success(data.message);
      setClassCode('');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self-Paced Learning"
        title="Practice Zone"
        subtitle="Strengthen weak topics, attempt homework quizzes, or race the clock in Speed Challenge."
        actions={
          <Button variant="primary" loading={generating} onClick={startRevisionQuiz}>
            <Sparkles className="w-4 h-4" /> Auto Revision Quiz
          </Button>
        }
      />

      {/* Join Class Code */}
      <form onSubmit={joinClass} className="lavender-panel p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <p className="text-xs font-bold text-navy-900">Have a class join code?</p>
          <p className="text-[11px] text-slate-600">Enroll to unlock quizzes, assignments, and announcements for that cohort.</p>
        </div>
        <div className="flex gap-2">
          <input
            className="input-field py-1.5 w-36 font-mono uppercase text-xs"
            placeholder="CS201A"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value)}
          />
          <Button type="submit" variant="navy" size="sm">
            <UserPlus className="w-3.5 h-3.5" /> Join
          </Button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="surface-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-field pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search quizzes by title..." />
        </div>
        <select className="input-field sm:w-52" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">All Quiz Modes</option>
          <option value="practice">Individual Practice</option>
          <option value="speed_challenge">Speed Challenge</option>
          <option value="homework">Homework Quiz</option>
          <option value="scheduled">Scheduled Quiz</option>
          <option value="live_battle">Live Battle (Practice Copy)</option>
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : quizzes.length === 0 ? (
        <EmptyState icon={BookOpen} title="No quizzes found" description="Join a class or try generating an automatic revision quiz." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {quizzes.map((q) => (
            <div key={q._id} className="surface-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={q.mode === 'speed_challenge' ? 'warning' : 'accent'}>
                    {q.mode === 'speed_challenge' && <Zap className="w-3 h-3" />}
                    {formatModeLabel(q.mode)}
                  </Badge>
                  <span className="text-xs text-slate-500">{q.questionCount} Qs</span>
                </div>
                <h3 className="text-base font-bold text-navy-900 mt-3">{q.title}</h3>
                {q.description && <p className="text-xs text-slate-600 mt-1 line-clamp-2">{q.description}</p>}
                <p className="text-[11px] text-slate-400 mt-2">
                  {q.subject} • {q.totalMarks} marks {q.classId?.name ? `• ${q.classId.name}` : ''}
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={() => navigate(`/student/attempt/${q._id}`)}>
                Start Attempt
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

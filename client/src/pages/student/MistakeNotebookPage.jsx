import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NotebookPen, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const MistakeNotebookPage = () => {
  const [mistakes, setMistakes] = useState([]);
  const [filter, setFilter] = useState('unresolved');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  const load = async () => {
    try {
      const { data } = await api.get('/learning/mistake-notebook');
      setMistakes(data.mistakes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleResolved = async (questionId, resolved) => {
    await api.patch(`/learning/mistake-notebook/${questionId}/resolve`, { resolved });
    toast.success(resolved ? 'Marked as mastered.' : 'Moved back to review.');
    load();
  };

  const launchRevision = async () => {
    try {
      const { data } = await api.post('/learning/revision-quiz');
      navigate(`/student/attempt/${data.quizId}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const visible = mistakes.filter((m) =>
    filter === 'all' ? true : filter === 'resolved' ? m.resolved : !m.resolved
  );

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Smart Learning"
        title="Mistake Notebook"
        subtitle="Incorrectly answered questions are automatically saved here for focused review."
        actions={
          <Button variant="primary" onClick={launchRevision}>
            <Sparkles className="w-4 h-4" /> Practice Missed Questions
          </Button>
        }
      />

      <div className="flex gap-2">
        {[
          ['unresolved', 'Needs Review'],
          ['resolved', 'Mastered'],
          ['all', 'All Saved'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${
              filter === val ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No items in this view"
          description="Questions you miss during live or practice quizzes will appear here with explanations."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((m) => {
            const q = m.question;
            const correctText = (q.correctAnswers || [])
              .map((ans) => q.options?.find((o) => o.id === ans)?.text || ans)
              .join(', ');
            return (
              <div key={q._id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="accent">{m.topic}</Badge>
                    <Badge tone={m.resolved ? 'success' : 'danger'}>
                      {m.resolved ? 'Mastered' : `Missed ${m.wrongCount}x`}
                    </Badge>
                    {m.quiz?.title && <Badge>{m.quiz.title}</Badge>}
                  </div>
                  <Button
                    size="sm"
                    variant={m.resolved ? 'secondary' : 'lavender'}
                    onClick={() => toggleResolved(q._id, !m.resolved)}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> {m.resolved ? 'Revisit' : 'Mark Mastered'}
                  </Button>
                </div>

                <p className="text-sm font-bold text-navy-900">{q.text}</p>
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-teal-900">
                  <strong>Correct Answer:</strong> {correctText}
                </div>
                {q.explanation && (
                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

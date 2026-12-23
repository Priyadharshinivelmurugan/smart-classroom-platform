import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, UserPlus, UserMinus, Copy, Users, TrendingUp, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { Avatar, Badge, Button, EmptyState, ErrorAlert, LoadingState, PageHeader, StatTile } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const ClassDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = async () => {
    try {
      const res = await api.get(`/classes/${id}`);
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setAdding(true);
    try {
      const res = await api.post(`/classes/${id}/members`, { identifier });
      toast.success(res.data.message);
      setIdentifier('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (studentId, name) => {
    if (!window.confirm(`Remove ${name} from this class?`)) return;
    await api.delete(`/classes/${id}/members/${studentId}`);
    toast.success('Student removed.');
    load();
  };

  if (loading) return <LoadingState label="Loading class roster..." />;
  if (!data?.class) return <EmptyState title="Class not found" />;

  const { class: cls, students, stats } = data;

  return (
    <div className="space-y-6">
      <Link to="/teacher/classes" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to classes
      </Link>

      <PageHeader
        eyebrow={cls.subject}
        title={cls.name}
        subtitle={cls.description || 'Manage enrolled members and monitor class performance.'}
        actions={
          <button
            onClick={() => { navigator.clipboard.writeText(cls.code); toast.info(`Copied code: ${cls.code}`); }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-control bg-lavender-100 border border-lavender-200 font-mono text-sm font-bold text-navy-900"
          >
            Join Code: {cls.code} <Copy className="w-3.5 h-3.5 text-accent" />
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile label="Enrolled Students" value={stats.studentCount} icon={Users} tone="navy" />
        <StatTile label="Class Avg Accuracy" value={`${stats.avgAccuracy}%`} icon={TrendingUp} tone="success" />
        <StatTile label="Quiz Attempts" value={stats.totalAttempts} icon={CheckCircle2} tone="accent" />
      </div>

      {/* Add Student */}
      <div className="surface-card p-5">
        <h2 className="text-sm font-bold text-navy-900 mb-3">Enroll Student</h2>
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
          <input
            className="input-field flex-1"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter student email or Student ID (e.g., CS24-001)"
            required
          />
          <Button type="submit" loading={adding}>
            <UserPlus className="w-4 h-4" /> Add to Class
          </Button>
        </form>
        {error && <div className="mt-3"><ErrorAlert message={error} /></div>}
      </div>

      {/* Roster table */}
      <div className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-navy-900">Class Members ({students.length})</h2>
        </div>
        {students.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Users} title="No students enrolled yet" description="Add students above or share the class join code." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr>
                  <th className="table-head">Student</th>
                  <th className="table-head">Student ID</th>
                  <th className="table-head">Quizzes</th>
                  <th className="table-head">Avg Accuracy</th>
                  <th className="table-head">XP / Level</th>
                  <th className="table-head text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.fullName} src={s.avatarUrl} size="sm" />
                        <div>
                          <Link to={`/teacher/students/${s._id}`} className="font-semibold text-navy-900 hover:text-accent">
                            {s.fullName}
                          </Link>
                          <p className="text-xs text-slate-500">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell font-mono text-xs">{s.studentId || '—'}</td>
                    <td className="table-cell">{s.quizzesTaken}</td>
                    <td className="table-cell">
                      <Badge tone={s.avgAccuracy >= 75 ? 'success' : s.avgAccuracy >= 50 ? 'warning' : 'neutral'}>
                        {s.avgAccuracy}%
                      </Badge>
                    </td>
                    <td className="table-cell text-xs font-medium">{s.xp} XP • L{s.level}</td>
                    <td className="table-cell text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleRemove(s._id, s.fullName)}>
                        <UserMinus className="w-3.5 h-3.5 text-rose-600" /> Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

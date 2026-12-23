import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  BookOpenCheck,
  FileText,
  CheckCircle2,
  TrendingUp,
  PlusSquare,
  Radio,
  ClipboardList,
  CalendarCheck,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader, StatTile } from '../../components/ui';
import { formatDateTime, formatModeLabel } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/teacher')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading educator overview..." />;
  const stats = data?.stats || {};
  const trend = data?.performanceTrend || [];
  const upcoming = data?.upcomingQuizzes || [];
  const activity = data?.recentActivity || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user?.institutionName || 'Educator Workspace'}
        title={`Good day, ${user?.fullName?.split(' ')[0] || 'Educator'}`}
        subtitle="Track classroom momentum, run live assessments, and review student mastery."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/teacher/classes')}>
              Manage Classes
            </Button>
            <Button variant="navy" onClick={() => navigate('/teacher/live-quiz')}>
              <Radio className="w-4 h-4" /> Host Live Quiz
            </Button>
          </>
        }
      />

      {/* Primary KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatTile label="Total Students" value={stats.totalStudents ?? 0} icon={Users} tone="navy" />
        <StatTile label="Active Classes" value={stats.totalClasses ?? 0} icon={BookOpenCheck} />
        <StatTile label="Total Quizzes" value={stats.totalQuizzes ?? 0} icon={FileText} tone="accent" />
        <StatTile label="Completed Attempts" value={stats.completedQuizzes ?? 0} icon={CheckCircle2} />
        <StatTile
          label="Avg Performance"
          value={`${stats.avgPerformance ?? 0}%`}
          icon={TrendingUp}
          tone="success"
        />
      </div>

      {/* Main split grid: Chart + Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 surface-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-navy-900">7-Day Performance Trend</h2>
              <p className="text-xs text-slate-500">Average accuracy across completed student attempts</p>
            </div>
            <button
              onClick={() => navigate('/teacher/analytics')}
              className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
            >
              Full analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5548C8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#5548C8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avgAccuracy"
                  name="Avg Accuracy (%)"
                  stroke="#5548C8"
                  strokeWidth={2}
                  fill="url(#accGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="surface-card p-5">
            <h2 className="text-sm font-bold text-navy-900 mb-3">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-2">
              {[
                { label: 'Create New Quiz', desc: '5 question formats & preview', to: '/teacher/create-quiz', icon: PlusSquare },
                { label: 'Start Live Session', desc: 'Generate 6-digit Game PIN', to: '/teacher/live-quiz', icon: Radio },
                { label: 'Create Assignment', desc: 'Set deadlines & collect files', to: '/teacher/assignments', icon: ClipboardList },
                { label: 'Mark Attendance', desc: 'Daily roll & monthly export', to: '/teacher/attendance', icon: CalendarCheck },
              ].map(({ label, desc, to, icon: Icon }) => (
                <button
                  key={label}
                  onClick={() => navigate(to)}
                  className="flex items-center gap-3 p-3 rounded-lg border border-slate-200/80 hover:border-accent/40 hover:bg-lavender-50/50 text-left transition-colors"
                >
                  <div className="w-8 h-8 rounded-md bg-lavender-100 text-accent flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-navy-900">{label}</p>
                    <p className="text-[11px] text-slate-500">{desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lavender-panel p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-navy-900">Open Doubts</p>
              <p className="text-[11px] text-slate-600 mt-0.5">{stats.openDoubts ?? 0} awaiting reply</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/teacher/doubts')}>
              Review
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom split: Upcoming quizzes + Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900">Upcoming & Active Quizzes</h2>
            <button onClick={() => navigate('/teacher/live-quiz')} className="text-xs font-semibold text-accent hover:underline">
              View all
            </button>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No quizzes published yet"
              description="Create your first quiz to launch live sessions or assign practice."
              action={<Button size="sm" onClick={() => navigate('/teacher/create-quiz')}>Create Quiz</Button>}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((q) => (
                <div key={q._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900 truncate">{q.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge tone="accent">{formatModeLabel(q.mode)}</Badge>
                      {q.scheduledStart && (
                        <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatDateTime(q.scheduledStart)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/teacher/create-quiz?id=${q._id}`)}
                  >
                    Edit
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-4">Recent Classroom Activity</h2>
          {activity.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No student activity yet"
              description="Completed quizzes and live sessions will appear here in real time."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {activity.map((item) => (
                <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-800 font-medium">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{formatDateTime(item.timestamp)}</p>
                  </div>
                  <Badge tone="success">{item.meta}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

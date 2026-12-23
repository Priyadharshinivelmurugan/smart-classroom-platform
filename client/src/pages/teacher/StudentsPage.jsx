import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { Avatar, Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const StudentsPage = () => {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    try {
      const [sRes, pRes] = await Promise.all([
        api.get('/students', { params: { search, department } }),
        api.get('/students/pending-teachers'),
      ]);
      setStudents(sRes.data.students || []);
      setDepartments(sRes.data.departments || []);
      setPendingTeachers(pRes.data.pending || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [search, department]);

  const approveTeacher = async (id, name) => {
    await api.patch(`/students/approve-teacher/${id}`);
    toast.success(`${name} approved as Educator.`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directory"
        title="Students"
        subtitle="Search across all registered students, inspect profiles, and approve pending educators."
      />

      {pendingTeachers.length > 0 && (
        <div className="surface-card border-amber-200 bg-amber-50/40 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900 mb-3">
            <ShieldCheck className="w-4 h-4" /> Pending Teacher Approvals ({pendingTeachers.length})
          </div>
          <div className="space-y-2">
            {pendingTeachers.map((t) => (
              <div key={t._id} className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-amber-200/80">
                <div>
                  <p className="text-sm font-semibold text-navy-900">{t.fullName}</p>
                  <p className="text-xs text-slate-500">{t.email} • {t.institutionName}</p>
                </div>
                <Button size="sm" variant="navy" onClick={() => approveTeacher(t._id, t.fullName)}>
                  Approve Account
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="surface-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input-field pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, Student ID, email, or class..."
          />
        </div>
        <select
          className="input-field sm:w-56"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : students.length === 0 ? (
        <EmptyState icon={Users} title="No matching students" description="Try adjusting your search or department filter." />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="table-head">Student</th>
                  <th className="table-head">Student ID</th>
                  <th className="table-head">Department / Class</th>
                  <th className="table-head">Quizzes</th>
                  <th className="table-head">Avg Accuracy</th>
                  <th className="table-head">Progress</th>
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
                    <td className="table-cell text-xs">{[s.department, s.className].filter(Boolean).join(' • ') || '—'}</td>
                    <td className="table-cell">{s.quizzesTaken}</td>
                    <td className="table-cell">
                      <Badge tone={s.avgAccuracy >= 75 ? 'success' : s.avgAccuracy >= 50 ? 'warning' : 'neutral'}>
                        {s.avgAccuracy}%
                      </Badge>
                    </td>
                    <td className="table-cell text-xs font-medium text-slate-700">
                      L{s.level} • {s.xp} XP • {s.streak}d streak
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

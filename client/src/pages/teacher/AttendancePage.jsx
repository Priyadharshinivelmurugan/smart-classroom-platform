import React, { useEffect, useState } from 'react';
import { CalendarCheck, Download, Save } from 'lucide-react';
import { api, downloadAuthorizedFile } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const AttendancePage = () => {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [tab, setTab] = useState('daily');
  const [rows, setRows] = useState([]);
  const [monthly, setMonthly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.get('/classes').then(({ data }) => {
      const list = data.classes || [];
      setClasses(list);
      if (list[0]) setClassId(list[0]._id);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!classId) return;
    if (tab === 'daily') {
      api.get(`/attendance/class/${classId}`, { params: { date } }).then(({ data }) => setRows(data.rows || []));
    } else {
      api.get(`/attendance/class/${classId}/monthly`, { params: { month } }).then(({ data }) => setMonthly(data));
    }
  }, [classId, date, month, tab]);

  const setStatus = (idx, status) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, status } : r)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/attendance', {
        classId,
        date,
        records: rows.map((r) => ({ student: r.student._id, status: r.status, note: r.note || '' })),
      });
      toast.success('Attendance saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const exportExcel = async () => {
    try {
      await downloadAuthorizedFile(
        `/reports/attendance/${classId}/excel?month=${month}`,
        `attendance-${month}.xlsx`
      );
      toast.success('Attendance report exported.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Records"
        title="Attendance"
        subtitle="Mark daily attendance, review monthly percentages, and export Excel reports."
        actions={
          classId && (
            <Button variant="secondary" onClick={exportExcel}>
              <Download className="w-4 h-4" /> Export Excel
            </Button>
          )
        }
      />

      {classes.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="Create a class first" description="Attendance is tracked per class cohort." />
      ) : (
        <>
          <div className="surface-card p-4 flex flex-wrap items-center gap-3">
            <select className="input-field w-full sm:w-64" value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => <option key={c._id} value={c._id}>{c.name} ({c.code})</option>)}
            </select>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
              {[['daily', 'Daily Roll'], ['monthly', 'Monthly Summary']].map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setTab(val)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold ${tab === val ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === 'daily' ? (
              <input type="date" className="input-field w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
            ) : (
              <input type="month" className="input-field w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
            )}
          </div>

          {tab === 'daily' ? (
            <div className="surface-card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy-900">Roll Sheet — {date}</h2>
                <Button size="sm" loading={saving} onClick={handleSave} disabled={rows.length === 0}>
                  <Save className="w-3.5 h-3.5" /> Save Attendance
                </Button>
              </div>
              {rows.length === 0 ? (
                <div className="p-6"><EmptyState title="No students enrolled in this class" /></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead>
                      <tr>
                        <th className="table-head">Student</th>
                        <th className="table-head">Student ID</th>
                        <th className="table-head">Status</th>
                        <th className="table-head">Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, idx) => (
                        <tr key={r.student._id}>
                          <td className="table-cell font-medium text-navy-900">{r.student.fullName}</td>
                          <td className="table-cell font-mono text-xs">{r.student.studentId}</td>
                          <td className="table-cell">
                            <div className="flex gap-1.5">
                              {['present', 'absent', 'late', 'excused'].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setStatus(idx, st)}
                                  className={`px-2.5 py-1 rounded text-[11px] font-semibold capitalize border transition-colors ${
                                    r.status === st
                                      ? st === 'present'
                                        ? 'bg-teal-700 text-white border-teal-700'
                                        : st === 'absent'
                                        ? 'bg-rose-600 text-white border-rose-600'
                                        : st === 'late'
                                        ? 'bg-amber-600 text-white border-amber-600'
                                        : 'bg-navy-900 text-white border-navy-900'
                                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="table-cell">
                            <input
                              className="input-field py-1 text-xs"
                              placeholder="Optional note"
                              value={r.note || ''}
                              onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, note: e.target.value } : x)))}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="surface-card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-bold text-navy-900">
                  Monthly Summary — {month} ({monthly?.sessionsCount || 0} sessions recorded)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr>
                      <th className="table-head">Student</th>
                      <th className="table-head">Present</th>
                      <th className="table-head">Late</th>
                      <th className="table-head">Absent</th>
                      <th className="table-head">Excused</th>
                      <th className="table-head">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(monthly?.summary || []).map((row) => (
                      <tr key={row.student._id}>
                        <td className="table-cell font-medium text-navy-900">{row.student.fullName}</td>
                        <td className="table-cell">{row.present}</td>
                        <td className="table-cell">{row.late}</td>
                        <td className="table-cell">{row.absent}</td>
                        <td className="table-cell">{row.excused}</td>
                        <td className="table-cell">
                          <Badge tone={row.percentage >= 80 ? 'success' : row.percentage >= 60 ? 'warning' : 'danger'}>
                            {row.percentage}%
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

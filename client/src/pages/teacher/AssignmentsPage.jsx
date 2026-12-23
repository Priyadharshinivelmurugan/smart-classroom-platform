import React, { useEffect, useState } from 'react';
import { Plus, ClipboardList, Paperclip, Trash2, CheckCircle2 } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { Badge, Button, EmptyState, ErrorAlert, LoadingState, Modal, PageHeader } from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export const AssignmentsPage = () => {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [subsOpen, setSubsOpen] = useState(false);
  const [activeSubs, setActiveSubs] = useState({ assignment: null, submissions: [] });
  const [gradeDrafts, setGradeDrafts] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    instructions: '',
    dueDate: '',
    maxMarks: 100,
    classIds: [],
    files: [],
  });
  const toast = useToast();

  const load = async () => {
    try {
      const [aRes, cRes] = await Promise.all([api.get('/assignments'), api.get('/classes')]);
      setAssignments(aRes.data.assignments || []);
      setClasses(cRes.data.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (form.classIds.length === 0) return setError('Select at least one class.');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('instructions', form.instructions);
      fd.append('dueDate', form.dueDate);
      fd.append('maxMarks', form.maxMarks);
      fd.append('classIds', JSON.stringify(form.classIds));
      for (const f of form.files) fd.append('files', f);

      await api.post('/assignments', fd);
      toast.success('Assignment published.');
      setCreateOpen(false);
      setForm({ title: '', instructions: '', dueDate: '', maxMarks: 100, classIds: [], files: [] });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const viewSubmissions = async (assignment) => {
    const { data } = await api.get(`/assignments/${assignment._id}/submissions`);
    setActiveSubs(data);
    const drafts = {};
    for (const s of data.submissions || []) {
      drafts[s._id] = { marks: s.marks ?? '', feedback: s.feedback || '' };
    }
    setGradeDrafts(drafts);
    setSubsOpen(true);
  };

  const saveGrade = async (subId) => {
    const draft = gradeDrafts[subId] || {};
    await api.patch(`/assignments/submissions/${subId}/grade`, draft);
    toast.success('Grade and feedback saved.');
    viewSubmissions(activeSubs.assignment);
    load();
  };

  const deleteAssignment = async (id) => {
    if (!window.confirm('Delete this assignment and all submissions?')) return;
    await api.delete(`/assignments/${id}`);
    toast.success('Assignment deleted.');
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Coursework"
        title="Assignments"
        subtitle="Create coursework with reference files, review student submissions, and provide feedback."
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> Create Assignment
          </Button>
        }
      />

      {assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments yet"
          description="Publish your first assignment to collect submissions and track deadlines."
          action={<Button onClick={() => setCreateOpen(true)}>Create Assignment</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assignments.map((a) => (
            <div key={a._id} className="surface-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-navy-900">{a.title}</h3>
                  <button onClick={() => deleteAssignment(a._id)} className="text-slate-400 hover:text-rose-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{a.instructions}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(a.classIds || []).map((c) => <Badge key={c._id} tone="navy">{c.name}</Badge>)}
                  <Badge tone="accent">Due {formatDate(a.dueDate)}</Badge>
                  <Badge>{a.maxMarks} marks</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-600">
                  <strong>{a.submissionCount}</strong> submitted • <strong>{a.gradedCount}</strong> graded
                </span>
                <Button variant="secondary" size="sm" onClick={() => viewSubmissions(a)}>
                  View Submissions
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Assignment" maxWidth="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <ErrorAlert message={error} />
          <div>
            <label className="label-text">Title</label>
            <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="label-text">Instructions</label>
            <textarea rows={4} className="input-field" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Due Date</label>
              <input type="datetime-local" className="input-field" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
            </div>
            <div>
              <label className="label-text">Max Marks</label>
              <input type="number" min={1} className="input-field" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label-text">Assign to Classes</label>
            <div className="flex flex-wrap gap-2">
              {classes.map((c) => {
                const checked = form.classIds.includes(c._id);
                return (
                  <button
                    type="button"
                    key={c._id}
                    onClick={() =>
                      setForm({
                        ...form,
                        classIds: checked ? form.classIds.filter((id) => id !== c._id) : [...form.classIds, c._id],
                      })
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                      checked ? 'bg-accent text-white border-accent' : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="label-text">Reference Files (optional)</label>
            <input type="file" multiple className="text-xs" onChange={(e) => setForm({ ...form, files: [...(e.target.files || [])] })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish Assignment</Button>
          </div>
        </form>
      </Modal>

      <Modal open={subsOpen} onClose={() => setSubsOpen(false)} title={`Submissions: ${activeSubs.assignment?.title || ''}`} maxWidth="max-w-3xl">
        {activeSubs.submissions.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">No submissions received yet.</p>
        ) : (
          <div className="space-y-4">
            {activeSubs.submissions.map((s) => (
              <div key={s._id} className="p-4 rounded-lg border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-navy-900">{s.student?.fullName} <span className="font-mono text-xs text-slate-500">({s.student?.studentId})</span></p>
                    <p className="text-xs text-slate-500">Submitted {formatDateTime(s.submittedAt)}</p>
                  </div>
                  <Badge tone={s.status === 'graded' ? 'success' : s.status === 'late' ? 'warning' : 'info'}>
                    {s.status}
                  </Badge>
                </div>
                {s.textResponse && <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded">{s.textResponse}</p>}
                {s.files?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {s.files.map((f, idx) => (
                      <a key={idx} href={resolveAssetUrl(f.url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline bg-lavender-50 px-2.5 py-1 rounded">
                        <Paperclip className="w-3.5 h-3.5" /> {f.originalName}
                      </a>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="number"
                    className="input-field sm:col-span-3 py-1.5 text-xs"
                    placeholder={`Marks / ${activeSubs.assignment?.maxMarks}`}
                    value={gradeDrafts[s._id]?.marks ?? ''}
                    onChange={(e) => setGradeDrafts({ ...gradeDrafts, [s._id]: { ...gradeDrafts[s._id], marks: e.target.value } })}
                  />
                  <input
                    className="input-field sm:col-span-6 py-1.5 text-xs"
                    placeholder="Feedback for student..."
                    value={gradeDrafts[s._id]?.feedback ?? ''}
                    onChange={(e) => setGradeDrafts({ ...gradeDrafts, [s._id]: { ...gradeDrafts[s._id], feedback: e.target.value } })}
                  />
                  <Button size="sm" variant="navy" className="sm:col-span-3" onClick={() => saveGrade(s._id)}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Save Grade
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

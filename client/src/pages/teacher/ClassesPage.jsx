import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Copy, Trash2, Pencil, Users, BookOpenCheck, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorAlert,
  LoadingState,
  Modal,
  PageHeader,
} from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const emptyForm = { name: '', subject: '', department: '', semester: '', description: '' };

export const ClassesPage = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  const load = async () => {
    try {
      const { data } = await api.get('/classes');
      setClasses(data.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cls) => {
    setEditing(cls);
    setForm({
      name: cls.name,
      subject: cls.subject,
      department: cls.department || '',
      semester: cls.semester || '',
      description: cls.description || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await api.patch(`/classes/${editing._id}`, form);
        toast.success('Class updated.');
      } else {
        await api.post('/classes', form);
        toast.success('Class created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cls) => {
    if (!window.confirm(`Delete "${cls.name}"? Enrolled members will be unlinked.`)) return;
    await api.delete(`/classes/${cls._id}`);
    toast.success('Class deleted.');
    load();
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.info(`Copied join code: ${code}`);
  };

  if (loading) return <LoadingState label="Loading classes..." />;

  return (
    <div>
      <PageHeader
        eyebrow="Classroom Management"
        title="My Classes"
        subtitle="Organize student cohorts, share join codes, and monitor class-wise mastery."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Create Class
          </Button>
        }
      />

      {classes.length === 0 ? (
        <EmptyState
          icon={BookOpenCheck}
          title="No classes yet"
          description="Create your first class to enroll students, publish quizzes, and record attendance."
          action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Create Class</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {classes.map((cls) => (
            <div key={cls._id} className="surface-card flex flex-col overflow-hidden">
              <div className="h-1.5 bg-navy-900" />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge tone="accent">{cls.subject}</Badge>
                    <h3 className="text-base font-bold text-navy-900 mt-2">{cls.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {[cls.department, cls.semester].filter(Boolean).join(' • ') || 'General Cohort'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(cls)} className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-navy-900" aria-label="Edit class">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(cls)} className="p-1.5 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete class">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {cls.description && (
                  <p className="text-xs text-slate-600 mt-3 line-clamp-2">{cls.description}</p>
                )}

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                    <Users className="w-3.5 h-3.5" /> {cls.studentCount} students
                  </span>
                  <span className="font-semibold text-teal-700">Avg {cls.avgAccuracy}%</span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    onClick={() => copyCode(cls.code)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-lavender-50 border border-lavender-200 font-mono text-xs font-semibold text-navy-900 hover:bg-lavender-100"
                    title="Copy join code"
                  >
                    {cls.code} <Copy className="w-3 h-3 text-accent" />
                  </button>
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/teacher/classes/${cls._id}`)}>
                    Manage <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class' : 'Create New Class'}
        subtitle="Students can join using the automatically generated 6-character code."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <ErrorAlert message={error} />
          <div>
            <label className="label-text">Class Name</label>
            <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Data Structures & Algorithms" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">Subject</label>
              <input className="input-field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Computer Science" required />
            </div>
            <div>
              <label className="label-text">Semester / Term</label>
              <input className="input-field" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} placeholder="Semester 3" />
            </div>
          </div>
          <div>
            <label className="label-text">Department</label>
            <input className="input-field" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="School of Computing" />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea rows={3} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief syllabus focus or cohort notes..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Class'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

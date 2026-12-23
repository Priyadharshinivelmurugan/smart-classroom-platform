import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Paperclip, Upload } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, Modal, PageHeader } from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export const StudentAssignmentsPage = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [textResponse, setTextResponse] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = async () => {
    try {
      const { data } = await api.get('/assignments');
      setAssignments(data.assignments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submitWork = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('textResponse', textResponse);
      for (const f of files) fd.append('files', f);
      await api.post(`/assignments/${active._id}/submit`, fd);
      toast.success('Assignment submitted.');
      setActive(null);
      setTextResponse('');
      setFiles([]);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Coursework"
        title="Assignments"
        subtitle="View deadlines, submit your work, and read educator feedback."
      />

      {assignments.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No assignments assigned" description="Enroll in a class to receive coursework." />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const sub = a.mySubmission;
            const pastDue = Date.now() > new Date(a.dueDate).getTime();
            return (
              <div key={a._id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-navy-900">{a.title}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <Badge tone={pastDue && !sub ? 'danger' : 'accent'}>Due {formatDate(a.dueDate)}</Badge>
                      <Badge>{a.maxMarks} marks</Badge>
                      {sub ? (
                        <Badge tone={sub.status === 'graded' ? 'success' : sub.status === 'late' ? 'warning' : 'info'}>
                          {sub.status}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Not submitted</Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={sub ? 'secondary' : 'primary'}
                    onClick={() => {
                      setActive(a);
                      setTextResponse(sub?.textResponse || '');
                      setFiles([]);
                    }}
                  >
                    <Upload className="w-3.5 h-3.5" /> {sub ? 'Update Submission' : 'Submit Work'}
                  </Button>
                </div>

                <p className="text-sm text-slate-600 whitespace-pre-wrap">{a.instructions}</p>

                {a.attachments?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {a.attachments.map((f, idx) => (
                      <a key={idx} href={resolveAssetUrl(f.url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline bg-lavender-50 px-2.5 py-1 rounded">
                        <Paperclip className="w-3.5 h-3.5" /> {f.originalName}
                      </a>
                    ))}
                  </div>
                )}

                {sub && (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <p className="text-slate-600">
                      Submitted {formatDateTime(sub.submittedAt)}
                      {sub.marks !== null && sub.marks !== undefined && (
                        <span className="ml-2 font-bold text-teal-700">
                          • Score: {sub.marks}/{a.maxMarks}
                        </span>
                      )}
                    </p>
                    {sub.feedback && (
                      <p className="text-navy-900 mt-1">
                        <strong>Teacher Feedback:</strong> {sub.feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(active)} onClose={() => setActive(null)} title={`Submit: ${active?.title || ''}`}>
        <form onSubmit={submitWork} className="space-y-4">
          <div>
            <label className="label-text">Written Response</label>
            <textarea rows={4} className="input-field" value={textResponse} onChange={(e) => setTextResponse(e.target.value)} placeholder="Type your answer or notes here..." />
          </div>
          <div>
            <label className="label-text">Attach Files (PDF, Docs, Images)</label>
            <input type="file" multiple className="text-xs" onChange={(e) => setFiles([...(e.target.files || [])])} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setActive(null)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Submit Assignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

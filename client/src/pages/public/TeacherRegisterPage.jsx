import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { Button, ErrorAlert, PasswordInput, SuccessAlert } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const TeacherRegisterPage = () => {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    institutionName: '',
    inviteCode: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { registerTeacher } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const data = await registerTeacher({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        institutionName: form.institutionName.trim(),
        inviteCode: form.inviteCode.trim(),
        password: form.password,
      });
      if (data.token) {
        toast.success('Teacher account created.');
        navigate('/teacher/dashboard');
      } else if (!data.pendingApproval && !data.verificationRequired) {
        setSuccessMsg('Faculty registration successful. Your account is approved. You can now sign in.');
      } else if (data.verificationRequired && (!data.emailServiceConfigured || data.emailSent === false)) {
        setError(
          data.message ||
            'Email verification is required, but SMTP is unavailable so the verification email could not be sent. Your account is not ready to use yet.'
        );
      } else if (data.verificationRequired && data.emailSent) {
        setSuccessMsg(
          data.pendingApproval
            ? 'Teacher registration received. Please check your inbox to verify your email, and wait for administrator approval.'
            : 'Faculty registration successful. Your account is approved. Please check your inbox to verify your email before signing in.'
        );
      } else {
        setSuccessMsg(data.message);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to home
          </Link>
          <LectioLogo size="sm" />
        </div>

        <div className="surface-card p-7 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-navy-900">Educator / Admin registration</h1>
          <p className="text-sm text-slate-500 mt-1">
            Teacher and Admin share one protected role. Controlled access prevents unauthorized accounts.
          </p>

          <div className="mt-4 p-3 rounded-lg bg-lavender-50 border border-lavender-200 flex items-start gap-2.5 text-xs text-slate-700">
            <ShieldAlert className="w-4 h-4 text-accent mt-0.5 shrink-0" />
            <span>
              Enter your institution’s faculty invite code for instant activation. Without a code, your registration enters an administrator approval queue.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <ErrorAlert message={error} />
            <SuccessAlert message={successMsg} />

            <div>
              <label className="label-text">Full name</label>
              <input className="input-field" value={form.fullName} onChange={update('fullName')} placeholder="Dr. Elena Rostova" required />
            </div>

            <div>
              <label className="label-text">Institutional email</label>
              <input className="input-field" type="email" value={form.email} onChange={update('email')} placeholder="faculty@university.edu" required />
            </div>

            <div>
              <label className="label-text">Institution name</label>
              <input className="input-field" value={form.institutionName} onChange={update('institutionName')} placeholder="Northbridge Institute of Technology" required />
            </div>

            <div>
              <label className="label-text">Faculty invite code (optional for approval queue)</label>
              <input className="input-field font-mono" value={form.inviteCode} onChange={update('inviteCode')} placeholder="Configured in server/.env" />
            </div>

            <div>
              <label className="label-text">Password</label>
              <PasswordInput value={form.password} onChange={update('password')} showStrength placeholder="Minimum 8 characters" required />
            </div>

            <div>
              <label className="label-text">Confirm password</label>
              <PasswordInput value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Re-enter password" required />
            </div>

            <Button type="submit" variant="navy" size="lg" className="w-full" loading={loading}>
              Submit Faculty Registration
            </Button>
          </form>

          <p className="text-xs text-slate-500 text-center mt-5">
            Already approved?{' '}
            <Link to="/login?role=teacher" className="font-semibold text-accent hover:underline">
              Teacher Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

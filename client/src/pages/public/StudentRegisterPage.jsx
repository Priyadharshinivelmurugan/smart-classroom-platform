import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { Button, ErrorAlert, PasswordInput, SuccessAlert } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const StudentRegisterPage = () => {
  const [form, setForm] = useState({
    fullName: '',
    studentId: '',
    email: '',
    department: '',
    className: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [registeredInfo, setRegisteredInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const { registerStudent } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRegisteredInfo(null);
    if (form.password.length < 8) {
      return setError('Password must be at least 8 characters.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }
    setLoading(true);
    try {
      const data = await registerStudent({
        fullName: form.fullName.trim(),
        studentId: form.studentId.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        className: form.className.trim(),
        password: form.password,
      });
      if (data.token) {
        toast.success('Student account created successfully.');
        navigate('/student/dashboard');
      } else {
        setRegisteredInfo({
          message: data.message,
          emailServiceConfigured: data.emailServiceConfigured,
        });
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
          <h1 className="font-display text-2xl font-bold text-navy-900">Create student account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Join live classroom quizzes, track progress, and access personalized revision.
          </p>

          {registeredInfo ? (
            <div className="mt-6 space-y-4">
              <SuccessAlert message="Registered successfully." />
              <Link to="/login?role=student" className="block">
                <Button variant="primary" size="lg" className="w-full">
                  Go to Student Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <ErrorAlert message={error} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Full name</label>
                <input className="input-field" value={form.fullName} onChange={update('fullName')} placeholder="Aarav Menon" required />
              </div>
              <div>
                <label className="label-text">Student ID</label>
                <input className="input-field uppercase font-mono" value={form.studentId} onChange={update('studentId')} placeholder="CS24-001" required />
              </div>
            </div>

            <div>
              <label className="label-text">Email address</label>
              <input className="input-field" type="email" value={form.email} onChange={update('email')} placeholder="student@institution.edu" required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Department</label>
                <input className="input-field" value={form.department} onChange={update('department')} placeholder="Computer Science" required />
              </div>
              <div>
                <label className="label-text">Class / Section</label>
                <input className="input-field" value={form.className} onChange={update('className')} placeholder="CS-2A" required />
              </div>
            </div>

            <div>
              <label className="label-text">Password</label>
              <PasswordInput value={form.password} onChange={update('password')} showStrength placeholder="Minimum 8 characters" required />
            </div>

            <div>
              <label className="label-text">Confirm password</label>
              <PasswordInput value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Re-enter password" required />
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              Create Account
            </Button>
            </form>
          )}

          <p className="text-xs text-slate-500 text-center mt-5">
            Already registered?{' '}
            <Link to="/login?role=student" className="font-semibold text-accent hover:underline">
              Student Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

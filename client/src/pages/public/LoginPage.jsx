import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, GraduationCap } from 'lucide-react';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { Button, ErrorAlert, PasswordInput, SuccessAlert } from '../../components/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const LoginPage = () => {
  const [params] = useSearchParams();
  const initialRole = params.get('role') === 'teacher' ? 'teacher' : 'student';
  const [role, setRole] = useState(initialRole);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [canResend, setCanResend] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResendMsg('');
    setUnverifiedEmail('');
    setCanResend(false);
    if (!identifier.trim() || !password) {
      setError('Please enter your credentials.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await login({ identifier: identifier.trim(), password, role, rememberMe });
      toast.success(`Welcome back, ${data.user.fullName}`);
      const pin = params.get('pin') || '';
      navigate(data.user.role === 'teacher' ? '/teacher/dashboard' :
        /^\d{6}$/.test(pin) ? '/join?pin=' + pin : '/student/dashboard');
    } catch (err) {
      setError(err.message);
      if (err.data?.code === 'EMAIL_NOT_VERIFIED' && err.data?.email) {
        setUnverifiedEmail(err.data.email);
        setCanResend(Boolean(err.data.emailServiceConfigured));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    setResending(true);
    setResendMsg('');
    try {
      const { data } = await api.post('/auth/resend-verification', { email: unverifiedEmail });
      setResendMsg(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left editorial panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-navy-900 text-white p-12 flex-col justify-between">
        <div>
          <Link to="/">
            <LectioLogo light showTagline />
          </Link>
          <h1 className="font-display text-3xl font-bold mt-16 leading-tight">
            Focused instruction, transparent feedback, measurable mastery.
          </h1>
          <p className="text-sm text-slate-300 mt-4 leading-relaxed max-w-sm">
            Sign in with your educator email or student credentials to access live quizzes, assignments, revision notebooks, and classroom analytics.
          </p>
        </div>

        <div className="border-t border-navy-800 pt-6 text-xs text-slate-400">
          Protected with role-based JWT authentication and bcrypt password hashing.
        </div>
      </div>

      {/* Right form */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20 bg-canvas">
        <div className="w-full max-w-md mx-auto">
          <div className="flex items-center justify-between mb-8">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to home
            </Link>
            <div className="lg:hidden">
              <LectioLogo size="sm" />
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold text-navy-900">Sign in to Smart Classroom Platform</h2>
          <p className="text-sm text-slate-500 mt-1">Select your role to continue to your workspace.</p>

          {/* Role switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-lg mt-6">
            <button
              type="button"
              onClick={() => { setRole('student'); setError(''); }}
              className={`flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-all ${
                role === 'student'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              <GraduationCap className="w-4 h-4" /> Student
            </button>
            <button
              type="button"
              onClick={() => { setRole('teacher'); setError(''); }}
              className={`flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-all ${
                role === 'teacher'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" /> Teacher / Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ErrorAlert message={error} />
            <SuccessAlert message={resendMsg} />
            {unverifiedEmail && canResend && (
              <div className="flex items-center justify-between gap-2 p-3 rounded-control bg-lavender-50 border border-lavender-200 text-xs text-slate-700">
                <span>Need a new link for <strong>{unverifiedEmail}</strong>?</span>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="font-semibold text-accent hover:underline disabled:opacity-50 shrink-0"
                >
                  {resending ? 'Sending...' : 'Resend email'}
                </button>
              </div>
            )}

            <div>
              <label className="label-text" htmlFor="identifier">
                {role === 'teacher' ? 'Email address' : 'Email address or Student ID'}
              </label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === 'teacher' ? 'faculty@institution.edu' : 'email@school.edu or CS24-001'}
                className="input-field"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label-text mb-0" htmlFor="password">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-accent hover:underline">
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-accent focus:ring-accent"
              />
              Keep me signed in on this device
            </label>

            <Button type="submit" variant={role === 'teacher' ? 'navy' : 'primary'} size="lg" className="w-full" loading={submitting}>
              Sign in as {role === 'teacher' ? 'Teacher' : 'Student'}
            </Button>
          </form>

          <p className="text-xs text-slate-500 text-center mt-6">
            New to Smart Classroom Platform?{' '}
            {role === 'teacher' ? (
              <Link to="/register/teacher" className="font-semibold text-accent hover:underline">
                Register faculty account
              </Link>
            ) : (
              <Link to="/register/student" className="font-semibold text-accent hover:underline">
                Create student account
              </Link>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

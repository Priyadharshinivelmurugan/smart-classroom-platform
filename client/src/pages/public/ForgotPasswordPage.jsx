import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { Button, ErrorAlert, SuccessAlert } from '../../components/ui';
import { api } from '../../services/api';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to login
          </Link>
          <LectioLogo size="sm" />
        </div>
        <div className="surface-card p-7">
          <h1 className="font-display text-xl font-bold text-navy-900">Reset your password</h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter your account email and we will send a time-limited reset link.
          </p>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <ErrorAlert message={error} />
            <SuccessAlert message={success} />
            <div>
              <label className="label-text">Email address</label>
              <input className="input-field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@institution.edu" required />
            </div>
            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Send Reset Link
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

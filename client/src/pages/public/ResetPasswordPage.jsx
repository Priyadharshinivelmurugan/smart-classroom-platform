import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { Button, ErrorAlert, PasswordInput, SuccessAlert } from '../../components/ui';
import { api } from '../../services/api';

export const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!token) return setError('Missing reset token.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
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
        <div className="flex justify-center mb-6">
          <LectioLogo />
        </div>
        <div className="surface-card p-7">
          <h1 className="font-display text-xl font-bold text-navy-900">Set a new password</h1>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <ErrorAlert message={error} />
            <SuccessAlert message={success} />
            <div>
              <label className="label-text">New password</label>
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} showStrength required />
            </div>
            <div>
              <label className="label-text">Confirm new password</label>
              <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Update Password
            </Button>
          </form>
          {success && (
            <div className="mt-4 text-center">
              <Link to="/login" className="text-xs font-semibold text-accent hover:underline">
                Proceed to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

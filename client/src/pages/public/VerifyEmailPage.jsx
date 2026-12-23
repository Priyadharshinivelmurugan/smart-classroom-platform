import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { Button } from '../../components/ui';
import { api } from '../../services/api';

export const VerifyEmailPage = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const verifiedTokenRef = useRef('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }
    // Guard against React StrictMode double-invoking single-use verification tokens
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    api
      .post('/auth/verify-email', { token })
      .then(({ data }) => {
        setStatus('success');
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message);
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto text-center">
        <div className="flex justify-center mb-6">
          <LectioLogo />
        </div>
        <div className="surface-card p-8">
          {status === 'loading' && (
            <div className="flex flex-col items-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-accent" />
              <p className="text-sm">Verifying your email address...</p>
            </div>
          )}
          {status === 'success' && (
            <>
              <CheckCircle2 className="w-10 h-10 text-teal-700 mx-auto mb-3" />
              <h1 className="font-display text-xl font-bold text-navy-900">Email verified</h1>
              <p className="text-sm text-slate-600 mt-2">{message}</p>
              <Link to="/login" className="inline-block mt-6">
                <Button variant="primary">Continue to Login</Button>
              </Link>
            </>
          )}
          {status === 'error' && (
            <>
              <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
              <h1 className="font-display text-xl font-bold text-navy-900">Verification failed</h1>
              <p className="text-sm text-slate-600 mt-2">{message}</p>
              <Link to="/login" className="inline-block mt-6">
                <Button variant="secondary">Return to Login</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

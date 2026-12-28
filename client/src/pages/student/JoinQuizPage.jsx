import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Users, ArrowRight } from 'lucide-react';
import { QuizQrScanner } from '../../components/quiz/QuizQrScanner';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button, ErrorAlert, PageHeader } from '../../components/ui';
import { LectioLogo } from '../../components/brand/LectioLogo';
import { formatModeLabel } from '../../utils/format';

export const JoinQuizPage = ({ standalone = false }) => {
  const [params] = useSearchParams();
  const [pin, setPin] = useState(params.get('pin') || '');
  const [session, setSession] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const lookup = async (pinValue) => {
    const clean = String(pinValue || '').replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setError('Please enter a valid 6-digit Game PIN.');
      return;
    }
    if (!isAuthenticated) {
      navigate(`/login?role=student&pin=${clean}`);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await api.get(`/sessions/lookup/${clean}`);
      setSession(data.session);
      if (data.session.teams?.[0]) setTeamName(data.session.teams[0].name);
    } catch (err) {
      setSession(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.get('pin')?.length === 6 && isAuthenticated) {
      lookup(params.get('pin'));
    }
  }, [isAuthenticated]);

  const enterLobby = () => {
    const qs = teamName ? `?team=${encodeURIComponent(teamName)}` : '';
    navigate(`/student/live/${session.gamePin}${qs}`);
  };

  const inner = (
    <div className="max-w-lg mx-auto w-full space-y-6">
      {!standalone && (
        <PageHeader
          eyebrow="Real-Time Session"
          title="Join Live Quiz"
          subtitle="Enter the 6-digit Game PIN shared by your instructor."
        />
      )}

      <div className="surface-card p-7 space-y-5">
        {standalone && (
          <div className="text-center pb-2">
            <div className="flex justify-center mb-4"><LectioLogo /></div>
            <h1 className="font-display text-2xl font-bold text-navy-900">Join a Live Quiz</h1>
            <p className="text-sm text-slate-500 mt-1">Enter your teacher’s 6-digit Game PIN to enter the lobby.</p>
          </div>
        )}

        <ErrorAlert message={error} />

        <Button variant="secondary" onClick={() => setScannerOpen(true)}>Scan QR code</Button>
        <QuizQrScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onPin={value => {
          setPin(value); lookup(value);
        }} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(pin);
          }}
          className="space-y-4"
        >
          <div>
            <label className="label-text">Game PIN</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g., 482910"
              className="input-field text-center font-mono text-2xl tracking-[0.28em] py-3"
              required
            />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            <KeyRound className="w-4 h-4" /> Find Live Session
          </Button>
        </form>

        {session && (
          <div className="p-4 rounded-lg bg-lavender-50 border border-lavender-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="accent">{formatModeLabel(session.mode)}</Badge>
              <span className="text-xs text-slate-600 inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {session.participantCount} joined
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">{session.quizTitle}</h3>
              <p className="text-xs text-slate-600">Hosted by {session.hostName}</p>
            </div>
            {session.mode === 'team_battle' && session.teams?.length > 0 && (
              <div>
                <label className="label-text">Choose your team</label>
                <div className="grid grid-cols-2 gap-2">
                  {session.teams.map((t) => (
                    <button
                      type="button"
                      key={t.name}
                      onClick={() => setTeamName(t.name)}
                      className={`py-2 px-3 rounded-md border text-xs font-semibold ${
                        teamName === t.name
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Button variant="navy" className="w-full" onClick={enterLobby}>
              Enter Waiting Lobby <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        {inner}
      </div>
    );
  }

  return inner;
};

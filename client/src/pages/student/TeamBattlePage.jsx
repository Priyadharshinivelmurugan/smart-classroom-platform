import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users2, Shield, ArrowRight } from 'lucide-react';
import { Button, PageHeader } from '../../components/ui';

export const TeamBattlePage = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        eyebrow="Collaborative Competition"
        title="Team Battle"
        subtitle="Compete together in live class sessions where every teammate’s accuracy boosts your shared score."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-navy-900 text-white rounded-card p-7 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center mb-4">
              <Users2 className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-bold">Join Active Team Battle</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              When your teacher launches a session in Team Battle mode, enter the Game PIN and pick your assigned squad to compete on the live team leaderboard.
            </p>
          </div>
          <Button variant="primary" className="mt-6 w-fit" onClick={() => navigate('/student/join-quiz')}>
            Enter Game PIN <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="lavender-panel p-7 space-y-4">
          <div className="w-10 h-10 rounded-lg bg-white text-accent border border-lavender-200 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-navy-900">How Team Scoring Works</h3>
          <ul className="text-sm text-slate-700 space-y-2">
            <li>• Every correct answer contributes to both your individual rank and your team total.</li>
            <li>• Speed bonuses reward accurate, confident responses fairly.</li>
            <li>• Team standings update live after each question review.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

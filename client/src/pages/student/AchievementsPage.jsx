import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Flame, Trophy, Target, Flag, BookOpen, Zap, Lock } from 'lucide-react';
import { api } from '../../services/api';
import { Avatar, Badge, LoadingState, PageHeader, StatTile } from '../../components/ui';
import { AnimatedCounter, XpProgressBar } from '../../components/quiz/QuizFeedbackMotion';

const ICON_MAP = {
  flag: Flag,
  'book-open': BookOpen,
  target: Target,
  flame: Flame,
  zap: Zap,
  award: Award,
  trophy: Trophy,
};

export const AchievementsPage = () => {
  const [achData, setAchData] = useState(null);
  const [period, setPeriod] = useState('weekly');
  const [lb, setLb] = useState(null);
  const [loading, setLoading] = useState(true);
  const reduced = useReducedMotion();

  useEffect(() => {
    api.get('/gamification/achievements').then((r) => setAchData(r.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get('/gamification/leaderboards', { params: { period } }).then((r) => setLb(r.data));
  }, [period]);

  if (loading) return <LoadingState />;
  const stats = achData?.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gamification"
        title="Achievements & Leaderboards"
        subtitle="Track XP milestones, earned badges, streaks, and class rankings."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total XP" value={<AnimatedCounter value={stats.xp ?? 0} />} icon={Award} tone="accent" />
        <StatTile
          label="Current Level"
          value={<>Level <AnimatedCounter value={stats.level ?? 1} /></>}
          hint={`${stats.progressPercent ?? 0}% to next`}
          icon={Trophy}
          tone="navy"
        />
        <StatTile
          label="Longest Streak"
          value={<AnimatedCounter value={stats.longestStreak ?? 0} suffix="d" />}
          hint={`Active: ${stats.streak ?? 0}d`}
          icon={Flame}
          tone="success"
        />
        <StatTile
          label="Badges Unlocked"
          value={<><AnimatedCounter value={stats.unlockedCount ?? 0} /> / {stats.totalCount ?? 0}</>}
          icon={Target}
        />
      </div>

      {typeof stats.progressPercent === 'number' && (
        <XpProgressBar
          level={stats.level ?? 1}
          totalXp={stats.xp ?? 0}
          levelProgress={{
            currentLevelBase: stats.currentLevelBase ?? 0,
            nextLevelXp: stats.nextLevelXp ?? 200,
            progressPercent: stats.progressPercent,
          }}
        />
      )}

      {/* Badges grid */}
      <div className="surface-card p-6">
        <h2 className="text-base font-bold text-navy-900 mb-4">Achievement Badges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(achData?.achievements || []).map((b, idx) => {
            const Icon = ICON_MAP[b.icon] || Award;
            return (
              <motion.div
                key={b.code}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.22, delay: reduced ? 0 : Math.min(idx * 0.04, 0.25) }}
                whileHover={b.unlocked && !reduced ? { y: -2 } : undefined}
                className={`p-4 rounded-lg border flex items-start gap-3.5 transition-shadow ${
                  b.unlocked
                    ? 'bg-lavender-50 border-lavender-200 hover:shadow-card'
                    : 'bg-slate-50/70 border-slate-200 opacity-70'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    b.unlocked ? 'bg-accent text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {b.unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-navy-900">{b.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{b.description}</p>
                  <Badge tone={b.unlocked ? 'accent' : 'neutral'} className="mt-2">
                    +{b.xpReward} XP {b.unlocked ? '• Earned' : ''}
                  </Badge>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Leaderboards */}
      <div className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900">Leaderboard</h2>
            {lb?.myRank && <p className="text-xs text-slate-500">Your current rank: <strong>#{lb.myRank}</strong></p>}
          </div>
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              ['weekly', 'Weekly'],
              ['monthly', 'Monthly'],
              ['all', 'All-Time'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                onClick={() => setPeriod(val)}
                className={`px-3 py-1 rounded-md text-xs font-semibold ${
                  period === val ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {(lb?.rankings || []).map((r) => (
            <div
              key={r.userId}
              className={`px-5 py-3 flex items-center justify-between gap-4 ${
                r.isMe ? 'bg-lavender-50' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                    r.rank <= 3 ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {r.rank}
                </span>
                <Avatar name={r.fullName} src={r.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-900 truncate">
                    {r.fullName} {r.isMe && <span className="text-accent text-xs">(You)</span>}
                  </p>
                  <p className="text-[11px] text-slate-500">{r.department || r.className || r.studentId}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-sm font-bold text-accent">{r.xp} XP</p>
                <p className="text-[11px] text-slate-400">L{r.level} • {r.streak}d streak</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

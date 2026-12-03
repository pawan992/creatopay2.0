import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Trophy } from 'lucide-react';
import { CHALLENGE_STATUS } from '../constants/appConfig';
import { getAllChallenges } from '../services/challengeService';
import usePageMeta from '../hooks/usePageMeta';
import ChallengeCard from '../components/challenge/ChallengeCard';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import { StaggerGrid, StaggerItem } from '../components/visuals/MotionPrimitives';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';

export default function ChallengesPage() {
  usePageMeta({
    title: 'Art Challenges & Competitions',
    description:
      'Participate in official SketchStartup art challenges, climb transparent community leaderboards, and win QR-verifiable certificates.',
  });

  const [challenges, setChallenges] = useState([]);
  const [activeTab, setActiveTab] = useState(CHALLENGE_STATUS.ACTIVE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadChallenges = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllChallenges();
      setChallenges(data);

      // Automatically switch to a populated tab if active has 0 items
      const hasActive = data.some((c) => c.status === CHALLENGE_STATUS.ACTIVE);
      if (!hasActive) {
        if (data.some((c) => c.status === CHALLENGE_STATUS.UPCOMING)) {
          setActiveTab(CHALLENGE_STATUS.UPCOMING);
        } else if (data.some((c) => c.status === CHALLENGE_STATUS.CLOSED)) {
          setActiveTab(CHALLENGE_STATUS.CLOSED);
        }
      }
    } catch (err) {
      console.error('Challenges fetch error:', err);
      setError('Unable to load art challenges right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  const counts = useMemo(
    () => ({
      [CHALLENGE_STATUS.ACTIVE]: challenges.filter((c) => c.status === CHALLENGE_STATUS.ACTIVE)
        .length,
      [CHALLENGE_STATUS.UPCOMING]: challenges.filter((c) => c.status === CHALLENGE_STATUS.UPCOMING)
        .length,
      [CHALLENGE_STATUS.CLOSED]: challenges.filter((c) => c.status === CHALLENGE_STATUS.CLOSED)
        .length,
    }),
    [challenges]
  );

  const visibleChallenges = useMemo(
    () => challenges.filter((c) => c.status === activeTab),
    [challenges, activeTab]
  );

  const tabs = [
    { id: CHALLENGE_STATUS.ACTIVE, label: 'Active', count: counts[CHALLENGE_STATUS.ACTIVE] },
    { id: CHALLENGE_STATUS.UPCOMING, label: 'Upcoming', count: counts[CHALLENGE_STATUS.UPCOMING] },
    { id: CHALLENGE_STATUS.CLOSED, label: 'Completed', count: counts[CHALLENGE_STATUS.CLOSED] },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Neon Trophy Hero Banner */}
      <div className="glass-panel relative mb-10 overflow-hidden border-accent-violet/40 p-6 sm:p-10">
        <CosmicCanvas3D variant="ambient" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-72 w-72 rounded-full bg-accent-gold/20 blur-[100px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/4 h-64 w-64 rounded-full bg-accent-violet/25 blur-[100px]"
        />

        <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/40 bg-accent-gold/10 px-3 py-1 text-xs font-semibold text-accent-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Official Competitions &amp; Verifiable Awards
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              Art <span className="text-gradient-gold">Challenges</span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
              Take part in exciting art challenges, earn verified community votes, and unlock
              official QR-verifiable certificates for your portfolio.
            </p>
          </div>

          <motion.div
            animate={{ y: [0, -8, 0], rotate: [0, 2, -2, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-accent-gold/45 bg-gradient-to-br from-accent-gold/25 via-accent-violet/20 to-surface shadow-goldGlow sm:flex"
          >
            <Trophy className="h-12 w-12 text-accent-gold drop-shadow-[0_0_16px_rgba(245,196,81,0.65)]" />
          </motion.div>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="mb-8 flex flex-wrap gap-2.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-all duration-200 sm:text-sm ${
                active
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:border-accent-violet/50 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  active ? 'bg-white/20 text-white' : 'bg-white/10 text-ink-muted'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading art challenges..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadChallenges} />
      ) : visibleChallenges.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title={`No ${activeTab === CHALLENGE_STATUS.CLOSED ? 'completed' : activeTab} challenges`}
          description="Check the other tabs or check back soon for upcoming creative themes."
        />
      ) : (
        <StaggerGrid className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleChallenges.map((challenge) => (
            <StaggerItem key={challenge.id} className="h-full">
              <ChallengeCard challenge={challenge} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
}
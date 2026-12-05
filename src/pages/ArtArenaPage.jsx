import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crown,
  ExternalLink,
  Flame,
  Loader2,
  Palette,
  RefreshCw,
  SkipForward,
  Sparkles,
  Swords,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SUBMISSION_CATEGORIES } from '../constants/appConfig';
import {
  buildArenaChampions,
  getArenaPool,
  getArenaWinRate,
  pickNextMatchup,
  recordArenaBattleResult,
} from '../services/arenaService';
import { getDetailUrl, getThumbnailUrl } from '../utils/cloudinaryOptimize';
import usePageMeta from '../hooks/usePageMeta';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import { awardUserXp } from '../services/gamificationService';

const ARENA_CATEGORIES = ['All', ...SUBMISSION_CATEGORIES];

export default function ArtArenaPage() {
  usePageMeta({
    title: 'Art Arena — 1v1 Quick Battle',
    description:
      'Pick your favorite in head-to-head 1v1 artwork battles and crown the SketchStartup Arena Champions.',
  });

  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('battle'); // 'battle' | 'champions'
  const [category, setCategory] = useState('All');
  const [pool, setPool] = useState([]);
  const [matchup, setMatchup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Battle interaction state
  const [submittingPick, setSubmittingPick] = useState(false);
  const [revealResult, setRevealResult] = useState(null); // { winnerId, leftRate, rightRate }
  const [sessionBattles, setSessionBattles] = useState(0);

  const seenPairsRef = useRef(new Set());
  const nextTimerRef = useRef(null);

  const loadPool = useCallback(async (selectedCategory) => {
    setLoading(true);
    setError('');
    setRevealResult(null);
    seenPairsRef.current = new Set();

    try {
      const items = await getArenaPool({ category: selectedCategory, maxItems: 60 });
      setPool(items);

      if (items.length >= 2) {
        const firstMatch = pickNextMatchup(items, seenPairsRef.current);
        if (firstMatch) {
          seenPairsRef.current.add(firstMatch.pairKey);
          setMatchup(firstMatch);
        }
      } else {
        setMatchup(null);
      }
    } catch (err) {
      console.error('Arena load error:', err);
      setError('Could not load artworks for the Art Arena. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPool(category);
    return () => {
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
    };
  }, [category, loadPool]);

  const advanceMatchup = useCallback((currentPool) => {
    const next = pickNextMatchup(currentPool, seenPairsRef.current);
    if (next) {
      seenPairsRef.current.add(next.pairKey);
      setMatchup(next);
    } else {
      seenPairsRef.current = new Set();
      const fresh = pickNextMatchup(currentPool, seenPairsRef.current);
      if (fresh) {
        seenPairsRef.current.add(fresh.pairKey);
        setMatchup(fresh);
      }
    }
  }, []);

  const handleSkip = useCallback(() => {
    if (submittingPick || revealResult || pool.length < 2) return;
    advanceMatchup(pool);
  }, [submittingPick, revealResult, pool, advanceMatchup]);

  const handlePick = useCallback(
    async (side) => {
      if (!matchup || submittingPick || revealResult) return;

      if (!user) {
        toast.info('Log in to vote in 1v1 Art Arena battles.');
        navigate('/login', { state: { from: location } });
        return;
      }

      const winner = side === 'left' ? matchup.left : matchup.right;
      const loser = side === 'left' ? matchup.right : matchup.left;

      setSubmittingPick(true);
      try {
        const result = await recordArenaBattleResult({
          winnerId: winner.id,
          loserId: loser.id,
        });

        // Update local pool with fresh win/match counts
        const updatedPool = pool.map((item) => {
          if (item.id === result.winner.id) {
            return {
              ...item,
              arenaWins: result.winner.arenaWins,
              arenaMatches: result.winner.arenaMatches,
            };
          }
          if (item.id === result.loser.id) {
            return {
              ...item,
              arenaWins: result.loser.arenaWins,
              arenaMatches: result.loser.arenaMatches,
            };
          }
          return item;
        });

        setPool(updatedPool);
        setSessionBattles((prev) => prev + 1);
        awardUserXp(user.uid, 'ARENA_BATTLE').catch(() => {});

        const leftRate =
          side === 'left' ? result.winner.winRate : result.loser.winRate;
        const rightRate =
          side === 'right' ? result.winner.winRate : result.loser.winRate;

        setRevealResult({
          winnerId: winner.id,
          leftRate,
          rightRate,
        });

        nextTimerRef.current = setTimeout(() => {
          setRevealResult(null);
          advanceMatchup(updatedPool);
        }, 1150);
      } catch (err) {
        console.error('Arena pick error:', err);
        toast.error(err?.message || 'Could not record battle vote. Please try again.');
      } finally {
        setSubmittingPick(false);
      }
    },
    [matchup, submittingPick, revealResult, user, toast, navigate, location, pool, advanceMatchup]
  );

  // Desktop keyboard shortcuts: Left Arrow / Right Arrow / S to skip
  useEffect(() => {
    if (activeTab !== 'battle') return undefined;

    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePick('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePick('right');
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSkip();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handlePick, handleSkip]);

  const champions = useMemo(() => buildArenaChampions(pool, 12), [pool]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Cosmic Header Banner */}
      <div className="glass-panel relative mb-8 overflow-hidden border-accent-violet/35 p-6 sm:p-9">
        <CosmicCanvas3D variant="ambient" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-gold/20 blur-[95px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/4 h-56 w-56 rounded-full bg-accent-violet/25 blur-[95px]"
        />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/45 bg-accent-gold/15 px-3 py-1 text-xs font-bold text-accent-gold">
              <Swords className="h-3.5 w-3.5" />
              Head-to-Head Discovery
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              Art <span className="text-gradient-brand">Arena</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-secondary">
              Two artworks enter, one wins. Tap your favorite to boost underrated artists and shape
              the live Arena Champions leaderboard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            {sessionBattles > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300">
                <Flame className="h-3.5 w-3.5" />
                {sessionBattles} {sessionBattles === 1 ? 'Battle' : 'Battles'} Judged
              </span>
            )}

            <div className="inline-flex rounded-full border border-white/10 bg-[#110F1D]/85 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setActiveTab('battle')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeTab === 'battle'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                    : 'text-ink-secondary hover:text-white'
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                1v1 Battle
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('champions')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeTab === 'champions'
                    ? 'bg-gradient-to-r from-[#F5C451] to-[#F59E0B] text-[#090812] shadow-goldGlow'
                    : 'text-ink-secondary hover:text-white'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                Champions ({champions.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {ARENA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-accent-violet text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:border-accent-violet/50 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {activeTab === 'battle' && matchup && (
          <button
            type="button"
            disabled={submittingPick || Boolean(revealResult)}
            onClick={handleSkip}
            className="btn-secondary py-1.5 text-xs"
          >
            <SkipForward className="h-3.5 w-3.5 text-accent-gold" />
            Skip Pair
          </button>
        )}
      </div>

      {/* Main Content */}
      {loading ? (
        <LoadingSpinner label="Preparing 1v1 Arena matchups..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => loadPool(category)} />
      ) : activeTab === 'battle' ? (
        !matchup ? (
          <EmptyState
            icon={Palette}
            title="Need at least 2 artworks in this category"
            description="Switch to All categories or submit your artwork to unlock 1v1 battles here."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                {category !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setCategory('All')}
                    className="btn-secondary"
                  >
                    Switch to All Categories
                  </button>
                )}
                <Link to="/submit" className="btn-primary">
                  Submit Artwork
                </Link>
              </div>
            }
          />
        ) : (
          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={matchup.pairKey}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="relative grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-10"
              >
                {/* Center Glowing VS Badge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 md:flex"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-accent-gold/70 bg-[#0B0915] font-display text-lg font-black text-accent-gold shadow-goldGlow">
                    VS
                  </div>
                </div>

                {[
                  { side: 'left', art: matchup.left, rate: revealResult?.leftRate },
                  { side: 'right', art: matchup.right, rate: revealResult?.rightRate },
                ].map(({ side, art, rate }) => {
                  const isWinner = revealResult?.winnerId === art.id;
                  const isLoser = Boolean(revealResult) && !isWinner;

                  return (
                    <motion.article
                      key={art.id}
                      whileHover={!revealResult ? { y: -4 } : undefined}
                      className={`glass-panel group relative flex flex-col overflow-hidden border transition-all duration-300 ${
                        isWinner
                          ? 'border-accent-gold ring-2 ring-accent-gold/50 shadow-goldGlow'
                          : isLoser
                          ? 'border-white/10 opacity-65'
                          : 'border-white/15 hover:border-accent-violet/70 hover:shadow-glow'
                      }`}
                    >
                      {/* Clickable Artwork Image Stage */}
                      <button
                        type="button"
                        disabled={submittingPick || Boolean(revealResult)}
                        onClick={() => handlePick(side)}
                        className="relative block aspect-[4/3] w-full overflow-hidden bg-canvas text-left focus:outline-none"
                      >
                        <img
                          src={getDetailUrl(art.imageUrl, 900)}
                          alt={art.title}
                          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                        />

                        {/* Category Pill */}
                        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-[#0A0814]/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                          {art.category}
                        </span>

                        {/* Win-Rate Reveal Overlay */}
                        <AnimatePresence>
                          {revealResult && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="absolute inset-0 flex flex-col items-center justify-center bg-[#090713]/75 backdrop-blur-sm"
                            >
                              {isWinner && (
                                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-accent-gold px-3.5 py-1 text-xs font-extrabold text-[#090812] shadow-goldGlow">
                                  <Crown className="h-3.5 w-3.5" />
                                  YOUR PICK
                                </span>
                              )}
                              <p
                                className={`font-display text-4xl font-black ${
                                  isWinner ? 'text-accent-gold' : 'text-white/80'
                                }`}
                              >
                                {rate}%
                              </p>
                              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                                Arena Win Rate
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </button>

                      {/* Card Footer */}
                      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="truncate font-display text-lg font-extrabold text-white">
                              {art.title}
                            </h2>
                            <Link
                              to={`/artist/${art.artistId}`}
                              className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-accent-gold"
                            >
                              <User className="h-3.5 w-3.5 text-accent-violet" />
                              {art.artistName || 'Artist'}
                            </Link>
                          </div>

                          <Link
                            to={`/artwork/${art.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl border border-white/10 bg-white/5 p-2 text-ink-muted transition hover:border-accent-violet/50 hover:text-white"
                            title="Inspect full artwork"
                            aria-label="Inspect full artwork"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        </div>

                        <button
                          type="button"
                          disabled={submittingPick || Boolean(revealResult)}
                          onClick={() => handlePick(side)}
                          className={`w-full py-2.5 text-xs font-bold ${
                            isWinner ? 'btn-gold' : 'btn-primary'
                          }`}
                        >
                          {submittingPick ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Recording...
                            </>
                          ) : isWinner ? (
                            <>
                              <Crown className="h-4 w-4" />
                              Winner Picked!
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4" />
                              Pick {side === 'left' ? 'Left' : 'Right'} Winner
                            </>
                          )}
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {/* Keyboard Shortcuts Hint */}
            <p className="mt-6 hidden text-center text-xs text-ink-muted md:block">
              Pro tip: Use <strong className="text-white">&larr;</strong> or{' '}
              <strong className="text-white">&rarr;</strong> arrow keys to pick fast, or press{' '}
              <strong className="text-white">S</strong> to skip.
            </p>
          </div>
        )
      ) : (
        /* ARENA CHAMPIONS LEADERBOARD TAB */
        <div>
          {champions.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No Arena Champions yet"
              description="Judge a few 1v1 battles in the Arena to crown the first Champions!"
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('battle')}
                  className="btn-primary"
                >
                  <Swords className="h-4 w-4" />
                  Start 1v1 Battles
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {champions.map((art, index) => {
                const rank = index + 1;
                const winRate = getArenaWinRate(art);
                const wins = Number(art.arenaWins || 0);
                const matches = Number(art.arenaMatches || 0);

                return (
                  <Link
                    key={art.id}
                    to={`/artwork/${art.id}`}
                    className="card-surface group overflow-hidden border-white/10 transition hover:border-accent-gold/60 hover:shadow-glow"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated">
                      <img
                        src={getThumbnailUrl(art.imageUrl, 700)}
                        alt={art.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      <span
                        className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold shadow-lg ${
                          rank === 1
                            ? 'bg-accent-gold text-[#090812]'
                            : rank === 2
                            ? 'bg-zinc-200 text-zinc-900'
                            : rank === 3
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#0A0814]/85 text-white backdrop-blur-md'
                        }`}
                      >
                        {rank <= 3 && <Crown className="h-3.5 w-3.5" />}#{rank}
                      </span>

                      <span className="absolute bottom-3 right-3 rounded-full bg-[#0A0814]/85 px-3 py-1 text-xs font-bold text-emerald-300 backdrop-blur-md">
                        {winRate}% Win Rate
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="truncate font-display text-base font-bold text-white group-hover:text-accent-gold">
                        {art.title}
                      </h3>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-ink-secondary">
                        <span className="truncate">by {art.artistName || 'Artist'}</span>
                        <span className="shrink-0 font-semibold text-accent-violet">
                          {wins}W / {matches}M
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => loadPool(category)}
              className="btn-secondary text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Leaderboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
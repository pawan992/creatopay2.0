import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  Calendar,
  CheckCircle2,
  Grid,
  Info,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import { getChallengeById, isChallengeAcceptingEntries } from '../services/challengeService';
import { getArtworksByChallenge } from '../services/artworkService';
import usePageMeta from '../hooks/usePageMeta';
import ArtworkGrid from '../components/artwork/ArtworkGrid';
import ChallengeLeaderboard from '../components/challenge/ChallengeLeaderboard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';

function formatDate(timestamp) {
  if (!timestamp) return 'TBA';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ChallengeDetailsPage() {
  const { challengeId } = useParams();
  const [challenge, setChallenge] = useState(null);
  const [entries, setEntries] = useState([]);
  const [viewMode, setViewMode] = useState('leaderboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [entriesError, setEntriesError] = useState('');

  usePageMeta({
    title: challenge?.title ? `${challenge.title} — Art Challenge` : 'Art Challenge',
    description:
      challenge?.description ||
      'View live leaderboard, rules, and entries for this SketchStartup art challenge.',
    image: challenge?.coverImage || undefined,
  });

  useEffect(() => {
    let active = true;

    async function loadChallengePage() {
      setLoading(true);
      setError('');
      setEntriesError('');

      try {
        const challengeData = await getChallengeById(challengeId);
        if (!active) return;

        if (!challengeData) {
          setChallenge(null);
          setError('Challenge not found.');
          setLoading(false);
          return;
        }

        setChallenge(challengeData);
      } catch (err) {
        console.error('Error loading challenge document:', err);
        if (active) {
          setError('Unable to load challenge details.');
          setLoading(false);
        }
        return;
      }

      try {
        const entryData = await getArtworksByChallenge(challengeId, 100);
        if (active) {
          setEntries(entryData);
        }
      } catch (err) {
        console.error('Error loading challenge entries (check Firestore index link):', err);
        if (active) {
          setEntries([]);
          setEntriesError(
            'Entries load nahi ho paayi. Browser Console me Firestore composite index check karein.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadChallengePage();

    return () => {
      active = false;
    };
  }, [challengeId]);

  if (loading) return <LoadingSpinner fullScreen label="Loading challenge..." />;

  if (error || !challenge) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorMessage title="Challenge Unavailable" message={error} />
        <div className="mt-6 text-center">
          <Link to="/challenges" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            All Challenges
          </Link>
        </div>
      </div>
    );
  }

  const acceptingEntries = isChallengeAcceptingEntries(challenge);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/challenges"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Challenges
      </Link>

      {/* Challenge Banner */}
      <div className="glass-panel overflow-hidden border-white/10">
        <div className="relative h-56 w-full bg-surface-elevated sm:h-72">
          {challenge.coverImage ? (
            <img
              src={challenge.coverImage}
              alt={challenge.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-r from-accent-violet/20 via-surface-elevated to-accent-gold/10">
              <Trophy className="h-14 w-14 text-accent-gold" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/45 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full border border-accent-gold/45 bg-canvas/80 px-3 py-1 text-xs font-semibold capitalize text-accent-gold backdrop-blur-md">
                {challenge.status}
              </span>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-4xl">
                {challenge.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {entries.length > 0 && (
                <Link
                  to={`/gallery-3d?challenge=${challenge.id}`}
                  className="btn-secondary border-accent-violet/50 bg-[#0B0917]/80 text-purple-100 backdrop-blur-md hover:border-accent-violet"
                >
                  <Box className="h-4 w-4 text-accent-gold" />
                  3D Hall
                </Link>
              )}

              {acceptingEntries ? (
                <Link to={`/submit?challenge=${challenge.id}`} className="btn-gold">
                  <Upload className="h-4 w-4" />
                  Submit Entry
                </Link>
              ) : (
                <button type="button" disabled className="btn-secondary">
                  {challenge.status === 'upcoming' ? 'Submissions Open Soon' : 'Submissions Closed'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Details & Rules */}
        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div>
              <h2 className="font-display text-lg font-bold text-white">About This Challenge</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                {challenge.description}
              </p>
            </div>

            {challenge.rules && (
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Rules &amp; Guidelines
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {challenge.rules}
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-canvas/60 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <CheckCircle2 className="h-4 w-4 text-accent-violet" />
                How to Participate
              </h3>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-ink-secondary">
                <li>Create an original artwork matching the challenge theme and rules.</li>
                <li>Click Submit Entry before the deadline and select this challenge.</li>
                <li>Once approved by moderators, your artwork enters the live leaderboard below.</li>
              </ol>
            </div>
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="space-y-3 rounded-2xl border border-white/10 bg-surface-elevated/80 p-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-ink-secondary">
                  <Calendar className="h-4 w-4 text-accent-violet" />
                  Start Date
                </span>
                <span className="font-semibold text-white">
                  {formatDate(challenge.startDate)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-ink-secondary">
                  <Calendar className="h-4 w-4 text-accent-gold" />
                  Deadline
                </span>
                <span className="font-semibold text-white">
                  {formatDate(challenge.endDate)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-ink-secondary">
                  <Users className="h-4 w-4 text-accent-violet" />
                  Approved Entries
                </span>
                <span className="font-semibold text-white">{entries.length}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-accent-violet/25 bg-accent-violet/10 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Info className="h-4 w-4 text-accent-violet" />
                Voting Information
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                Rankings update live based on verified community votes. Click any entry to view it
                full-size or walk through the 3D Exhibition Hall to vote.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Leaderboard / All Entries Toggle */}
      <section className="mt-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setViewMode('leaderboard')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:text-sm ${
                viewMode === 'leaderboard'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
              }`}
            >
              <Trophy className="h-4 w-4 text-accent-gold" />
              Leaderboard &amp; Winners
            </button>

            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:text-sm ${
                viewMode === 'gallery'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
              }`}
            >
              <Grid className="h-4 w-4" />
              All Entries ({entries.length})
            </button>
          </div>

          {entries.length > 0 && (
            <Link
              to={`/gallery-3d?challenge=${challenge.id}`}
              className="btn-secondary border-accent-gold/40 py-2 text-xs text-accent-gold hover:border-accent-gold hover:text-accent-gold"
            >
              <Box className="h-3.5 w-3.5" />
              Walk Entries in 3D
            </Link>
          )}
        </div>

        {entriesError ? (
          <ErrorMessage title="Entries Load Nahi Hui" message={entriesError} />
        ) : entries.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No approved entries yet"
            description={
              acceptingEntries
                ? 'Be the first artist to submit an entry and take the #1 spot on the leaderboard.'
                : 'No entries were approved for this challenge.'
            }
            action={
              acceptingEntries ? (
                <Link to={`/submit?challenge=${challenge.id}`} className="btn-gold">
                  Submit First Entry
                </Link>
              ) : null
            }
          />
        ) : viewMode === 'leaderboard' ? (
          <ChallengeLeaderboard challenge={challenge} entries={entries} />
        ) : (
          <ArtworkGrid artworks={entries} actionLabel="View & Vote" />
        )}
      </section>
    </div>
  );
}
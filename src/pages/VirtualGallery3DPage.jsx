import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Frame,
  HelpCircle,
  Pause,
  Play,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import {
  getArtworksByArtist,
  getArtworksByChallenge,
  getFeaturedArtworks,
} from '../services/artworkService';
import { getUserProfileById } from '../services/userService';
import { getChallengeById } from '../services/challengeService';
import usePageMeta from '../hooks/usePageMeta';
import VirtualMuseumCanvas from '../components/gallery3d/VirtualMuseumCanvas';
import VoteButton from '../components/artwork/VoteButton';
import WallFramePreviewModal from '../components/artwork/WallFramePreviewModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';

export default function VirtualGallery3DPage() {
  const [searchParams] = useSearchParams();
  const artistIdParam = searchParams.get('artist') || '';
  const challengeIdParam = searchParams.get('challenge') || '';

  const [exhibitionTitle, setExhibitionTitle] = useState('Community 3D Museum');
  const [exhibitionSubtitle, setExhibitionSubtitle] = useState(
    'Top-voted original artworks in an interactive Three.js exhibition.'
  );
  const [backLink, setBackLink] = useState({ to: '/explore', label: 'Back to Gallery' });

  const [artworks, setArtworks] = useState([]);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [autoTour, setAutoTour] = useState(false);
  const [showControlsHint, setShowControlsHint] = useState(true);
  const [wallPreviewOpen, setWallPreviewOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageMeta({
    title: `${exhibitionTitle} — 3D Virtual Art Museum`,
    description: exhibitionSubtitle,
  });

  const loadExhibition = useCallback(async () => {
    setLoading(true);
    setError('');
    setFocusedIndex(0);
    setAutoTour(false);

    try {
      if (artistIdParam) {
        const [profile, items] = await Promise.all([
          getUserProfileById(artistIdParam),
          getArtworksByArtist(artistIdParam, false),
        ]);

        const artistName = profile?.displayName || 'Artist';
        const profilePath = profile?.username
          ? `/@${profile.username}`
          : `/artist/${artistIdParam}`;

        setExhibitionTitle(`${artistName}'s 3D Solo Exhibition`);
        setExhibitionSubtitle(
          profile?.specialty || `Walk through ${artistName}'s curated portfolio in 3D.`
        );
        setBackLink({ to: profilePath, label: 'Back to Portfolio' });
        setArtworks(items.slice(0, 18));
      } else if (challengeIdParam) {
        const [challenge, items] = await Promise.all([
          getChallengeById(challengeIdParam),
          getArtworksByChallenge(challengeIdParam, 18),
        ]);

        setExhibitionTitle(
          challenge?.title ? `${challenge.title} — 3D Hall` : 'Challenge 3D Exhibition'
        );
        setExhibitionSubtitle('Inspect challenge entries up close and cast your verified votes.');
        setBackLink({
          to: `/challenges/${challengeIdParam}`,
          label: 'Back to Challenge',
        });
        setArtworks(items);
      } else {
        const items = await getFeaturedArtworks(16);
        setExhibitionTitle('SketchStartup 3D Museum');
        setExhibitionSubtitle(
          'Walk through top community artworks in an interactive obsidian exhibition hall.'
        );
        setBackLink({ to: '/explore', label: 'Explore Gallery' });
        setArtworks(items);
      }
    } catch (err) {
      console.error('3D Museum load error:', err);
      setError('Could not load artworks for the 3D museum. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [artistIdParam, challengeIdParam]);

  useEffect(() => {
    loadExhibition();
  }, [loadExhibition]);

  const activeArtwork = artworks[focusedIndex] || null;

  const handlePrev = () => {
    if (artworks.length === 0) return;
    setAutoTour(false);
    setFocusedIndex((prev) => (prev - 1 + artworks.length) % artworks.length);
  };

  const handleNext = () => {
    if (artworks.length === 0) return;
    setAutoTour(false);
    setFocusedIndex((prev) => (prev + 1) % artworks.length);
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Building 3D Virtual Art Museum..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorMessage title="3D Exhibition Unavailable" message={error} onRetry={loadExhibition} />
        <div className="mt-6 text-center">
          <Link to={backLink.to} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            {backLink.label}
          </Link>
        </div>
      </div>
    );
  }

  if (artworks.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Box}
          title="No artworks ready for this 3D hall yet"
          description="Approved artworks will automatically appear framed inside this interactive 3D museum."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to={backLink.to} className="btn-secondary">
                <ArrowLeft className="h-4 w-4" />
                {backLink.label}
              </Link>
              <Link to="/submit" className="btn-primary">
                Submit Artwork
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-4rem)] min-h-[580px] w-full overflow-hidden bg-[#07060D]">
      {/* Full-Viewport Three.js Museum Scene */}
      <VirtualMuseumCanvas
        artworks={artworks}
        focusedIndex={focusedIndex}
        autoTour={autoTour}
        onSelectArtwork={(idx) => setFocusedIndex(idx)}
      />

      {/* TOP FLOATING GLASS HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 sm:p-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-3">
          {/* Left: Back + Exhibition Title */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0C0A17]/80 px-3.5 py-2.5 backdrop-blur-xl shadow-glass">
            <Link
              to={backLink.to}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-ink-primary transition hover:border-accent-violet/60 hover:text-white"
              title={backLink.label}
              aria-label={backLink.label}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-accent-gold">
                <Sparkles className="h-3 w-3" />
                Interactive 3D Exhibition
              </p>
              <h1 className="truncate font-display text-sm font-extrabold text-white sm:text-base">
                {exhibitionTitle}
              </h1>
            </div>
          </div>

          {/* Right: Counter + Auto-Tour + Controls Help */}
          <div className="pointer-events-auto flex items-center gap-2">
            <span className="hidden rounded-full border border-white/15 bg-[#0C0A17]/80 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xl sm:inline-flex">
              {focusedIndex + 1} / {artworks.length}
            </span>

            <button
              type="button"
              onClick={() => setAutoTour((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold backdrop-blur-xl transition ${
                autoTour
                  ? 'bg-gradient-to-r from-[#F5C451] to-[#F59E0B] text-[#090812] shadow-goldGlow'
                  : 'border border-white/15 bg-[#0C0A17]/80 text-white hover:border-accent-violet/70'
              }`}
            >
              {autoTour ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoTour ? 'Pause Tour' : 'Auto Tour'}
            </button>

            <button
              type="button"
              onClick={() => setShowControlsHint((prev) => !prev)}
              className={`rounded-full border p-2 backdrop-blur-xl transition ${
                showControlsHint
                  ? 'border-accent-violet/60 bg-accent-violet/20 text-purple-100'
                  : 'border-white/15 bg-[#0C0A17]/80 text-ink-secondary hover:text-white'
              }`}
              aria-label="Toggle 3D controls guide"
              title="Controls Guide"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Dismissible Controls Hint Strip */}
        {showControlsHint && (
          <div className="mx-auto mt-2.5 flex max-w-7xl justify-end">
            <div className="pointer-events-auto rounded-full border border-white/10 bg-[#0C0A17]/75 px-4 py-1.5 text-[11px] text-ink-secondary backdrop-blur-md">
              <strong className="text-white">Drag</strong> to look around &bull;{' '}
              <strong className="text-white">WASD / Scroll</strong> to walk &bull;{' '}
              <strong className="text-accent-gold">Click any painting</strong> to focus
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM FLOATING ARTWORK INSPECTOR & NAVIGATION HUD */}
      {activeArtwork && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-5">
          <div className="pointer-events-auto mx-auto flex max-w-4xl flex-col gap-3 rounded-3xl border border-white/15 bg-[#0E0C1A]/85 p-4 backdrop-blur-2xl shadow-2xl sm:flex-row sm:items-center sm:justify-between sm:p-5">
            {/* Prev / Next + Active Artwork Info */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-accent-violet hover:bg-accent-violet/20"
                  aria-label="Previous artwork"
                  title="Previous artwork"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-accent-violet hover:bg-accent-violet/20"
                  aria-label="Next artwork"
                  title="Next artwork"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-accent-violet/20 px-2.5 py-0.5 text-[10px] font-bold text-purple-200">
                    {activeArtwork.category}
                  </span>
                  {activeArtwork.challengeTitle && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-gold/15 px-2.5 py-0.5 text-[10px] font-bold text-accent-gold">
                      <Trophy className="h-2.5 w-2.5" />
                      {activeArtwork.challengeTitle}
                    </span>
                  )}
                </div>

                <h2 className="mt-1 truncate font-display text-base font-extrabold text-white sm:text-lg">
                  {activeArtwork.title}
                </h2>

                <Link
                  to={`/artist/${activeArtwork.artistId}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition hover:text-accent-gold"
                >
                  <User className="h-3 w-3 text-accent-violet" />
                  by {activeArtwork.artistName || 'Artist'}
                </Link>
              </div>
            </div>

            {/* Live Actions: Vote + View on Wall + Open Full Details */}
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <VoteButton
                key={activeArtwork.id}
                artworkId={activeArtwork.id}
                initialVoteCount={activeArtwork.voteCount ?? 0}
              />

              <button
                type="button"
                onClick={() => {
                  setAutoTour(false);
                  setWallPreviewOpen(true);
                }}
                className="btn-secondary px-3.5 py-2 text-xs"
                title="Preview framed on wall"
              >
                <Frame className="h-3.5 w-3.5 text-accent-gold" />
                Wall Preview
              </button>

              <Link
                to={`/artwork/${activeArtwork.id}`}
                className="btn-primary px-4 py-2 text-xs"
              >
                Details
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Wall Preview Modal directly inside 3D Museum */}
      <WallFramePreviewModal
        isOpen={wallPreviewOpen}
        artwork={activeArtwork}
        onClose={() => setWallPreviewOpen(false)}
      />
    </div>
  );
}
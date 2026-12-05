import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Coffee,
  Eye,
  Flag,
  Frame,
  Grid,
  Hash,
  Layers,
  Maximize2,
  PenTool,
  Share2,
  SlidersHorizontal,
  Tag,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  getArtworkById,
  getMoreArtworksByArtist,
  getSimilarArtworks,
} from '../services/artworkService';
import { recordArtworkView } from '../services/analyticsService';
import { getUserProfileById } from '../services/userService';
import { submitArtworkReport } from '../services/reportService';
import { getAvatarUrl, getDetailUrl, getThumbnailUrl } from '../utils/cloudinaryOptimize';
import { ARTWORK_STATUS } from '../constants/appConfig';
import usePageMeta from '../hooks/usePageMeta';
import VisualCritiqueCanvas from '../components/artwork/VisualCritiqueCanvas';
import VoteButton from '../components/artwork/VoteButton';
import SaveButton from '../components/artwork/SaveButton';
import ShareCardModal from '../components/artwork/ShareCardModal';
import ArtworkLightbox from '../components/artwork/ArtworkLightbox';
import WallFramePreviewModal from '../components/artwork/WallFramePreviewModal';
import ProcessVideoCard from '../components/artwork/ProcessVideoCard';
import ColorPaletteBar from '../components/artwork/ColorPaletteBar';
import WipComparisonSlider from '../components/artwork/WipComparisonSlider';
import ArtworkComments from '../components/artwork/ArtworkComments';
import ArtworkGrid from '../components/artwork/ArtworkGrid';
import SupportArtistModal from '../components/artist/SupportArtistModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function ArtworkDetailsPage() {
  const { artworkId } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [artwork, setArtwork] = useState(null);
  const [artistProfile, setArtistProfile] = useState(null);
  const [moreFromArtist, setMoreFromArtist] = useState([]);
  const [similarArtworks, setSimilarArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive viewer modals
  const [wipViewMode, setWipViewMode] = useState('slider');
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [wallPreviewOpen, setWallPreviewOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  usePageMeta({
    title: artwork?.title
      ? `${artwork.title} by ${artwork.artistName || 'Artist'}`
      : 'Artwork Details',
    description:
      artwork?.description ||
      'Inspect original artwork, color palette, and WIP process on SketchStartup.',
    image: artwork?.imageUrl || undefined,
    type: 'article',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setArtistProfile(null);
    setMoreFromArtist([]);
    setSimilarArtworks([]);
    setLightboxMedia(null);
    setWallPreviewOpen(false);
    setSupportModalOpen(false);
    setWipViewMode('slider');

    getArtworkById(artworkId)
      .then(async (data) => {
        if (!active) return;
        if (!data) {
          setError('Artwork not found.');
          return;
        }
        setArtwork(data);

        const secondaryTasks = [];

        if (data.artistId) {
          secondaryTasks.push(
            getUserProfileById(data.artistId)
              .then((artistDoc) => {
                if (active && artistDoc) {
                  setArtistProfile(artistDoc);
                }
              })
              .catch(() => {})
          );
        }

        if (data.status === ARTWORK_STATUS.APPROVED) {
          secondaryTasks.push(
            getMoreArtworksByArtist(data.artistId, data.id, 3)
              .then((list) => {
                if (active) setMoreFromArtist(list);
              })
              .catch(() => {}),
            getSimilarArtworks(data, 3)
              .then((list) => {
                if (active) setSimilarArtworks(list);
              })
              .catch(() => {})
          );
        }

        await Promise.all(secondaryTasks);
      })
      .catch(() => {
        if (active) setError('Unable to load this artwork. It may be private or removed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [artworkId]);

  useEffect(() => {
    if (artwork?.id && artwork.status === ARTWORK_STATUS.APPROVED) {
      recordArtworkView(artwork.id);
    }
  }, [artwork?.id, artwork?.status]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info('Log in to report inappropriate content.');
      navigate('/login');
      return;
    }

    setReporting(true);
    try {
      await submitArtworkReport({
        reporterId: user.uid,
        artworkId: artwork.id,
        artworkTitle: artwork.title,
        reason: reportReason,
      });
      toast.success('Report submitted for administrator review.');
      setReportReason('');
      setShowReportForm(false);
    } catch (err) {
      toast.error(err?.message || 'Could not submit report.');
    } finally {
      setReporting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading artwork..." />;

  if (error || !artwork) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorMessage
          title="Artwork Unavailable"
          message={error || 'This artwork could not be found.'}
        />
        <div className="mt-6 text-center">
          <Link to="/explore" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Gallery
          </Link>
        </div>
      </div>
    );
  }

  const isPublic = artwork.status === ARTWORK_STATUS.APPROVED;
  const isOwner = user?.uid === artwork.artistId;
  const artistUsername = artistProfile?.username || '';
  const artistVerified = Boolean(artistProfile?.verified);
  const artistHasTipJar = Boolean(artistProfile?.upiId || artistProfile?.supportUrl);
  const artistPortfolioPath = artistUsername
    ? `/@${artistUsername}`
    : `/artist/${artwork.artistId}`;
  const wipImages = Array.isArray(artwork.wipImages) ? artwork.wipImages : [];
  const tags = Array.isArray(artwork.tags) ? artwork.tags : [];
  const detailImageSrc = getDetailUrl(artwork.imageUrl, 1400);
  const artistAvatarSrc = getAvatarUrl(
    artistProfile?.photoURL || artwork.artistPhotoURL,
    160
  );
  const viewCount = artwork.viewCount ?? 0;

  if (!isPublic && !isOwner && !isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorMessage
          title="Pending Moderation"
          message="This artwork is not publicly visible."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/explore"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Art
      </Link>

      {!isPublic && (
        <div className="mb-6 rounded-xl border border-accent-gold/40 bg-accent-gold/10 px-4 py-3 text-sm text-accent-gold">
          Moderation status: <strong className="capitalize">{artwork.status}</strong> — Only you and
          administrators can see this until approved.
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Main Artwork Viewer + Visual Critique Pins + Process Reel + WIP Comparison */}
        <div className="space-y-6 lg:col-span-7">
          {isPublic ? (
            <div className="space-y-3">
              <VisualCritiqueCanvas
                artwork={artwork}
                imageSrc={detailImageSrc}
                alt={artwork.title}
              />

              {/* Quick Viewer Controls (kept below canvas so they never block critique pins) */}
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setWallPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/45 bg-[#0A0814]/85 px-3.5 py-2 text-xs font-semibold text-accent-gold backdrop-blur-md transition hover:border-accent-gold hover:bg-accent-gold/20"
                  aria-label="Preview framed on wall"
                >
                  <Frame className="h-3.5 w-3.5" />
                  View on Wall
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLightboxMedia({
                      imageUrl: artwork.imageUrl,
                      title: artwork.title,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0814]/85 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-accent-violet hover:text-accent-violet"
                  aria-label="Inspect full-screen HD zoom"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Zoom HD
                </button>
              </div>
            </div>
          ) : (
            <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-surface shadow-glass">
              <img
                src={detailImageSrc}
                alt={artwork.title}
                decoding="async"
                onClick={() =>
                  setLightboxMedia({
                    imageUrl: artwork.imageUrl,
                    title: artwork.title,
                  })
                }
                className="max-h-[75vh] w-full cursor-zoom-in bg-canvas object-contain"
              />

              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWallPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/45 bg-[#0A0814]/85 px-3.5 py-2 text-xs font-semibold text-accent-gold backdrop-blur-md transition hover:border-accent-gold hover:bg-accent-gold/20"
                  aria-label="Preview framed on wall"
                >
                  <Frame className="h-3.5 w-3.5" />
                  View on Wall
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLightboxMedia({
                      imageUrl: artwork.imageUrl,
                      title: artwork.title,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0814]/85 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-accent-violet hover:text-accent-violet"
                  aria-label="Inspect full-screen HD zoom"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Zoom HD
                </button>
              </div>
            </div>
          )}

          {/* Lazy Process Reel / Timelapse Player */}
          {artwork.processVideoUrl && (
            <ProcessVideoCard
              videoUrl={artwork.processVideoUrl}
              artworkTitle={artwork.title}
            />
          )}

          {/* Work-in-Progress (WIP) Interactive Split Slider & Stage Grid */}
          {wipImages.length > 0 && (
            <div className="glass-panel border-white/10 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Layers className="h-4 w-4 text-accent-gold" />
                  Process &amp; WIP Reveal ({wipImages.length})
                </h2>

                <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-canvas p-1">
                  <button
                    type="button"
                    onClick={() => setWipViewMode('slider')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      wipViewMode === 'slider'
                        ? 'bg-accent-violet text-white'
                        : 'text-ink-secondary hover:text-white'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Split Compare
                  </button>
                  <button
                    type="button"
                    onClick={() => setWipViewMode('grid')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      wipViewMode === 'grid'
                        ? 'bg-accent-violet text-white'
                        : 'text-ink-secondary hover:text-white'
                    }`}
                  >
                    <Grid className="h-3.5 w-3.5" />
                    Stages
                  </button>
                </div>
              </div>

              {wipViewMode === 'slider' ? (
                <WipComparisonSlider
                  wipImages={wipImages}
                  finalImageUrl={artwork.imageUrl}
                  title={artwork.title}
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {wipImages.map((wipUrl, idx) => (
                    <button
                      key={wipUrl}
                      type="button"
                      onClick={() =>
                        setLightboxMedia({
                          imageUrl: wipUrl,
                          title: `${artwork.title} — Process Stage ${idx + 1}`,
                        })
                      }
                      className="group relative overflow-hidden rounded-xl border border-white/10 bg-canvas text-left transition hover:border-accent-gold/60"
                    >
                      <img
                        src={getThumbnailUrl(wipUrl, 600)}
                        alt={`${artwork.title} process stage ${idx + 1}`}
                        loading="lazy"
                        className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-canvas/85 px-2.5 py-1 text-[11px] font-semibold text-accent-gold backdrop-blur-sm">
                        Stage {idx + 1}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Metadata, Auto Color Palette & Artist Card */}
        <div className="space-y-6 lg:col-span-5">
          <div className="glass-panel border-white/10 p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white">
                <Tag className="h-3.5 w-3.5 text-accent-violet" />
                {artwork.category}
              </span>

              {artwork.challengeId && (
                <Link
                  to={`/challenges/${artwork.challengeId}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/40 bg-accent-gold/10 px-3 py-1 text-xs font-semibold text-accent-gold hover:bg-accent-gold/20"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  {artwork.challengeTitle || 'Challenge Entry'}
                </Link>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {artwork.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
              {artwork.createdAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Submitted {formatDate(artwork.createdAt)}
                </span>
              )}
              {isPublic && (
                <span className="inline-flex items-center gap-1.5 text-sky-300/90">
                  <Eye className="h-3.5 w-3.5" />
                  {viewCount} {viewCount === 1 ? 'view' : 'views'}
                </span>
              )}
            </div>

            {artwork.toolsUsed && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-canvas/60 px-3.5 py-2.5 text-xs">
                <PenTool className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-violet" />
                <div>
                  <span className="font-semibold text-white">Tools / Medium: </span>
                  <span className="text-ink-secondary">{artwork.toolsUsed}</span>
                </div>
              </div>
            )}

            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
              {artwork.description}
            </p>

            {/* Clickable Tags */}
            {tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/explore?tag=${encodeURIComponent(tag)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-accent-violet/35 bg-accent-violet/10 px-3 py-1 text-xs font-semibold text-purple-200 transition hover:border-accent-gold/50 hover:bg-accent-gold/10 hover:text-accent-gold"
                  >
                    <Hash className="h-3 w-3" />
                    {tag}
                  </Link>
                ))}
              </div>
            )}

            {/* Vote + Save + Wall Preview + Story Card + Report Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <VoteButton
                  artworkId={artwork.id}
                  initialVoteCount={artwork.voteCount ?? 0}
                  disabled={!isPublic}
                />
                <SaveButton artwork={artwork} disabled={!isPublic} />
                <button
                  type="button"
                  onClick={() => setWallPreviewOpen(true)}
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  <Frame className="h-3.5 w-3.5 text-accent-gold" />
                  Wall Preview
                </button>
                {isPublic && (
                  <button
                    type="button"
                    onClick={() => setShareCardOpen(true)}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    <Share2 className="h-3.5 w-3.5 text-accent-violet" />
                    Story Card
                  </button>
                )}
              </div>

              {user && !isOwner && (
                <button
                  type="button"
                  onClick={() => setShowReportForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition hover:text-rose-400"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
            </div>

            {!user && isPublic && (
              <p className="mt-3 text-xs text-ink-muted">
                <Link to="/login" className="text-accent-violet hover:underline">
                  Log in
                </Link>{' '}
                to vote, save to your collection, or leave feedback.
              </p>
            )}

            {showReportForm && (
              <form
                onSubmit={handleReportSubmit}
                className="mt-5 space-y-3 border-t border-white/10 pt-4"
              >
                <label
                  htmlFor="report-reason"
                  className="block text-xs font-semibold text-white"
                >
                  Reason for reporting artwork
                </label>
                <textarea
                  id="report-reason"
                  rows={3}
                  required
                  maxLength={400}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe the issue (e.g., stolen art, inappropriate content)..."
                  className="input-field text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReportForm(false)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reporting}
                    className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    {reporting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Dribbble-style Auto Color Palette Swatches */}
          <ColorPaletteBar imageUrl={artwork.imageUrl} />

          {/* Artist Info Card + Direct UPI Support Button */}
          <div className="glass-panel flex flex-wrap items-center justify-between gap-4 border-white/10 p-5">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 overflow-hidden rounded-full border border-accent-violet/50 bg-surface-elevated">
                {artistAvatarSrc ? (
                  <img
                    src={artistAvatarSrc}
                    alt={artwork.artistName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                    <User className="h-5 w-5" />
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs text-ink-muted">Created by</p>
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                  {artistProfile?.displayName || artwork.artistName || 'Artist'}
                  {artistVerified && (
                    <BadgeCheck className="h-4 w-4 text-accent-gold" title="Verified Artist" />
                  )}
                </p>
                {artistUsername && (
                  <p className="text-xs text-accent-violet">@{artistUsername}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {artistHasTipJar && (
                <button
                  type="button"
                  onClick={() => setSupportModalOpen(true)}
                  className="btn-gold py-2 text-xs"
                  title="Support this artist directly via UPI"
                >
                  <Coffee className="h-3.5 w-3.5" />
                  Tip Artist
                </button>
              )}
              <Link to={artistPortfolioPath} className="btn-secondary py-2 text-xs">
                Portfolio
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Comments Section */}
      {isPublic && <ArtworkComments artwork={artwork} />}

      {/* Discovery: More from this Artist */}
      {isPublic && moreFromArtist.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-violet">
                Artist Portfolio
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                More from {artwork.artistName || 'This Artist'}
              </h2>
            </div>
            <Link
              to={artistPortfolioPath}
              className="text-sm font-semibold text-accent-violet hover:text-accent-gold"
            >
              Full Portfolio &rarr;
            </Link>
          </div>
          <ArtworkGrid artworks={moreFromArtist} actionLabel="View Artwork" />
        </section>
      )}

      {/* Discovery: Similar Artworks */}
      {isPublic && similarArtworks.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-gold">
                Keep Exploring
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Similar in {artwork.category}
              </h2>
            </div>
            <Link
              to="/explore"
              className="text-sm font-semibold text-accent-violet hover:text-accent-gold"
            >
              Explore Gallery &rarr;
            </Link>
          </div>
          <ArtworkGrid artworks={similarArtworks} actionLabel="View Artwork" />
        </section>
      )}

      {/* Fullscreen HD Lightbox */}
      <ArtworkLightbox
        isOpen={Boolean(lightboxMedia)}
        imageUrl={lightboxMedia?.imageUrl}
        title={lightboxMedia?.title}
        artistName={artwork.artistName}
        onClose={() => setLightboxMedia(null)}
      />

      {/* View Framed on Wall Preview Modal */}
      <WallFramePreviewModal
        isOpen={wallPreviewOpen}
        artwork={artwork}
        onClose={() => setWallPreviewOpen(false)}
      />

      {/* Direct Artist UPI Support Modal */}
      <SupportArtistModal
        isOpen={supportModalOpen}
        artist={artistProfile}
        onClose={() => setSupportModalOpen(false)}
      />

      {/* Instagram Story Card Modal */}
      <ShareCardModal
        isOpen={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        cardData={{
          title: artwork.title,
          artistName: artwork.artistName || 'Artist',
          artistUsername,
          imageUrl: artwork.imageUrl,
          category: artwork.category,
          voteCount: artwork.voteCount ?? 0,
          challengeTitle: artwork.challengeTitle || '',
          rank: null,
          isClosed: false,
        }}
      />
    </div>
  );
}
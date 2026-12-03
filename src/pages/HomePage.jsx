import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Palette,
  Sparkles,
  Star,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import HeroSection from '../components/home/HeroSection';
import ArtistSpotlightBanner from '../components/home/ArtistSpotlightBanner';
import DailySketchPrompt from '../components/home/DailySketchPrompt';
import ArtworkGrid from '../components/artwork/ArtworkGrid';
import ArtistCard from '../components/artist/ArtistCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import { RevealOnScroll, StaggerGrid, StaggerItem } from '../components/visuals/MotionPrimitives';
import usePageMeta from '../hooks/usePageMeta';
import { getCardBannerUrl } from '../utils/cloudinaryOptimize';
import { getFeaturedChallenge } from '../services/challengeService';
import { getFeaturedArtworks } from '../services/artworkService';
import { getFeaturedArtists } from '../services/userService';
import { getArtistOfTheWeek } from '../services/spotlightService';

function formatDeadline(timestamp) {
  if (!timestamp) return 'TBA';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function HomePage() {
  usePageMeta({
    title: 'Discover Art, Take Challenges & Build Your Portfolio',
    description:
      'Showcase original sketches, paintings, and digital art on SketchStartup. Join transparent art challenges, get daily sketch prompts, and earn verifiable certificates.',
  });

  const [featuredChallenge, setFeaturedChallenge] = useState(null);
  const [spotlight, setSpotlight] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHomeData = async () => {
    setLoading(true);
    setError('');
    try {
      const [challengeData, artworkData, artistData, spotlightData] = await Promise.all([
        getFeaturedChallenge(),
        getFeaturedArtworks(6),
        getFeaturedArtists(6),
        getArtistOfTheWeek().catch(() => null),
      ]);
      setFeaturedChallenge(challengeData);
      setArtworks(artworkData);
      setArtists(artistData);
      setSpotlight(spotlightData);
    } catch (err) {
      console.error('Error loading home page:', err);
      setError('Could not load gallery data from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  return (
    <div>
      <HeroSection showcaseArtworks={artworks.slice(0, 3)} />

      {loading ? (
        <LoadingSpinner label="Loading community showcase..." />
      ) : error ? (
        <div className="mx-auto max-w-4xl px-4 py-14">
          <ErrorMessage message={error} onRetry={loadHomeData} />
        </div>
      ) : (
        <div className="mx-auto max-w-7xl space-y-20 px-4 py-14 sm:px-6 lg:px-8">
          {/* 1. Current Challenge Horizontal Neon Glass Strip */}
          <RevealOnScroll>
            <section aria-labelledby="featured-challenge-heading">
              {featuredChallenge ? (
                <div className="glass-panel group relative overflow-hidden border-accent-violet/35 p-4 transition-all duration-300 hover:border-accent-violet/70 hover:shadow-glow sm:p-5">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent-violet/20 blur-[90px]"
                  />

                  <div className="relative flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center md:w-auto">
                      <Link
                        to={`/challenges/${featuredChallenge.id}`}
                        className="h-36 w-full shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated sm:h-24 sm:w-40"
                      >
                        {featuredChallenge.coverImage ? (
                          <img
                            src={getCardBannerUrl(featuredChallenge.coverImage, 500)}
                            alt={featuredChallenge.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent-violet/25 to-accent-magenta/20">
                            <Trophy className="h-8 w-8 text-accent-gold" />
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0 space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-violet/25 px-3 py-0.5 text-[11px] font-bold text-purple-200 ring-1 ring-accent-violet/45">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                          Current Challenge
                        </span>

                        <h2
                          id="featured-challenge-heading"
                          className="font-display text-xl font-extrabold text-white sm:text-2xl"
                        >
                          {featuredChallenge.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-accent-gold" />
                            Submission Deadline:{' '}
                            <strong className="text-white">
                              {formatDeadline(featuredChallenge.endDate)}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-accent-violet" />
                            <strong className="text-white">
                              {featuredChallenge.entryCount ?? 0}
                            </strong>{' '}
                            Entries
                          </span>
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/challenges/${featuredChallenge.id}`}
                      className="btn-primary w-full shrink-0 px-6 py-3 text-sm md:w-auto"
                    >
                      Participate Now
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={Trophy}
                  title="No active challenge right now"
                  description="Admins will announce the next creative challenge soon. Explore past challenges or try today's sketch prompt below."
                  action={
                    <Link to="/challenges" className="btn-secondary">
                      Browse Past Challenges
                    </Link>
                  }
                />
              )}
            </section>
          </RevealOnScroll>

          {/* 2. Admin-Curated Artist of the Week Spotlight */}
          {spotlight && (
            <RevealOnScroll>
              <ArtistSpotlightBanner spotlight={spotlight} />
            </RevealOnScroll>
          )}

          {/* 3. Explore Art Preview */}
          <RevealOnScroll>
            <section aria-labelledby="explore-art-heading">
              <div className="mb-7 flex items-end justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent-violet">
                    <Palette className="h-3.5 w-3.5" />
                    Explore Art
                  </p>
                  <h2
                    id="explore-art-heading"
                    className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl"
                  >
                    Discover Amazing Artworks
                  </h2>
                </div>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-ink-primary transition hover:border-accent-violet/60 hover:text-white"
                >
                  View All
                  <ArrowRight className="h-3.5 w-3.5 text-accent-violet" />
                </Link>
              </div>

              {artworks.length > 0 ? (
                <ArtworkGrid artworks={artworks} actionLabel="View Artwork" />
              ) : (
                <EmptyState
                  icon={Palette}
                  title="The gallery is waiting for its first piece"
                  description="Approved community artworks will appear here as soon as artists submit their work."
                  action={
                    <Link to="/submit" className="btn-primary">
                      Submit First Artwork
                    </Link>
                  }
                />
              )}
            </section>
          </RevealOnScroll>

          {/* 4. Featured Artists Circular Glowing Row */}
          <RevealOnScroll>
            <section
              id="featured-artists"
              aria-labelledby="featured-artists-heading"
              className="scroll-mt-24"
            >
              <div className="mb-7 flex items-end justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent-gold">
                    <Star className="h-3.5 w-3.5 fill-accent-gold text-accent-gold" />
                    Featured Artists
                  </p>
                  <h2
                    id="featured-artists-heading"
                    className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl"
                  >
                    Meet Our Community&apos;s Creative Artists
                  </h2>
                </div>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-ink-primary transition hover:border-accent-gold/60 hover:text-accent-gold"
                >
                  Explore All
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {artists.length > 0 ? (
                <StaggerGrid className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
                  {artists.map((artist) => (
                    <StaggerItem key={artist.id}>
                      <ArtistCard artist={artist} compact />
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              ) : (
                <EmptyState
                  icon={Users}
                  title="Featured artists will appear here"
                  description="Artists with approved artworks in the gallery are highlighted automatically."
                />
              )}
            </section>
          </RevealOnScroll>

          {/* 5. Daily Sketch Prompt Generator */}
          <RevealOnScroll>
            <DailySketchPrompt />
          </RevealOnScroll>

          {/* 6. Bottom Editorial Aurora CTA Banner */}
          <RevealOnScroll>
            <section className="glass-panel relative overflow-hidden border-accent-violet/40 px-6 py-14 sm:px-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-accent-violet/30 blur-[110px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-accent-magenta/25 blur-[110px]"
              />

              <div className="relative flex flex-col items-center justify-between gap-8 text-center md:flex-row md:text-left">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent-gold">
                    <Sparkles className="h-3.5 w-3.5" />
                    Showcase Your Craft
                  </span>
                  <h2 className="mt-2 font-display text-3xl font-extrabold italic tracking-tight text-white sm:text-4xl">
                    Your Art <span className="text-gradient-brand">Deserves to Be Seen!</span>
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
                    Share your sketches, paintings, or digital art with a community that celebrates
                    real human craft.
                  </p>
                </div>

                <Link
                  to="/submit"
                  className="btn-primary shrink-0 px-8 py-3.5 text-sm shadow-glowStrong"
                >
                  <Upload className="h-4 w-4" />
                  Submit Your Artwork
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </RevealOnScroll>
        </div>
      )}
    </div>
  );
}
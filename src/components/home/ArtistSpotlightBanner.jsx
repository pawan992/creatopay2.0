import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Crown, Image as ImageIcon, Sparkles, User } from 'lucide-react';

export default function ArtistSpotlightBanner({ spotlight }) {
  if (!spotlight?.artistId) return null;

  const portfolioPath = spotlight.username
    ? `/@${spotlight.username}`
    : `/artist/${spotlight.artistId}`;

  return (
    <section aria-labelledby="artist-spotlight-heading">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent-gold">
            <Crown className="h-3.5 w-3.5" />
            Artist of the Week
          </p>
          <h2
            id="artist-spotlight-heading"
            className="mt-1 text-2xl font-bold text-ink-primary sm:text-3xl"
          >
            Curator&apos;s Spotlight
          </h2>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-accent-gold/40 bg-surface shadow-goldGlow lg:grid lg:grid-cols-12">
        {/* Ambient highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent-gold/10 blur-[90px]"
        />

        {/* Artist Story & Curator Note */}
        <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/40 bg-accent-gold/10 px-3 py-1 text-xs font-semibold text-accent-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Weekly Featured Creator
            </span>

            <div className="mt-5 flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-accent-gold/60 bg-surface-elevated">
                {spotlight.photoURL ? (
                  <img
                    src={spotlight.photoURL}
                    alt={spotlight.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                    <User className="h-7 w-7" />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h3 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold text-ink-primary">
                  <span className="truncate">{spotlight.displayName}</span>
                  {spotlight.verified && (
                    <BadgeCheck className="h-5 w-5 shrink-0 text-accent-gold" title="Verified Artist" />
                  )}
                </h3>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                  {spotlight.username && (
                    <span className="font-semibold text-accent-violet">@{spotlight.username}</span>
                  )}
                  {spotlight.specialty && (
                    <span className="text-ink-secondary">&bull; {spotlight.specialty}</span>
                  )}
                </div>
              </div>
            </div>

            <blockquote className="mt-6 rounded-2xl border border-surface-border bg-canvas/60 p-4 text-sm leading-relaxed text-ink-primary">
              &ldquo;{spotlight.note}&rdquo;
            </blockquote>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-surface-border pt-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <ImageIcon className="h-4 w-4 text-accent-violet" />
              <strong className="text-ink-primary">{spotlight.approvedArtworkCount ?? 0}</strong>{' '}
              approved artworks in portfolio
            </span>

            <Link to={portfolioPath} className="btn-gold">
              Explore Portfolio
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Highlight Artwork Preview */}
        <div className="relative aspect-[16/10] bg-surface-elevated lg:col-span-5 lg:aspect-auto">
          {spotlight.featuredArtworkUrl ? (
            <img
              src={spotlight.featuredArtworkUrl}
              alt={`Featured artwork by ${spotlight.displayName}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 bg-gradient-to-br from-accent-violet/15 to-accent-gold/10 px-6 text-center">
              <Crown className="h-10 w-10 text-accent-gold" />
              <p className="text-sm font-semibold text-ink-primary">{spotlight.displayName}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
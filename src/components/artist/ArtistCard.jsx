import { Link } from 'react-router-dom';
import { BadgeCheck, Image as ImageIcon, User } from 'lucide-react';
import { getAvatarUrl } from '../../utils/cloudinaryOptimize';
import { TiltSpotlightCard } from '../visuals/MotionPrimitives';

export default function ArtistCard({ artist, compact = false }) {
  const avatarSrc = getAvatarUrl(artist.photoURL, 240);
  const profilePath = artist.username
    ? `/@${artist.username}`
    : `/artist/${artist.uid || artist.id}`;

  if (compact) {
    return (
      <Link
        to={profilePath}
        className="group flex flex-col items-center rounded-2xl border border-transparent p-4 text-center transition-all duration-300 hover:-translate-y-1.5 hover:border-accent-violet/35 hover:bg-surface/65 hover:shadow-glow"
      >
        <div className="relative rounded-full bg-gradient-to-tr from-[#7C3AED] via-[#D946EF] to-[#F5C451] p-[2.5px] shadow-glow transition-transform duration-300 group-hover:scale-105">
          <div className="h-20 w-20 overflow-hidden rounded-full bg-canvas p-0.5">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={artist.displayName}
                loading="lazy"
                decoding="async"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-surface-elevated text-ink-muted">
                <User className="h-8 w-8" />
              </div>
            )}
          </div>
          {artist.verified && (
            <span
              className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-canvas ring-2 ring-canvas"
              title="Verified Artist"
            >
              <BadgeCheck className="h-4 w-4 text-accent-gold" />
            </span>
          )}
        </div>

        <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-white transition-colors group-hover:text-accent-violet">
          {artist.displayName || 'Artist'}
        </h3>

        {artist.username ? (
          <p className="mt-0.5 truncate text-[11px] font-medium text-accent-violet">
            @{artist.username}
          </p>
        ) : null}

        <p className="mt-1 text-[11px] font-medium text-ink-muted">
          {artist.approvedArtworkCount ?? 0}{' '}
          {artist.approvedArtworkCount === 1 ? 'Artwork' : 'Artworks'}
        </p>
      </Link>
    );
  }

  return (
    <TiltSpotlightCard className="h-full" maxTilt={4.5}>
      <article className="card-surface flex h-full flex-col items-center border-white/10 p-6 text-center hover:border-accent-violet/60 hover:shadow-glow">
        <div className="relative rounded-full bg-gradient-to-tr from-[#7C3AED] via-[#D946EF] to-[#F5C451] p-[2.5px] shadow-glow">
          <div className="h-20 w-20 overflow-hidden rounded-full bg-canvas p-0.5">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={artist.displayName}
                loading="lazy"
                decoding="async"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-surface-elevated text-ink-muted">
                <User className="h-8 w-8" />
              </div>
            )}
          </div>
        </div>

        <h3 className="mt-4 inline-flex items-center gap-1.5 font-display text-base font-bold text-white">
          <span>{artist.displayName || 'Artist'}</span>
          {artist.verified && (
            <BadgeCheck className="h-4 w-4 text-accent-gold" title="Verified Artist" />
          )}
        </h3>

        {artist.username && (
          <p className="mt-0.5 text-xs font-medium text-accent-violet">@{artist.username}</p>
        )}

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-ink-secondary">
          {artist.bio || 'Visual artist on SketchStartup.'}
        </p>

        <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-gold">
          <ImageIcon className="h-3.5 w-3.5" />
          {artist.approvedArtworkCount ?? 0}{' '}
          {artist.approvedArtworkCount === 1 ? 'artwork' : 'artworks'}
        </div>

        <Link to={profilePath} className="btn-secondary mt-5 w-full py-2 text-xs">
          View Portfolio
        </Link>
      </article>
    </TiltSpotlightCard>
  );
}
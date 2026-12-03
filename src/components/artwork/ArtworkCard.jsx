import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowUpRight } from 'lucide-react';
import { getThumbnailUrl } from '../../utils/cloudinaryOptimize';

export default function ArtworkCard({ artwork, actionLabel = 'View Details' }) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const optimizedSrc = getThumbnailUrl(artwork.imageUrl, 700);

  return (
    <article className="card-surface group flex flex-col overflow-hidden hover:border-accent-violet/50 hover:shadow-glow">
      <Link
        to={`/artwork/${artwork.id}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated"
      >
        {!imageLoaded && <div className="absolute inset-0 animate-pulse bg-surface-elevated" />}
        <img
          src={optimizedSrc}
          alt={artwork.title}
          loading="lazy"
          decoding="async"
          onLoad={() => setImageLoaded(true)}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {artwork.category && (
          <span className="absolute left-3 top-3 rounded-lg bg-canvas/80 px-2.5 py-1 text-xs font-medium text-ink-primary backdrop-blur-sm">
            {artwork.category}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-semibold text-ink-primary">
          <Link to={`/artwork/${artwork.id}`} className="hover:text-accent-violet">
            {artwork.title}
          </Link>
        </h3>

        <p className="mt-1 text-xs text-ink-secondary">
          by{' '}
          <Link
            to={`/artist/${artwork.artistId}`}
            className="font-medium text-ink-primary transition-colors hover:text-accent-gold"
          >
            {artwork.artistName || 'Artist'}
          </Link>
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
            <Heart className="h-4 w-4 text-accent-violet" />
            {artwork.voteCount ?? 0}
          </span>

          <Link
            to={`/artwork/${artwork.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent-violet transition-colors hover:text-accent-gold"
          >
            {actionLabel}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
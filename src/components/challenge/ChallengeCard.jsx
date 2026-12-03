import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Trophy, Users } from 'lucide-react';
import { CHALLENGE_STATUS } from '../../constants/appConfig';
import { getCardBannerUrl } from '../../utils/cloudinaryOptimize';
import { TiltSpotlightCard } from '../visuals/MotionPrimitives';

function formatDate(timestamp) {
  if (!timestamp) return 'TBA';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const statusStyles = {
  [CHALLENGE_STATUS.ACTIVE]:
    'border-emerald-400/50 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.35)]',
  [CHALLENGE_STATUS.UPCOMING]:
    'border-accent-gold/50 bg-accent-gold/20 text-accent-gold',
  [CHALLENGE_STATUS.CLOSED]:
    'border-white/15 bg-surface-elevated/90 text-ink-muted',
};

export default function ChallengeCard({ challenge }) {
  const statusClass = statusStyles[challenge.status] || statusStyles[CHALLENGE_STATUS.CLOSED];
  const coverSrc = getCardBannerUrl(challenge.coverImage, 800);

  return (
    <TiltSpotlightCard className="h-full" maxTilt={4}>
      <article className="card-surface group flex h-full flex-col overflow-hidden border-white/10 hover:border-accent-violet/60 hover:shadow-glow">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-elevated">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={challenge.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-accent-violet/25 via-surface to-accent-magenta/15 text-sm font-semibold text-ink-primary">
              <Trophy className="h-8 w-8 text-accent-gold" />
              <span>SketchStartup Challenge</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#110F1D]/85 via-transparent to-transparent" />

          <span
            className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold capitalize backdrop-blur-md ${statusClass}`}
          >
            {challenge.status === CHALLENGE_STATUS.ACTIVE && (
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            )}
            {challenge.status}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-display text-lg font-bold text-white transition-colors group-hover:text-accent-violet">
            {challenge.title}
          </h3>
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-secondary">
            {challenge.description}
          </p>

          <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs text-ink-secondary">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-accent-gold" />
                Starts: {formatDate(challenge.startDate)}
              </span>
              <span>Ends: {formatDate(challenge.endDate)}</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium text-ink-primary">
              <Users className="h-3.5 w-3.5 text-accent-violet" />
              <span>
                {challenge.entryCount ?? 0} {challenge.entryCount === 1 ? 'Entry' : 'Entries'}
              </span>
            </div>
          </div>

          <Link to={`/challenges/${challenge.id}`} className="btn-primary mt-5 w-full py-2.5 text-xs">
            View Challenge
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </article>
    </TiltSpotlightCard>
  );
}
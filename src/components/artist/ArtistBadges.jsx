import { Award, BadgeCheck, Flame, Layers, Sparkles, Trophy } from 'lucide-react';

const ICON_MAP = {
  verified: BadgeCheck,
  award: Award,
  flame: Flame,
  layers: Layers,
  sparkles: Sparkles,
  trophy: Trophy,
};

const TONE_CLASSES = {
  gold: 'border-accent-gold/45 bg-accent-gold/10 text-accent-gold',
  violet: 'border-accent-violet/45 bg-accent-violet/10 text-accent-violet',
  emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  sky: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
};

export default function ArtistBadges({ badges = [] }) {
  if (!badges.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Artist badges">
      {badges.map((badge) => {
        const Icon = ICON_MAP[badge.icon] || Sparkles;
        const toneClass = TONE_CLASSES[badge.tone] || TONE_CLASSES.violet;

        return (
          <span
            key={badge.id}
            title={badge.description}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneClass}`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {badge.label}
          </span>
        );
      })}
    </div>
  );
}
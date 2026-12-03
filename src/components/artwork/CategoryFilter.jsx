import { ARTWORK_CATEGORIES } from '../../constants/appConfig';

export default function CategoryFilter({ selectedCategory, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter artworks by category">
      {ARTWORK_CATEGORIES.map((category) => {
        const active = selectedCategory === category;
        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(category)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm ${
              active
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                : 'border border-white/10 bg-white/5 text-ink-secondary hover:border-accent-violet/50 hover:bg-white/10 hover:text-white'
            }`}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}
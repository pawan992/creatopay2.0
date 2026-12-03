import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownWideNarrow, Hash, Palette, Sparkles, Upload, X } from 'lucide-react';
import ArtworkGrid from '../components/artwork/ArtworkGrid';
import CategoryFilter from '../components/artwork/CategoryFilter';
import SearchBar from '../components/artwork/SearchBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import usePageMeta from '../hooks/usePageMeta';
import { getExploreArtworks, parseArtworkTags } from '../services/artworkService';

const PAGE_SIZE = 12;

export default function ExploreArtPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTag = parseArtworkTags(searchParams.get('tag') || '')[0] || '';

  usePageMeta({
    title: activeTag ? `#${activeTag} Artworks` : 'Explore Art Gallery',
    description: activeTag
      ? `Browse community artworks tagged #${activeTag} on SketchStartup.`
      : 'Explore original sketches, paintings, traditional art, and digital illustrations by SketchStartup artists.',
  });

  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [artworks, setArtworks] = useState([]);
  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getExploreArtworks({
        category,
        tag: activeTag,
        sortBy,
        pageSize: PAGE_SIZE,
      });
      setArtworks(result.items);
      setLastVisible(result.lastVisible);
      setHasMore(result.hasMore);
    } catch (err) {
      console.error('Explore query error:', err);
      setError('Failed to load artworks. Please check your connection or Firestore indexes.');
    } finally {
      setLoading(false);
    }
  }, [category, activeTag, sortBy]);

  useEffect(() => {
    fetchInitial();
  }, [fetchInitial]);

  const handleLoadMore = async () => {
    if (!lastVisible || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await getExploreArtworks({
        category,
        tag: activeTag,
        sortBy,
        pageSize: PAGE_SIZE,
        lastVisible,
      });
      setArtworks((prev) => [...prev, ...result.items]);
      setLastVisible(result.lastVisible);
      setHasMore(result.hasMore);
    } catch {
      setError('Could not load more artworks.');
    } finally {
      setLoadingMore(false);
    }
  };

  const clearActiveTag = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('tag');
    setSearchParams(next, { replace: true });
  };

  const filteredArtworks = useMemo(() => {
    let list = artworks;

    if (activeTag && category !== 'All') {
      list = list.filter((item) => item.category === category);
    }

    const term = searchQuery.trim().toLowerCase().replace(/^#+/, '');
    if (!term) return list;

    return list.filter(
      (item) =>
        item.title?.toLowerCase().includes(term) ||
        item.artistName?.toLowerCase().includes(term) ||
        item.toolsUsed?.toLowerCase().includes(term) ||
        (Array.isArray(item.tags) && item.tags.some((t) => t.includes(term)))
    );
  }, [artworks, activeTag, category, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Cosmic Neon Header Banner */}
      <div className="glass-panel relative mb-8 overflow-hidden border-accent-violet/35 p-6 sm:p-9">
        <CosmicCanvas3D variant="ambient" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-magenta/25 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-accent-violet/25 blur-[90px]"
        />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/40 bg-accent-violet/15 px-3 py-1 text-xs font-semibold text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-accent-gold" />
              Curated Public Gallery
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              Explore <span className="text-gradient-brand">Art</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-secondary">
              Discover creativity from our community — filter by medium, tags, tools, or top
              verified votes.
            </p>
          </div>

          <Link to="/submit" className="btn-primary self-start px-6 py-3 sm:self-auto">
            <Upload className="h-4 w-4" />
            Submit Artwork
          </Link>
        </div>
      </div>

      {/* Frosted Glass Filters & Search Controls */}
      <div className="glass-panel mb-8 space-y-4 border-white/10 p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="w-full md:max-w-md">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search artworks, artists, #tags, or tools..."
            />
          </div>

          <div className="flex items-center gap-2.5">
            <ArrowDownWideNarrow className="h-4 w-4 text-accent-violet" />
            <label htmlFor="sort-select" className="text-xs font-semibold text-ink-secondary">
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field w-auto rounded-full py-2 pl-4 pr-8 text-xs font-semibold"
            >
              <option value="newest">Newest</option>
              <option value="most_voted">Most Voted</option>
            </select>
          </div>
        </div>

        <CategoryFilter selectedCategory={category} onChange={setCategory} />

        {activeTag && (
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs">
            <span className="text-ink-muted">Filtering by tag:</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/45 bg-accent-gold/15 px-3 py-1 font-semibold text-accent-gold">
              <Hash className="h-3 w-3" />
              {activeTag}
              <button
                type="button"
                onClick={clearActiveTag}
                className="ml-1 rounded-full p-0.5 hover:bg-black/25"
                aria-label={`Clear tag ${activeTag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Gallery Grid */}
      {loading ? (
        <LoadingSpinner label="Loading artworks..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchInitial} />
      ) : filteredArtworks.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No matching artworks found"
          description={
            activeTag
              ? `No approved artworks found with #${activeTag}. Try clearing the tag filter.`
              : searchQuery
              ? `No artworks matched "${searchQuery}". Try clearing your search or choosing another category.`
              : 'No approved artworks in this category yet.'
          }
          action={
            searchQuery || category !== 'All' || activeTag ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategory('All');
                  if (activeTag) clearActiveTag();
                }}
                className="btn-secondary"
              >
                Reset Filters
              </button>
            ) : (
              <Link to="/submit" className="btn-primary">
                Submit Artwork
              </Link>
            )
          }
        />
      ) : (
        <>
          <ArtworkGrid artworks={filteredArtworks} actionLabel="View Details" />

          {hasMore && !searchQuery && (
            <div className="mt-12 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="btn-secondary px-8 py-3"
              >
                {loadingMore ? 'Loading more...' : 'Load More Artworks'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
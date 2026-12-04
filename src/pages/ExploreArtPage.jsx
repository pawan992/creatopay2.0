import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDownWideNarrow,
  Box,
  Compass,
  Hash,
  LogIn,
  Palette,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ArtworkGrid from '../components/artwork/ArtworkGrid';
import CategoryFilter from '../components/artwork/CategoryFilter';
import SearchBar from '../components/artwork/SearchBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import usePageMeta from '../hooks/usePageMeta';
import {
  getExploreArtworks,
  getFollowingFeedArtworks,
  parseArtworkTags,
} from '../services/artworkService';
import { getFollowingIds } from '../services/followService';

const PAGE_SIZE = 12;

export default function ExploreArtPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTag = parseArtworkTags(searchParams.get('tag') || '')[0] || '';
  const initialFeed = searchParams.get('feed') === 'following' ? 'following' : 'all';

  const [feedMode, setFeedMode] = useState(initialFeed); // 'all' | 'following'
  const [followingCount, setFollowingCount] = useState(0);

  usePageMeta({
    title:
      feedMode === 'following'
        ? 'Following Feed — Artworks'
        : activeTag
        ? `#${activeTag} Artworks`
        : 'Explore Art Gallery',
    description:
      feedMode === 'following'
        ? 'Latest approved artworks from the artists you follow on SketchStartup.'
        : activeTag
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

  const switchFeedMode = (nextMode) => {
    setFeedMode(nextMode);
    const next = new URLSearchParams(searchParams);
    if (nextMode === 'following') {
      next.set('feed', 'following');
    } else {
      next.delete('feed');
    }
    setSearchParams(next, { replace: true });
  };

  const fetchInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (feedMode === 'following') {
        if (!user?.uid) {
          setArtworks([]);
          setFollowingCount(0);
          setLastVisible(null);
          setHasMore(false);
          return;
        }

        const followedIds = await getFollowingIds(user.uid, 100);
        setFollowingCount(followedIds.length);

        if (followedIds.length === 0) {
          setArtworks([]);
          setLastVisible(null);
          setHasMore(false);
          return;
        }

        const feedItems = await getFollowingFeedArtworks({
          followingIds: followedIds,
          category,
          tag: activeTag,
          sortBy,
          maxItems: 36,
        });
        setArtworks(feedItems);
        setLastVisible(null);
        setHasMore(false);
        return;
      }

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
  }, [feedMode, user?.uid, category, activeTag, sortBy]);

  useEffect(() => {
    fetchInitial();
  }, [fetchInitial]);

  const handleLoadMore = async () => {
    if (feedMode === 'following' || !lastVisible || loadingMore) return;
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

    if (feedMode === 'all' && activeTag && category !== 'All') {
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
  }, [artworks, feedMode, activeTag, category, searchQuery]);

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
              {feedMode === 'following' ? 'Personalized Artist Feed' : 'Curated Public Gallery'}
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              {feedMode === 'following' ? (
                <>
                  Your <span className="text-gradient-brand">Following Feed</span>
                </>
              ) : (
                <>
                  Explore <span className="text-gradient-brand">Art</span>
                </>
              )}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-secondary">
              {feedMode === 'following'
                ? 'Fresh artworks from the creators you follow across every medium.'
                : 'Discover creativity from our community — filter by medium, tags, tools, or top verified votes.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <Link
              to="/gallery-3d"
              className="btn-secondary border-accent-gold/45 px-5 py-3 text-accent-gold hover:border-accent-gold hover:text-accent-gold"
            >
              <Box className="h-4 w-4" />
              Walk in 3D
            </Link>
            <Link to="/submit" className="btn-primary px-6 py-3">
              <Upload className="h-4 w-4" />
              Submit Artwork
            </Link>
          </div>
        </div>
      </div>

      {/* Feed Switcher: All Gallery vs Following */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-full border border-white/10 bg-[#110F1D]/85 p-1 backdrop-blur-md"
          role="tablist"
          aria-label="Gallery feed mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'all'}
            onClick={() => switchFeedMode('all')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
              feedMode === 'all'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                : 'text-ink-secondary hover:text-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            All Gallery
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'following'}
            onClick={() => switchFeedMode('following')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
              feedMode === 'following'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                : 'text-ink-secondary hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Following
            {feedMode === 'following' && user && followingCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
                {followingCount}
              </span>
            )}
          </button>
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

      {/* Gallery Content */}
      {loading ? (
        <LoadingSpinner
          label={feedMode === 'following' ? 'Loading your Following feed...' : 'Loading artworks...'}
        />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchInitial} />
      ) : feedMode === 'following' && !user ? (
        <EmptyState
          icon={LogIn}
          title="Log in to see your Following feed"
          description="Follow your favorite sketch artists, painters, and digital illustrators to get all their latest drops in one feed."
          action={
            <Link to="/login" className="btn-primary">
              Log In
            </Link>
          }
        />
      ) : feedMode === 'following' && followingCount === 0 ? (
        <EmptyState
          icon={Users}
          title="You are not following any artists yet"
          description="Visit any artist's portfolio and click Follow to populate your personalized Following feed."
          action={
            <button
              type="button"
              onClick={() => switchFeedMode('all')}
              className="btn-primary"
            >
              Discover Artists in Gallery
            </button>
          }
        />
      ) : filteredArtworks.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No matching artworks found"
          description={
            activeTag
              ? `No approved artworks found with #${activeTag}. Try clearing the tag filter.`
              : searchQuery
              ? `No artworks matched "${searchQuery}". Try clearing your search or choosing another category.`
              : feedMode === 'following'
              ? 'The artists you follow have not published artworks matching these filters yet.'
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
            ) : feedMode === 'following' ? (
              <button
                type="button"
                onClick={() => switchFeedMode('all')}
                className="btn-secondary"
              >
                Browse All Gallery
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

          {hasMore && feedMode === 'all' && !searchQuery && (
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
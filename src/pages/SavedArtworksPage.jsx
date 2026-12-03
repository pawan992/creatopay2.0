import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, Palette, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getSavedArtworks, removeSavedArtwork } from '../services/savedArtworkService';
import { ARTWORK_CATEGORIES } from '../constants/appConfig';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';

export default function SavedArtworksPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [savedItems, setSavedItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState('');

  const loadSaved = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    setError('');
    try {
      const data = await getSavedArtworks(user.uid);
      setSavedItems(data);
    } catch (err) {
      console.error('Error loading saved artworks:', err);
      setError('Unable to load your saved artworks right now.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return savedItems;
    return savedItems.filter((item) => item.category === selectedCategory);
  }, [savedItems, selectedCategory]);

  const handleRemove = async (artworkId) => {
    setRemovingId(artworkId);
    try {
      await removeSavedArtwork(user.uid, artworkId);
      setSavedItems((prev) => prev.filter((item) => item.artworkId !== artworkId));
      toast.info('Removed from your saved collection.');
    } catch (err) {
      toast.error(err?.message || 'Could not remove saved artwork.');
    } finally {
      setRemovingId('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent-gold">
            <Bookmark className="h-3.5 w-3.5" />
            Personal Collection
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-ink-primary sm:text-4xl">
            Saved Artworks
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Your private board of favourite creations across SketchStartup ({savedItems.length}{' '}
            saved).
          </p>
        </div>

        <Link to="/explore" className="btn-secondary">
          <Palette className="h-4 w-4 text-accent-violet" />
          Discover More Art
        </Link>
      </div>

      {/* Category Filter Pills */}
      {savedItems.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {ARTWORK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                selectedCategory === cat
                  ? 'bg-accent-violet text-white shadow-glow'
                  : 'border border-surface-border bg-surface text-ink-secondary hover:border-accent-violet/50 hover:text-ink-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your saved collection..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadSaved} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={selectedCategory === 'All' ? 'No saved artworks yet' : `No saved ${selectedCategory}`}
          description={
            selectedCategory === 'All'
              ? 'Tap the Save button on any artwork page to build your personal inspiration collection.'
              : 'You have not saved any artworks in this category yet.'
          }
          action={
            selectedCategory !== 'All' ? (
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="btn-secondary"
              >
                Show All Saved
              </button>
            ) : (
              <Link to="/explore" className="btn-primary">
                Explore Gallery
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="card-surface group flex flex-col overflow-hidden hover:border-accent-violet/50 hover:shadow-glow"
            >
              <Link
                to={`/artwork/${item.artworkId}`}
                className="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {item.category && (
                  <span className="absolute left-3 top-3 rounded-lg bg-canvas/80 px-2.5 py-1 text-xs font-medium text-ink-primary backdrop-blur-sm">
                    {item.category}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <h2 className="line-clamp-1 text-base font-semibold text-ink-primary">
                  <Link to={`/artwork/${item.artworkId}`} className="hover:text-accent-violet">
                    {item.title}
                  </Link>
                </h2>

                <p className="mt-1 text-xs text-ink-secondary">
                  by{' '}
                  <Link
                    to={`/artist/${item.artistId}`}
                    className="font-medium text-ink-primary hover:text-accent-gold"
                  >
                    {item.artistName || 'Artist'}
                  </Link>
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3">
                  <button
                    type="button"
                    disabled={removingId === item.artworkId}
                    onClick={() => handleRemove(item.artworkId)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition hover:text-rose-400 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {removingId === item.artworkId ? 'Removing...' : 'Remove'}
                  </button>

                  <Link
                    to={`/artwork/${item.artworkId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent-violet hover:text-accent-gold"
                  >
                    View Artwork
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
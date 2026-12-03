import { useEffect, useState } from 'react';
import { Check, FolderPlus, Loader2, X } from 'lucide-react';

export default function PortfolioCollectionModal({
  isOpen,
  initialCollection = null,
  approvedArtworks = [],
  saving = false,
  onSave,
  onClose,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialCollection) {
      setTitle(initialCollection.title || '');
      setDescription(initialCollection.description || '');
      setSelectedIds(initialCollection.artworkIds || []);
    } else {
      setTitle('');
      setDescription('');
      setSelectedIds([]);
    }
  }, [isOpen, initialCollection]);

  if (!isOpen) return null;

  const toggleArtwork = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    if (cleanTitle.length < 2 || cleanTitle.length > 60) {
      setError('Collection title must be between 2 and 60 characters.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Please select at least one approved artwork.');
      return;
    }

    const firstArtwork = approvedArtworks.find((a) => a.id === selectedIds[0]);
    try {
      await onSave({
        title: cleanTitle,
        description: description.trim(),
        artworkIds: selectedIds,
        coverImage: firstArtwork?.imageUrl || '',
      });
    } catch (err) {
      setError(err?.message || 'Could not save collection.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="collection-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-surface-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="h-5 w-5 text-accent-violet" />
            <h2 id="collection-modal-title" className="text-lg font-bold text-ink-primary">
              {initialCollection ? 'Edit Portfolio Collection' : 'Create Portfolio Collection'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-ink-muted hover:text-ink-primary"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="col-title" className="mb-1.5 block text-xs font-semibold text-ink-primary">
              Collection Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="col-title"
              type="text"
              required
              maxLength={60}
              disabled={saving}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Charcoal Portraits 2026"
              className="input-field"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="col-desc" className="text-xs font-semibold text-ink-primary">
                Description (Optional)
              </label>
              <span className="text-xs text-ink-muted">{description.length}/250</span>
            </div>
            <textarea
              id="col-desc"
              rows={2}
              maxLength={250}
              disabled={saving}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the theme or series..."
              className="input-field resize-none"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-primary">
                Select Approved Artworks ({selectedIds.length} selected)
              </span>
              <span className="text-xs text-ink-muted">First selected becomes cover</span>
            </div>

            {approvedArtworks.length === 0 ? (
              <p className="rounded-xl border border-surface-border bg-canvas/50 p-4 text-xs text-ink-secondary">
                You need at least one approved artwork before creating a collection.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {approvedArtworks.map((art) => {
                  const isSelected = selectedIds.includes(art.id);
                  return (
                    <button
                      key={art.id}
                      type="button"
                      disabled={saving}
                      onClick={() => toggleArtwork(art.id)}
                      className={`group relative overflow-hidden rounded-xl border text-left transition ${
                        isSelected
                          ? 'border-accent-violet ring-2 ring-accent-violet/40'
                          : 'border-surface-border hover:border-accent-violet/50'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full bg-canvas">
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="bg-surface px-2.5 py-2">
                        <p className="truncate text-xs font-medium text-ink-primary">{art.title}</p>
                      </div>
                      <span
                        className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border text-white transition ${
                          isSelected
                            ? 'border-accent-violet bg-accent-violet'
                            : 'border-white/40 bg-black/50'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-surface-border pt-4">
            <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || approvedArtworks.length === 0}
              className="btn-primary"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : initialCollection ? (
                'Save Collection'
              ) : (
                'Create Collection'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
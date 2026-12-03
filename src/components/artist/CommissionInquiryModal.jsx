import { useEffect, useState } from 'react';
import { Briefcase, Loader2, Send, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { submitCommissionInquiry } from '../../services/commissionService';

export default function CommissionInquiryModal({ isOpen, artist, onClose }) {
  const { user, userProfile } = useAuth();
  const toast = useToast();

  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [budget, setBudget] = useState('');
  const [projectDetails, setProjectDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSenderName(userProfile?.displayName || user?.displayName || '');
    setSenderContact(user?.email || '');
    setBudget('');
    setProjectDetails('');
  }, [isOpen, user, userProfile]);

  if (!isOpen || !artist) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await submitCommissionInquiry({
        artistId: artist.uid || artist.id,
        artistUsername: artist.username || '',
        senderUid: user?.uid,
        senderName,
        senderContact,
        budget,
        projectDetails,
      });
      toast.success(`Commission inquiry sent to ${artist.displayName || 'the artist'}!`);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not send commission inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="commission-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-surface-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Briefcase className="h-5 w-5 text-accent-gold" />
            <h2 id="commission-modal-title" className="text-base font-bold text-ink-primary">
              Request Commission from {artist.displayName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="text-ink-muted hover:text-ink-primary"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6" noValidate>
          {(artist.commissionRate || artist.commissionNote) && (
            <div className="rounded-xl border border-accent-gold/30 bg-accent-gold/5 p-3.5 text-xs">
              {artist.commissionRate && (
                <p className="font-semibold text-accent-gold">
                  Starting Rate: {artist.commissionRate}
                </p>
              )}
              {artist.commissionNote && (
                <p className="mt-1 leading-relaxed text-ink-secondary">{artist.commissionNote}</p>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="comm-name" className="mb-1.5 block text-xs font-semibold text-ink-primary">
                Your Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="comm-name"
                type="text"
                required
                maxLength={60}
                disabled={submitting}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="comm-budget" className="mb-1.5 block text-xs font-semibold text-ink-primary">
                Budget Range <span className="text-rose-400">*</span>
              </label>
              <input
                id="comm-budget"
                type="text"
                required
                maxLength={60}
                disabled={submitting}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g., ₹2,500 - ₹4,000 or $50"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="comm-contact" className="mb-1.5 block text-xs font-semibold text-ink-primary">
              Reply Email or Instagram Handle <span className="text-rose-400">*</span>
            </label>
            <input
              id="comm-contact"
              type="text"
              required
              maxLength={120}
              disabled={submitting}
              value={senderContact}
              onChange={(e) => setSenderContact(e.target.value)}
              placeholder="you@example.com or @yourhandle"
              className="input-field"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="comm-details" className="text-xs font-semibold text-ink-primary">
                Project Brief & Timeline <span className="text-rose-400">*</span>
              </label>
              <span className="text-xs text-ink-muted">{projectDetails.length}/1000</span>
            </div>
            <textarea
              id="comm-details"
              rows={4}
              required
              maxLength={1000}
              disabled={submitting}
              value={projectDetails}
              onChange={(e) => setProjectDetails(e.target.value)}
              placeholder="Describe the artwork style, size/dimensions, subject, and target deadline..."
              className="input-field resize-y"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-ink-muted">
            SketchStartup connects you directly with the artist. All terms and payments are handled
            directly between you and the artist.
          </p>

          <div className="flex justify-end gap-3 border-t border-surface-border pt-4">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-gold">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Send Inquiry
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
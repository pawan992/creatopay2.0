import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Flag, Loader2, MessageSquare, Send, Trash2, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  addArtworkComment,
  deleteComment,
  getArtworkComments,
  reportComment,
} from '../../services/commentService';
import ConfirmationModal from '../common/ConfirmationModal';

function formatCommentTime(timestamp) {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ArtworkComments({ artwork }) {
  const { user, userProfile, isAdmin } = useAuth();
  const toast = useToast();
  const location = useLocation();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);

  const [reportingCommentId, setReportingCommentId] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const [commentToDelete, setCommentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadComments = useCallback(async () => {
    if (!artwork?.id) return;
    setLoading(true);
    setLoadError('');
    try {
      const list = await getArtworkComments(artwork.id);
      setComments(list);
    } catch (err) {
      console.error('Failed to load comments:', err);
      setLoadError('Unable to load comments right now.');
    } finally {
      setLoading(false);
    }
  }, [artwork?.id]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!user) return;

    const clean = commentText.trim();
    if (clean.length < 2) {
      toast.error('Please write at least 2 characters.');
      return;
    }

    setPosting(true);
    try {
      const created = await addArtworkComment({
        artworkId: artwork.id,
        artworkTitle: artwork.title,
        artworkArtistId: artwork.artistId,
        user,
        userProfile,
        text: clean,
      });
      setComments((prev) => [created, ...prev]);
      setCommentText('');
      toast.success('Feedback posted!');
    } catch (err) {
      toast.error(err?.message || 'Could not post comment.');
    } finally {
      setPosting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!commentToDelete) return;
    setDeleting(true);
    try {
      await deleteComment(commentToDelete.id);
      setComments((prev) => prev.filter((c) => c.id !== commentToDelete.id));
      setCommentToDelete(null);
      toast.info('Comment deleted.');
    } catch (err) {
      toast.error(err?.message || 'Failed to delete comment.');
    } finally {
      setDeleting(false);
    }
  };

  const handleReportSubmit = async (e, comment) => {
    e.preventDefault();
    if (!user) return;

    setSubmittingReport(true);
    try {
      await reportComment({
        reporterId: user.uid,
        artworkId: artwork.id,
        artworkTitle: artwork.title,
        commentId: comment.id,
        commentText: comment.text,
        commentAuthorName: comment.authorName,
        reason: reportReason,
      });
      toast.success('Comment reported for moderator review.');
      setReportingCommentId(null);
      setReportReason('');
    } catch (err) {
      toast.error(err?.message || 'Failed to submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <section className="mt-12" aria-labelledby="comments-heading">
      <div className="card-surface p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-surface-border pb-4">
          <h2 id="comments-heading" className="flex items-center gap-2 text-lg font-bold text-ink-primary">
            <MessageSquare className="h-5 w-5 text-accent-violet" />
            Feedback & Comments ({comments.length})
          </h2>
          <span className="text-xs text-ink-muted">Keep feedback respectful & constructive</span>
        </div>

        {user ? (
          userProfile?.disabled ? (
            <p className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
              Your account is currently disabled and cannot post comments.
            </p>
          ) : (
            <form onSubmit={handlePostComment} className="mb-8 space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="artwork-comment-input" className="text-xs font-semibold text-ink-primary">
                  Share constructive feedback
                </label>
                <span className="text-xs text-ink-muted">{commentText.length}/500</span>
              </div>
              <textarea
                id="artwork-comment-input"
                rows={3}
                maxLength={500}
                disabled={posting}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="What stands out about the composition, lighting, technique, or concept?"
                className="input-field resize-y"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={posting || commentText.trim().length < 2}
                  className="btn-primary py-2 text-xs"
                >
                  {posting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Posting...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Post Comment
                    </>
                  )}
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-surface-border bg-canvas/60 px-5 py-4">
            <p className="text-xs text-ink-secondary">
              Log in to leave constructive feedback and engage with the artist.
            </p>
            <Link to="/login" state={{ from: location }} className="btn-primary py-2 text-xs">
              Log In to Comment
            </Link>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-accent-violet" />
            Loading comments...
          </div>
        ) : loadError ? (
          <p className="py-6 text-center text-xs text-rose-400">{loadError}</p>
        ) : comments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-surface-border py-10 text-center">
            <p className="text-sm font-medium text-ink-primary">No comments yet</p>
            <p className="mt-1 text-xs text-ink-muted">
              Be the first to share thoughtful feedback on this artwork.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => {
              const isAuthor = user?.uid === comment.authorId;
              const isArtworkArtist = comment.authorId === artwork.artistId;
              const canDelete = isAuthor || isAdmin;
              const canReport = Boolean(user) && !isAuthor;
              const isReportingThis = reportingCommentId === comment.id;

              return (
                <article
                  key={comment.id}
                  className="rounded-2xl border border-surface-border bg-canvas/50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <Link
                      to={`/artist/${comment.authorId}`}
                      className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-surface-border bg-surface-elevated"
                    >
                      {comment.authorPhotoURL ? (
                        <img
                          src={comment.authorPhotoURL}
                          alt={comment.authorName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-ink-muted">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/artist/${comment.authorId}`}
                            className="text-xs font-bold text-ink-primary hover:text-accent-violet"
                          >
                            {comment.authorName || 'Artist'}
                          </Link>
                          {isArtworkArtist && (
                            <span className="rounded bg-accent-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent-gold">
                              Artist
                            </span>
                          )}
                          <span className="text-[11px] text-ink-muted">
                            {formatCommentTime(comment.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {canReport && (
                            <button
                              type="button"
                              onClick={() => {
                                setReportingCommentId(isReportingThis ? null : comment.id);
                                setReportReason('');
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted transition hover:text-amber-300"
                            >
                              <Flag className="h-3 w-3" />
                              Report
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setCommentToDelete(comment)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted transition hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                        {comment.text}
                      </p>

                      {isReportingThis && (
                        <form
                          onSubmit={(e) => handleReportSubmit(e, comment)}
                          className="mt-3 space-y-2.5 border-t border-surface-border pt-3"
                        >
                          <label className="block text-[11px] font-semibold text-ink-primary">
                            Why are you reporting this comment?
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={400}
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            placeholder="e.g., Spam, harassment, or offensive language..."
                            className="input-field py-2 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setReportingCommentId(null)}
                              className="btn-secondary py-1 text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={submittingReport}
                              className="rounded-xl bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {submittingReport ? 'Reporting...' : 'Submit Report'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={Boolean(commentToDelete)}
        title="Delete Comment?"
        message="This comment will be permanently removed."
        confirmLabel="Delete Comment"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setCommentToDelete(null)}
      />
    </section>
  );
}
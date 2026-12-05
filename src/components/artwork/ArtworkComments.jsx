import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CornerDownRight,
  Flag,
  Loader2,
  MessageSquare,
  Reply,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  addArtworkComment,
  deleteArtworkComment,
  getArtworkComments,
} from '../../services/commentService';
import { submitCommentReport } from '../../services/reportService';
import { awardUserXp } from '../../services/gamificationService';
import { getAvatarUrl } from '../../utils/cloudinaryOptimize';

const QUICK_CRITIQUE_CHIPS = [
  { label: 'Clean Lineart', text: 'Super clean lineart and confident strokes!' },
  { label: 'Insane Lighting', text: 'Insane lighting and depth — really draws the eye in.' },
  { label: 'Great Palette', text: 'Love the color palette and mood on this piece!' },
  { label: 'Incredible Detail', text: 'The textures and fine details here are next level.' },
  { label: 'Pure Storytelling', text: 'Great composition — this frame tells a whole story.' },
];

function formatCommentDate(timestamp) {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  return new Date(ts).getTime() || 0;
}

export default function ArtworkComments({ artwork }) {
  const { user, userProfile, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);

  // Threaded Reply state: { threadId, replyToAuthorId, replyToAuthorName }
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [postingReply, setPostingReply] = useState(false);

  // Delete & Report state
  const [deletingId, setDeletingId] = useState('');
  const [reportingComment, setReportingComment] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    getArtworkComments(artwork.id)
      .then((list) => {
        if (active) setComments(list);
      })
      .catch((err) => {
        console.error('Failed to load comments:', err);
        if (active) setComments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [artwork.id]);

  // Organize comments into top-level threads + chronological replies
  const { topLevelComments, repliesByParent } = useMemo(() => {
    const idSet = new Set(comments.map((c) => c.id));
    const topLevel = [];
    const replyMap = new Map();

    for (const item of comments) {
      if (item.parentId && idSet.has(item.parentId)) {
        const list = replyMap.get(item.parentId) || [];
        list.push(item);
        replyMap.set(item.parentId, list);
      } else {
        topLevel.push(item);
      }
    }

    // Sort replies oldest -> newest so conversations read naturally
    replyMap.forEach((list, parentId) => {
      list.sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
      replyMap.set(parentId, list);
    });

    return { topLevelComments: topLevel, repliesByParent: replyMap };
  }, [comments]);

  const handleChipClick = (chipText) => {
    setText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chipText;
      if (trimmed.includes(chipText)) return prev;
      return `${trimmed} ${chipText}`.slice(0, 500);
    });
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info('Please log in to leave feedback.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setPosting(true);
    try {
      const created = await addArtworkComment({
        artwork,
        user,
        userProfile,
        text,
      });
      setComments((prev) => [created, ...prev]);
      setText('');
      awardUserXp(user.uid, 'COMMENT').catch(() => {});
      toast.success('Comment posted! (+10 XP)');
    } catch (err) {
      toast.error(err?.message || 'Could not post comment.');
    } finally {
      setPosting(false);
    }
  };

  const openReplyBox = (threadId, targetComment) => {
    if (!user) {
      toast.info('Log in to reply to comments.');
      navigate('/login', { state: { from: location } });
      return;
    }
    setReplyTarget({
      threadId,
      replyToAuthorId: targetComment.authorId,
      replyToAuthorName: targetComment.authorName || 'Artist',
    });
    setReplyText('');
  };

  const handlePostReply = async (e) => {
    e.preventDefault();
    if (!replyTarget || !user) return;

    setPostingReply(true);
    try {
      const created = await addArtworkComment({
        artwork,
        user,
        userProfile,
        text: replyText,
        parentId: replyTarget.threadId,
        replyToAuthorId: replyTarget.replyToAuthorId,
        replyToAuthorName: replyTarget.replyToAuthorName,
      });
      setComments((prev) => [...prev, created]);
      setReplyTarget(null);
      setReplyText('');
      awardUserXp(user.uid, 'COMMENT').catch(() => {});
      toast.success('Reply posted! (+10 XP)');
    } catch (err) {
      toast.error(err?.message || 'Could not post reply.');
    } finally {
      setPostingReply(false);
    }
  };

  const handleDelete = async (commentId) => {
    setDeletingId(commentId);
    try {
      await deleteArtworkComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.info('Comment deleted.');
    } catch (err) {
      toast.error(err?.message || 'Could not delete comment.');
    } finally {
      setDeletingId('');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportingComment || !user) return;

    setSubmittingReport(true);
    try {
      await submitCommentReport({
        reporterId: user.uid,
        artworkId: artwork.id,
        artworkTitle: artwork.title,
        commentId: reportingComment.id,
        commentText: reportingComment.text,
        commentAuthorName: reportingComment.authorName || 'User',
        reason: reportReason,
      });
      toast.success('Comment reported for moderator review.');
      setReportingComment(null);
      setReportReason('');
    } catch (err) {
      toast.error(err?.message || 'Could not submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const renderCommentCard = (comment, threadId, isReply = false) => {
    const canDelete = Boolean(user && (user.uid === comment.authorId || isAdmin));
    const canReport = Boolean(user && user.uid !== comment.authorId);
    const isCreator = comment.authorId === artwork.artistId;
    const authorPath = comment.authorUsername
      ? `/@${comment.authorUsername}`
      : `/artist/${comment.authorId}`;
    const avatarSrc = getAvatarUrl(comment.authorPhotoURL, 96);

    return (
      <div
        key={comment.id}
        className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
          isReply
            ? 'border-white/10 bg-[#0D0B18]/75'
            : 'border-white/10 bg-surface/75'
        }`}
      >
        <Link
          to={authorPath}
          className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15 bg-surface-elevated"
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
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
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to={authorPath}
                className="font-bold text-white hover:text-accent-violet"
              >
                {comment.authorName || 'Artist'}
              </Link>
              {isCreator && (
                <span className="rounded-full bg-accent-gold/15 px-2 py-0.5 text-[10px] font-bold text-accent-gold">
                  Creator
                </span>
              )}
              {isReply && comment.replyToAuthorName && (
                <span className="inline-flex items-center gap-1 text-[11px] text-accent-violet">
                  <CornerDownRight className="h-3 w-3" />
                  @{comment.replyToAuthorName}
                </span>
              )}
              <span className="text-[11px] text-ink-muted">
                &bull; {formatCommentDate(comment.createdAt)}
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-[11px]">
              <button
                type="button"
                onClick={() => openReplyBox(threadId, comment)}
                className="inline-flex items-center gap-1 font-semibold text-ink-secondary transition hover:text-accent-violet"
              >
                <Reply className="h-3 w-3" />
                Reply
              </button>

              {canReport && (
                <button
                  type="button"
                  onClick={() => {
                    setReportingComment(comment);
                    setReportReason('');
                  }}
                  className="inline-flex items-center gap-1 text-ink-muted transition hover:text-rose-400"
                  title="Report comment"
                >
                  <Flag className="h-3 w-3" />
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  disabled={deletingId === comment.id}
                  onClick={() => handleDelete(comment.id)}
                  className="inline-flex items-center gap-1 text-ink-muted transition hover:text-rose-400 disabled:opacity-40"
                  title="Delete comment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
            {comment.text}
          </p>
        </div>
      </div>
    );
  };

  return (
    <section className="mt-14" aria-labelledby="comments-heading">
      <div className="glass-panel border-white/10 p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="comments-heading"
            className="flex items-center gap-2.5 font-display text-xl font-extrabold text-white"
          >
            <MessageSquare className="h-5 w-5 text-accent-violet" />
            Community Critique &amp; Comments ({comments.length})
          </h2>
          <span className="text-xs text-ink-muted">Constructive, artist-friendly feedback</span>
        </div>

        {/* New Comment Composer + Quick Critique Chips */}
        {user ? (
          <form onSubmit={handlePostComment} className="mb-8 space-y-3" noValidate>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
                <Sparkles className="h-3 w-3 text-accent-gold" />
                Quick Praise:
              </span>
              {QUICK_CRITIQUE_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={posting}
                  onClick={() => handleChipClick(chip.text)}
                  className="rounded-full border border-accent-violet/30 bg-accent-violet/10 px-3 py-1 text-[11px] font-semibold text-purple-200 transition hover:border-accent-gold/50 hover:bg-accent-gold/15 hover:text-accent-gold"
                >
                  + {chip.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              required
              maxLength={500}
              disabled={posting}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share what stood out to you — brushwork, composition, lighting, or mood..."
              className="input-field resize-y"
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-ink-muted">{text.length}/500</span>
              <button
                type="submit"
                disabled={posting || text.trim().length < 2}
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
        ) : (
          <div className="mb-8 rounded-2xl border border-white/10 bg-[#0D0B18]/75 p-4 text-center text-xs text-ink-secondary">
            <Link to="/login" className="font-bold text-accent-violet hover:text-accent-gold">
              Log in
            </Link>{' '}
            to appreciate this artwork, use quick critique chips, or join the discussion.
          </div>
        )}

        {/* Inline Report Box */}
        {reportingComment && (
          <form
            onSubmit={handleReportSubmit}
            className="mb-6 space-y-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-rose-200">
                Report comment by {reportingComment.authorName}
              </p>
              <button
                type="button"
                onClick={() => setReportingComment(null)}
                className="text-rose-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={2}
              required
              maxLength={400}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Briefly describe why this comment violates community guidelines..."
              className="input-field text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingComment(null)}
                className="btn-secondary py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReport || reportReason.trim().length < 3}
                className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {submittingReport ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}

        {/* Threaded Comments List */}
        {loading ? (
          <div className="py-8 text-center text-xs text-ink-muted">Loading comments...</div>
        ) : topLevelComments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-xs text-ink-muted">
            No comments yet. Be the first to encourage this artist!
          </div>
        ) : (
          <div className="space-y-4">
            {topLevelComments.map((thread) => {
              const replies = repliesByParent.get(thread.id) || [];
              const isReplyingHere = replyTarget?.threadId === thread.id;

              return (
                <div key={thread.id} className="space-y-2.5">
                  {renderCommentCard(thread, thread.id, false)}

                  {/* Nested Replies */}
                  {(replies.length > 0 || isReplyingHere) && (
                    <div className="ml-5 space-y-2.5 border-l-2 border-accent-violet/30 pl-4 sm:ml-8 sm:pl-5">
                      {replies.map((reply) => renderCommentCard(reply, thread.id, true))}

                      {isReplyingHere && (
                        <form
                          onSubmit={handlePostReply}
                          className="rounded-2xl border border-accent-violet/40 bg-accent-violet/5 p-3.5"
                          noValidate
                        >
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-purple-200">
                              Replying to{' '}
                              <strong className="text-accent-gold">
                                {replyTarget.replyToAuthorName}
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setReplyTarget(null)}
                              className="text-ink-muted hover:text-white"
                              aria-label="Cancel reply"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            required
                            autoFocus
                            maxLength={500}
                            disabled={postingReply}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Write a reply to ${replyTarget.replyToAuthorName}...`}
                            className="input-field resize-y text-xs"
                          />

                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="text-[11px] text-ink-muted">
                              {replyText.length}/500
                            </span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={postingReply}
                                onClick={() => setReplyTarget(null)}
                                className="btn-secondary py-1.5 text-xs"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={postingReply || replyText.trim().length < 2}
                                className="btn-primary py-1.5 text-xs"
                              >
                                {postingReply ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Send className="h-3.5 w-3.5" />
                                )}
                                Reply
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
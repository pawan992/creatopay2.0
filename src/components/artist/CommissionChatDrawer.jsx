import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  ImagePlus,
  Loader2,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  sendCommissionMessage,
  subscribeToCommissionMessages,
} from '../../services/commissionChatService';
import {
  uploadToCloudinary,
  validateImageFile,
} from '../../services/cloudinaryService';
import { getThumbnailUrl } from '../../utils/cloudinaryOptimize';

function formatMessageTime(timestamp) {
  if (!timestamp) return 'Sending...';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function CommissionChatDrawer({ isOpen, inquiry, onClose }) {
  const { user, userProfile } = useAuth();
  const toast = useToast();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !inquiry?.id) return undefined;

    setLoading(true);
    const unsubscribe = subscribeToCommissionMessages(
      inquiry.id,
      (list) => {
        setMessages(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
        toast.error('Could not load chat messages.');
      }
    );

    return () => unsubscribe();
  }, [isOpen, inquiry?.id, toast]);

  useEffect(() => {
    if (isOpen && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview('');
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  if (!isOpen || !inquiry) return null;

  const isArtist = user?.uid === inquiry.artistId;
  const chatPartnerName = isArtist ? inquiry.senderName : inquiry.artistName || 'Artist';

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;

    const validationErr = validateImageFile(selected);
    if (validationErr) {
      toast.error(validationErr);
      return;
    }
    setImageFile(selected);
  };

  const clearAttachment = () => {
    setImageFile(null);
    setImagePreview('');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !imageFile) || sending || !user) return;

    const draftText = text;
    const draftFile = imageFile;

    setSending(true);
    try {
      let uploadedImageUrl = '';

      if (draftFile) {
        const uploaded = await uploadToCloudinary(draftFile, {
          folder: 'sketchstartup/commission-chat',
        });
        uploadedImageUrl = uploaded?.imageUrl || '';
        if (!uploadedImageUrl) {
          throw new Error('Image upload failed. Please try again.');
        }
      }

      await sendCommissionMessage({
        inquiry,
        senderUid: user.uid,
        senderName: userProfile?.displayName || user.displayName || 'Artist',
        text: draftText,
        imageUrl: uploadedImageUrl,
      });

      setText('');
      clearAttachment();
    } catch (err) {
      toast.error(err?.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0B0915] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 truncate font-display text-base font-bold text-white">
              <MessageSquare className="h-4 w-4 shrink-0 text-accent-gold" />
              Chat with {chatPartnerName}
            </h3>
            <p className="mt-0.5 truncate text-xs text-ink-secondary">
              Budget: <span className="font-semibold text-accent-violet">{inquiry.budget}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-ink-muted transition hover:bg-white/5 hover:text-white"
            aria-label="Close chat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pinned Project Brief */}
        <div className="border-b border-white/10 bg-white/[0.03] px-5 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent-gold">
            <Briefcase className="h-3 w-3" />
            Original Brief
          </p>
          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
            {inquiry.projectDetails}
          </p>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex h-full items-center justify-center text-xs text-ink-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent-violet" />
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="mb-2 h-7 w-7 text-ink-muted" />
              <p className="text-sm font-semibold text-white">Start the conversation</p>
              <p className="mt-1 max-w-xs text-xs text-ink-muted">
                Share reference images, WIP previews, or pricing details directly here.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const mine = msg.senderUid === user?.uid;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      mine
                        ? 'rounded-br-sm bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white'
                        : 'rounded-bl-sm border border-white/10 bg-white/[0.06] text-ink-primary'
                    }`}
                  >
                    {!mine && (
                      <p className="mb-1 text-[10px] font-bold text-accent-gold">
                        {msg.senderName}
                      </p>
                    )}

                    {msg.imageUrl && (
                      <a
                        href={msg.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mb-1.5 block overflow-hidden rounded-xl border border-white/15 bg-black/30"
                        title="Open full-size image"
                      >
                        <img
                          src={getThumbnailUrl(msg.imageUrl, 600)}
                          alt="Chat attachment"
                          loading="lazy"
                          className="max-h-56 w-full object-cover transition hover:opacity-95"
                        />
                      </a>
                    )}

                    {msg.text && (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-ink-muted">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Selected Image Preview Strip */}
        {imagePreview && (
          <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#120F24] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={imagePreview}
                alt="Attachment preview"
                className="h-12 w-12 shrink-0 rounded-lg border border-accent-violet/50 object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {imageFile?.name || 'Reference image'}
                </p>
                <p className="text-[11px] text-ink-muted">Ready to send</p>
              </div>
            </div>
            <button
              type="button"
              disabled={sending}
              onClick={clearAttachment}
              className="rounded-lg p-1.5 text-ink-muted transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              aria-label="Remove image attachment"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Message Input Bar */}
        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-white/10 bg-[#0E0C1A] p-4"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={sending}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-ink-secondary transition hover:border-accent-violet/60 hover:text-accent-gold disabled:opacity-50"
            aria-label="Attach reference or WIP image"
            title="Attach image"
          >
            <ImagePlus className="h-4 w-4" />
          </button>

          <input
            type="text"
            maxLength={1000}
            disabled={sending}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={imageFile ? 'Add a caption (optional)...' : 'Write a message...'}
            className="input-field flex-1 py-2.5 text-sm"
          />

          <button
            type="submit"
            disabled={sending || (!text.trim() && !imageFile)}
            className="btn-primary shrink-0 px-4 py-2.5 text-xs"
            aria-label="Send message"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
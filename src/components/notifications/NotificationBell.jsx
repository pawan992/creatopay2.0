import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  Briefcase,
  CheckCheck,
  CheckCircle2,
  Crown,
  Heart,
  MessageSquare,
  Reply,
  Trophy,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATION_TYPES,
  subscribeToUserNotifications,
} from '../../services/notificationService';
import { syncAppBadge } from '../../services/pushService';

function formatRelativeTime(timestamp) {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getTypeIcon(type) {
  switch (type) {
    case NOTIFICATION_TYPES.VOTE:
      return <Heart className="h-4 w-4 text-accent-violet" />;
    case NOTIFICATION_TYPES.COMMENT:
      return <MessageSquare className="h-4 w-4 text-sky-400" />;
    case NOTIFICATION_TYPES.COMMENT_REPLY:
      return <Reply className="h-4 w-4 text-accent-violet" />;
    case NOTIFICATION_TYPES.FOLLOW:
      return <UserPlus className="h-4 w-4 text-emerald-400" />;
    case NOTIFICATION_TYPES.ARTWORK_APPROVED:
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    case NOTIFICATION_TYPES.ARTWORK_REJECTED:
      return <XCircle className="h-4 w-4 text-rose-400" />;
    case NOTIFICATION_TYPES.CHALLENGE_UPDATE:
      return <Trophy className="h-4 w-4 text-accent-gold" />;
    case NOTIFICATION_TYPES.COMMISSION_INQUIRY:
      return <Briefcase className="h-4 w-4 text-accent-gold" />;
    case NOTIFICATION_TYPES.ARTIST_SPOTLIGHT:
      return <Crown className="h-4 w-4 text-accent-gold" />;
    case NOTIFICATION_TYPES.CERTIFICATE_ISSUED:
      return <Award className="h-4 w-4 text-emerald-400" />;
    default:
      return <Bell className="h-4 w-4 text-accent-violet" />;
  }
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      syncAppBadge(0);
      return;
    }
    const unsubscribe = subscribeToUserNotifications(user.uid, setNotifications, 30);
    return () => unsubscribe();
  }, [user?.uid]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Keep installed PWA App Icon Badge in sync with live unread count
  useEffect(() => {
    if (!user?.uid) {
      syncAppBadge(0);
      return;
    }
    syncAppBadge(unreadCount);
  }, [user?.uid, unreadCount]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!user) return null;

  const recentItems = notifications.slice(0, 6);

  const handleOpenNotification = async (item) => {
    setOpen(false);
    if (!item.read) {
      markNotificationRead(item.id).catch(() => {});
    }
    navigate(item.link || '/notifications');
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead(notifications).catch(() => {});
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative rounded-full p-2 transition ${
          open
            ? 'bg-accent-violet/20 text-accent-violet'
            : 'text-ink-secondary hover:bg-white/5 hover:text-white'
        }`}
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-accent-violet px-1 text-[10px] font-bold text-white ring-2 ring-canvas">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="glass-panel absolute right-0 mt-2 w-80 overflow-hidden border-white/15 shadow-2xl sm:w-96">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Notifications {unreadCount > 0 && `(${unreadCount})`}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent-violet hover:text-accent-gold"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 divide-y divide-white/10 overflow-y-auto">
            {recentItems.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto mb-2 h-6 w-6 text-ink-muted" />
                <p className="text-xs font-medium text-ink-secondary">No notifications yet</p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Followers, replies, votes, certificates, and challenge updates appear here.
                </p>
              </div>
            ) : (
              recentItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-white/5 ${
                    !item.read ? 'bg-accent-violet/10' : ''
                  }`}
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-canvas">
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-white">
                        {item.title}
                      </p>
                      {!item.read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-accent-violet" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[10px] text-ink-muted">
                      {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-white/10 bg-[#0D0B18]/80 px-4 py-2.5 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-accent-violet hover:text-accent-gold"
            >
              View All &amp; Push Settings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
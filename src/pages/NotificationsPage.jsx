import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  Briefcase,
  Check,
  CheckCheck,
  CheckCircle2,
  Crown,
  Heart,
  MessageSquare,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATION_TYPES,
  subscribeToUserNotifications,
} from '../services/notificationService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'commissions', label: 'Commissions' },
  { id: 'engagement', label: 'Votes & Comments' },
  { id: 'moderation', label: 'Submissions' },
  { id: 'challenges', label: 'Challenges & Awards' },
];

function formatDateTime(timestamp) {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getNotificationBadge(type) {
  switch (type) {
    case NOTIFICATION_TYPES.VOTE:
      return {
        icon: <Heart className="h-4 w-4 text-accent-violet" />,
        label: 'Vote',
      };
    case NOTIFICATION_TYPES.COMMENT:
      return {
        icon: <MessageSquare className="h-4 w-4 text-sky-400" />,
        label: 'Comment',
      };
    case NOTIFICATION_TYPES.ARTWORK_APPROVED:
      return {
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
        label: 'Approved',
      };
    case NOTIFICATION_TYPES.ARTWORK_REJECTED:
      return {
        icon: <XCircle className="h-4 w-4 text-rose-400" />,
        label: 'Rejected',
      };
    case NOTIFICATION_TYPES.CHALLENGE_UPDATE:
      return {
        icon: <Trophy className="h-4 w-4 text-accent-gold" />,
        label: 'Challenge',
      };
    case NOTIFICATION_TYPES.COMMISSION_INQUIRY:
      return {
        icon: <Briefcase className="h-4 w-4 text-accent-gold" />,
        label: 'Commission',
      };
    case NOTIFICATION_TYPES.ARTIST_SPOTLIGHT:
      return {
        icon: <Crown className="h-4 w-4 text-accent-gold" />,
        label: 'Spotlight',
      };
    case NOTIFICATION_TYPES.CERTIFICATE_ISSUED:
      return {
        icon: <Award className="h-4 w-4 text-emerald-400" />,
        label: 'Certificate',
      };
    default:
      return {
        icon: <Bell className="h-4 w-4 text-accent-violet" />,
        label: 'Update',
      };
  }
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);
    const unsubscribe = subscribeToUserNotifications(
      user.uid,
      (items) => {
        setNotifications(items);
        setLoading(false);
      },
      60
    );
    return () => unsubscribe();
  }, [user?.uid]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case 'unread':
        return notifications.filter((n) => !n.read);
      case 'commissions':
        return notifications.filter((n) => n.type === NOTIFICATION_TYPES.COMMISSION_INQUIRY);
      case 'engagement':
        return notifications.filter(
          (n) =>
            n.type === NOTIFICATION_TYPES.VOTE || n.type === NOTIFICATION_TYPES.COMMENT
        );
      case 'moderation':
        return notifications.filter(
          (n) =>
            n.type === NOTIFICATION_TYPES.ARTWORK_APPROVED ||
            n.type === NOTIFICATION_TYPES.ARTWORK_REJECTED
        );
      case 'challenges':
        return notifications.filter(
          (n) =>
            n.type === NOTIFICATION_TYPES.CHALLENGE_UPDATE ||
            n.type === NOTIFICATION_TYPES.ARTIST_SPOTLIGHT ||
            n.type === NOTIFICATION_TYPES.CERTIFICATE_ISSUED
        );
      default:
        return notifications;
    }
  }, [notifications, activeFilter]);

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(notifications);
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Could not mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenItem = async (item) => {
    if (!item.read) {
      await markNotificationRead(item.id).catch(() => {});
    }
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteNotification(id);
      toast.info('Notification removed.');
    } catch {
      toast.error('Failed to delete notification.');
    }
  };

  const handleMarkSingleRead = async (e, id) => {
    e.stopPropagation();
    try {
      await markNotificationRead(id);
    } catch {
      toast.error('Failed to update notification.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent-violet">
            <Bell className="h-3.5 w-3.5" />
            Notification Center
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-ink-primary sm:text-4xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Stay updated on votes, comments, certificates, commissions, spotlights, and challenges.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={markingAll}
            onClick={handleMarkAllRead}
            className="btn-secondary py-2 text-xs"
          >
            <CheckCheck className="h-4 w-4 text-accent-violet" />
            {markingAll ? 'Updating...' : `Mark All Read (${unreadCount})`}
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              activeFilter === tab.id
                ? 'bg-accent-violet text-white shadow-glow'
                : 'border border-surface-border bg-surface text-ink-secondary hover:border-accent-violet/50 hover:text-ink-primary'
            }`}
          >
            {tab.label}
            {tab.id === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your notifications..." />
      ) : filteredNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={activeFilter === 'unread' ? 'You are all caught up!' : 'No notifications here'}
          description="When someone votes, comments, sends a commission brief, or when certificates and challenges update, you will see them here."
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((item) => {
            const badge = getNotificationBadge(item.type);
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenItem(item);
                  }
                }}
                className={`card-surface flex cursor-pointer items-start gap-4 p-4 transition hover:border-accent-violet/50 sm:p-5 ${
                  !item.read ? 'border-accent-violet/40 bg-accent-violet/5' : ''
                }`}
              >
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-surface-border bg-canvas">
                  {badge.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-surface-elevated px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">
                      {badge.label}
                    </span>
                    <h2 className="text-sm font-bold text-ink-primary">{item.title}</h2>
                    {!item.read && (
                      <span className="h-2 w-2 rounded-full bg-accent-violet" aria-label="Unread" />
                    )}
                  </div>

                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    {item.message}
                  </p>

                  <p className="mt-2 text-xs text-ink-muted">{formatDateTime(item.createdAt)}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {!item.read && (
                    <button
                      type="button"
                      onClick={(e) => handleMarkSingleRead(e, item.id)}
                      className="rounded-lg p-2 text-ink-muted transition hover:bg-surface-elevated hover:text-emerald-400"
                      title="Mark as read"
                      aria-label="Mark as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, item.id)}
                    className="rounded-lg p-2 text-ink-muted transition hover:bg-surface-elevated hover:text-rose-400"
                    title="Delete notification"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
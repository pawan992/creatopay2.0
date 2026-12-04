import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BellOff,
  BellRing,
  Briefcase,
  Check,
  CheckCheck,
  CheckCircle2,
  Crown,
  Heart,
  Loader2,
  MessageSquare,
  Reply,
  Send,
  Smartphone,
  Trash2,
  Trophy,
  UserPlus,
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
import {
  getPushSubscriptionStatus,
  isIosBrowserNotStandalone,
  subscribeToPushNotifications,
  syncAppBadge,
  triggerBackgroundPush,
  unsubscribeFromPushNotifications,
} from '../services/pushService';
import usePageMeta from '../hooks/usePageMeta';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'engagement', label: 'Followers, Votes & Replies' },
  { id: 'commissions', label: 'Commissions' },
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
    case NOTIFICATION_TYPES.COMMENT_REPLY:
      return {
        icon: <Reply className="h-4 w-4 text-accent-violet" />,
        label: 'Reply',
      };
    case NOTIFICATION_TYPES.FOLLOW:
      return {
        icon: <UserPlus className="h-4 w-4 text-emerald-400" />,
        label: 'Follower',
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
  usePageMeta({
    title: 'Notifications',
    description:
      'View your SketchStartup followers, replies, votes, certificates, and manage device push notifications.',
    noIndex: true,
  });

  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [markingAll, setMarkingAll] = useState(false);

  // Device Push Notifications & App Icon Badge state
  const [pushStatus, setPushStatus] = useState({
    supported: true,
    permission: 'default',
    subscribed: false,
  });
  const [pushBusy, setPushBusy] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const needsIosInstall = isIosBrowserNotStandalone();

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

  useEffect(() => {
    let active = true;
    getPushSubscriptionStatus().then((status) => {
      if (active) setPushStatus(status);
    });
    return () => {
      active = false;
    };
  }, [user?.uid]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  useEffect(() => {
    syncAppBadge(unreadCount);
  }, [unreadCount]);

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case 'unread':
        return notifications.filter((n) => !n.read);
      case 'commissions':
        return notifications.filter((n) => n.type === NOTIFICATION_TYPES.COMMISSION_INQUIRY);
      case 'engagement':
        return notifications.filter(
          (n) =>
            n.type === NOTIFICATION_TYPES.VOTE ||
            n.type === NOTIFICATION_TYPES.COMMENT ||
            n.type === NOTIFICATION_TYPES.COMMENT_REPLY ||
            n.type === NOTIFICATION_TYPES.FOLLOW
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

  const handleEnablePush = async () => {
    if (!user?.uid) return;
    setPushBusy(true);
    try {
      await subscribeToPushNotifications(user.uid);
      const next = await getPushSubscriptionStatus();
      setPushStatus(next);
      toast.success('Push alerts & app icon badge enabled on this device!');
    } catch (err) {
      toast.error(err?.message || 'Could not enable push notifications.');
      const next = await getPushSubscriptionStatus();
      setPushStatus(next);
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    if (!user?.uid) return;
    setPushBusy(true);
    try {
      await unsubscribeFromPushNotifications(user.uid);
      const next = await getPushSubscriptionStatus();
      setPushStatus(next);
      toast.info('Push alerts turned off for this device.');
    } catch (err) {
      toast.error(err?.message || 'Could not disable push notifications.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendTestPush = async () => {
    if (!user?.uid) return;
    setSendingTest(true);
    try {
      const result = await triggerBackgroundPush({
        recipientId: user.uid,
        title: 'SketchStartup Push Active!',
        message:
          'You will now get instant alerts and app icon badges for follows, comments, and challenge wins.',
        link: '/notifications',
        tag: 'sketchstartup-test',
        isTest: true,
      });

      if (result?.sent > 0) {
        toast.success('Test notification sent! Check your device bar & app icon badge.');
      } else if (result?.error) {
        toast.error(result.error);
      } else {
        toast.info(
          'Push test works on your live Netlify domain after setting VAPID & Firebase Admin keys.'
        );
      }
    } catch {
      toast.error('Could not reach the push server.');
    } finally {
      setSendingTest(false);
    }
  };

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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent-violet">
            <Bell className="h-3.5 w-3.5" />
            Notification Center
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Stay updated on new followers, comment replies, votes, certificates, commissions, and
            challenges.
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

      {/* Device Push Notifications & App Icon Badge Control Card */}
      <div className="glass-panel mb-8 border-accent-violet/35 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                pushStatus.subscribed
                  ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40'
                  : 'bg-accent-violet/20 text-accent-violet ring-accent-violet/40'
              }`}
            >
              {pushStatus.subscribed ? (
                <BellRing className="h-5 w-5" />
              ) : (
                <Smartphone className="h-5 w-5" />
              )}
            </span>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white">
                  Instant Push Alerts &amp; App Icon Badge
                </h2>
                {pushStatus.subscribed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Active on this device
                  </span>
                )}
              </div>

              {needsIosInstall ? (
                <p className="mt-1 text-xs leading-relaxed text-amber-300">
                  On iPhone/iPad, tap <strong>Share &rarr; Add to Home Screen</strong> first, then
                  open the installed SketchStartup app to enable push alerts &amp; icon badges.
                </p>
              ) : !pushStatus.supported ? (
                <p className="mt-1 text-xs text-ink-muted">
                  Background push alerts are not supported in this browser. Try Chrome, Edge, or the
                  installed app.
                </p>
              ) : pushStatus.permission === 'denied' ? (
                <p className="mt-1 text-xs text-rose-300">
                  Notifications are blocked in your browser settings. Allow notifications for this
                  site and refresh to enable them.
                </p>
              ) : (
                <p className="mt-1 text-xs text-ink-secondary">
                  Get lock-screen alerts &amp; app icon badges for follows, comments, replies, and
                  challenge wins — even when the app is closed.
                </p>
              )}
            </div>
          </div>

          {!needsIosInstall && pushStatus.supported && pushStatus.permission !== 'denied' && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {pushStatus.subscribed ? (
                <>
                  <button
                    type="button"
                    disabled={sendingTest || pushBusy}
                    onClick={handleSendTestPush}
                    className="btn-secondary py-2 text-xs"
                  >
                    {sendingTest ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5 text-accent-gold" />
                    )}
                    {sendingTest ? 'Sending...' : 'Test Alert'}
                  </button>

                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleDisablePush}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <BellOff className="h-3.5 w-3.5" />
                    Disable
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={handleEnablePush}
                  className="btn-primary py-2 text-xs"
                >
                  {pushBusy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Enabling...
                    </>
                  ) : (
                    <>
                      <BellRing className="h-3.5 w-3.5" />
                      Enable Push Alerts
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              activeFilter === tab.id
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                : 'border border-white/10 bg-white/5 text-ink-secondary hover:border-accent-violet/50 hover:text-white'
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
          description="When someone follows you, replies to your comment, votes, or when challenges update, you will see them here."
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
                className={`card-surface flex cursor-pointer items-start gap-4 border-white/10 p-4 transition hover:border-accent-violet/50 sm:p-5 ${
                  !item.read ? 'border-accent-violet/40 bg-accent-violet/10' : ''
                }`}
              >
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-canvas">
                  {badge.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">
                      {badge.label}
                    </span>
                    <h2 className="text-sm font-bold text-white">{item.title}</h2>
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
                      className="rounded-lg p-2 text-ink-muted transition hover:bg-white/5 hover:text-emerald-400"
                      title="Mark as read"
                      aria-label="Mark as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, item.id)}
                    className="rounded-lg p-2 text-ink-muted transition hover:bg-white/5 hover:text-rose-400"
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
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  ExternalLink,
  Flag,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquare,
  Paintbrush,
  PenTool,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ARTWORK_STATUS, CHALLENGE_STATUS } from '../constants/appConfig';
import {
  createChallengeAdmin,
  deleteArtworkAdmin,
  deleteChallengeAdmin,
  deleteCommentAdmin,
  fetchAdminOverview,
  fetchAllUsersAdmin,
  fetchArtworksByStatus,
  fetchRecentCommentsAdmin,
  fetchReportsAdmin,
  moderateArtworkStatus,
  resolveReportAdmin,
  toggleUserDisabledAdmin,
  toggleUserVerifiedAdmin,
  updateChallengeAdmin,
} from '../services/adminService';
import {
  clearArtistOfTheWeek,
  getArtistOfTheWeek,
  setArtistOfTheWeek,
} from '../services/spotlightService';
import { issueChallengeCertificatesAdmin } from '../services/certificateService';
import { getAllChallenges } from '../services/challengeService';
import { uploadToCloudinary, validateImageFile } from '../services/cloudinaryService';
import { getCardBannerUrl, getThumbnailUrl } from '../utils/cloudinaryOptimize';
import usePageMeta from '../hooks/usePageMeta';
import ArtistSpotlightBanner from '../components/home/ArtistSpotlightBanner';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import ConfirmationModal from '../components/common/ConfirmationModal';
import { STUDIO_EASE } from '../components/visuals/MotionPrimitives';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'moderation', label: 'Submissions', icon: ImageIcon },
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'spotlight', label: 'Spotlight', icon: Crown },
  { id: 'comments', label: 'Comments', icon: MessageSquare },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reports', label: 'Reports', icon: Flag },
];

const EMPTY_CHALLENGE_FORM = {
  title: '',
  description: '',
  rules: '',
  coverImage: '',
  startDate: '',
  endDate: '',
  status: CHALLENGE_STATUS.ACTIVE,
};

function formatDisplayDate(timestamp) {
  if (!timestamp) return '—';
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function toDateInputValue(timestamp) {
  if (!timestamp) return '';
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function AdminDashboardPage() {
  usePageMeta({
    title: 'Admin Dashboard',
    description: 'SketchStartup platform moderation and administration control center.',
    noIndex: true,
  });

  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState({
    totalUsers: 0,
    approvedArtworks: 0,
    pendingSubmissions: 0,
    totalChallenges: 0,
    openReports: 0,
  });
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Moderation state
  const [artworkFilter, setArtworkFilter] = useState(ARTWORK_STATUS.PENDING);
  const [artworks, setArtworks] = useState([]);
  const [loadingArtworks, setLoadingArtworks] = useState(false);

  // Challenges state
  const [challenges, setChallenges] = useState([]);
  const [loadingChallenges, setLoadingChallenges] = useState(false);
  const [showChallengeForm, setShowChallengeForm] = useState(false);
  const [editingChallengeId, setEditingChallengeId] = useState(null);
  const [challengeForm, setChallengeForm] = useState(EMPTY_CHALLENGE_FORM);
  const [coverUploading, setCoverUploading] = useState(false);
  const [savingChallenge, setSavingChallenge] = useState(false);
  const coverInputRef = useRef(null);

  // Spotlight state
  const [currentSpotlight, setCurrentSpotlight] = useState(null);
  const [loadingSpotlight, setLoadingSpotlight] = useState(false);
  const [spotlightArtistId, setSpotlightArtistId] = useState('');
  const [spotlightNote, setSpotlightNote] = useState('');
  const [spotlightArtworkUrl, setSpotlightArtworkUrl] = useState('');
  const [savingSpotlight, setSavingSpotlight] = useState(false);

  // Comments state
  const [commentsList, setCommentsList] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Users state
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Reports state
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);

  // Shared UI state
  const [busyId, setBusyId] = useState('');
  const [tabError, setTabError] = useState('');
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'danger',
    onConfirm: null,
  });

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const stats = await fetchAdminOverview();
      setOverview(stats);
    } catch (err) {
      console.error('Overview load error:', err);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const loadArtworks = useCallback(
    async (overrideStatus = null) => {
      setLoadingArtworks(true);
      setTabError('');
      try {
        const data = await fetchArtworksByStatus(overrideStatus || artworkFilter);
        setArtworks(data);
      } catch (err) {
        console.error('Failed to fetch artworks:', err);
        setTabError('Unable to load artworks. Verify Firestore rules and indexes.');
      } finally {
        setLoadingArtworks(false);
      }
    },
    [artworkFilter]
  );

  const loadChallenges = useCallback(async () => {
    setLoadingChallenges(true);
    setTabError('');
    try {
      const data = await getAllChallenges();
      setChallenges(data);
    } catch (err) {
      console.error('Failed to fetch challenges:', err);
      setTabError('Unable to load challenges.');
    } finally {
      setLoadingChallenges(false);
    }
  }, []);

  const loadComments = useCallback(async () => {
    setLoadingComments(true);
    setTabError('');
    try {
      const data = await fetchRecentCommentsAdmin();
      setCommentsList(data);
    } catch (err) {
      console.error('Failed to fetch comments:', err);
      setTabError('Unable to load comments.');
    } finally {
      setLoadingComments(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setTabError('');
    try {
      const data = await fetchAllUsersAdmin();
      setUsersList(data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setTabError('Unable to load registered users.');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const loadSpotlight = useCallback(async () => {
    setLoadingSpotlight(true);
    setTabError('');
    try {
      const [spotData, allUsers] = await Promise.all([
        getArtistOfTheWeek().catch(() => null),
        fetchAllUsersAdmin(),
      ]);
      setCurrentSpotlight(spotData);
      setUsersList(allUsers);
      if (spotData) {
        setSpotlightArtistId(spotData.artistId || '');
        setSpotlightNote(spotData.note || '');
        setSpotlightArtworkUrl(spotData.featuredArtworkUrl || '');
      }
    } catch (err) {
      console.error('Failed to load spotlight data:', err);
      setTabError('Unable to load Artist of the Week settings.');
    } finally {
      setLoadingSpotlight(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    setTabError('');
    try {
      const data = await fetchReportsAdmin();
      setReports(data);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
      setTabError('Unable to load reports.');
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'overview') {
      loadArtworks(ARTWORK_STATUS.PENDING);
      loadChallenges();
    }
    if (activeTab === 'moderation') loadArtworks();
    if (activeTab === 'challenges') loadChallenges();
    if (activeTab === 'spotlight') loadSpotlight();
    if (activeTab === 'comments') loadComments();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'reports') loadReports();
  }, [
    activeTab,
    loadArtworks,
    loadChallenges,
    loadSpotlight,
    loadComments,
    loadUsers,
    loadReports,
  ]);

  const activeChallengeCard = useMemo(() => {
    return (
      challenges.find((c) => c.status === CHALLENGE_STATUS.ACTIVE) ||
      challenges[0] ||
      null
    );
  }, [challenges]);

  const closeModal = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  };

  const handleAdminLogout = async () => {
    try {
      await logout();
      toast.info('Logged out from Admin Dashboard.');
      navigate('/');
    } catch {
      toast.error('Failed to log out.');
    }
  };

  // --- Moderation Actions ---
  const handleModerate = async (artworkId, nextStatus) => {
    setBusyId(artworkId);
    try {
      await moderateArtworkStatus(artworkId, nextStatus);
      toast.success(`Artwork marked as ${nextStatus}.`);
      await Promise.all([
        loadArtworks(activeTab === 'overview' ? ARTWORK_STATUS.PENDING : artworkFilter),
        loadOverview(),
      ]);
    } catch (err) {
      toast.error(err?.message || 'Failed to update artwork status.');
    } finally {
      setBusyId('');
    }
  };

  const requestDeleteArtwork = (artworkId, title, afterDeleteRefresh = 'moderation') => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Artwork Permanently?',
      message: `This will permanently delete "${title}" along with its votes, comments, and reports. This action cannot be undone.`,
      confirmLabel: 'Delete Artwork',
      variant: 'danger',
      onConfirm: async () => {
        setBusyId(artworkId);
        try {
          await deleteArtworkAdmin(artworkId);
          toast.success('Artwork deleted permanently.');
          closeModal();
          await Promise.all([
            afterDeleteRefresh === 'reports' ? loadReports() : loadArtworks(),
            loadOverview(),
          ]);
        } catch (err) {
          toast.error(err?.message || 'Failed to delete artwork.');
        } finally {
          setBusyId('');
        }
      },
    });
  };

  // --- Spotlight Actions ---
  const handlePublishSpotlight = async (e) => {
    e.preventDefault();
    const chosenArtist = usersList.find((u) => u.id === spotlightArtistId);
    if (!chosenArtist) {
      toast.error('Please select an artist to feature.');
      return;
    }

    setSavingSpotlight(true);
    try {
      const saved = await setArtistOfTheWeek({
        artist: chosenArtist,
        note: spotlightNote,
        featuredArtworkUrl: spotlightArtworkUrl,
      });
      setCurrentSpotlight(saved);
      setSpotlightArtworkUrl(saved.featuredArtworkUrl || '');
      toast.success(`${chosenArtist.displayName} is now live as Artist of the Week!`);
    } catch (err) {
      toast.error(err?.message || 'Could not update spotlight.');
    } finally {
      setSavingSpotlight(false);
    }
  };

  const requestClearSpotlight = () => {
    setConfirmState({
      isOpen: true,
      title: 'Remove Artist of the Week Spotlight?',
      message:
        'This will remove the weekly spotlight banner from the Home Page until you feature another artist.',
      confirmLabel: 'Clear Spotlight',
      variant: 'danger',
      onConfirm: async () => {
        setBusyId('spotlight-clear');
        try {
          await clearArtistOfTheWeek();
          setCurrentSpotlight(null);
          setSpotlightArtistId('');
          setSpotlightNote('');
          setSpotlightArtworkUrl('');
          toast.info('Artist of the Week spotlight cleared.');
          closeModal();
        } catch (err) {
          toast.error(err?.message || 'Could not clear spotlight.');
        } finally {
          setBusyId('');
        }
      },
    });
  };

  // --- Comment Moderation Action ---
  const requestDeleteComment = (commentId, previewText, refreshTarget = 'comments') => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Comment?',
      message: `Permanently delete this comment: "${(previewText || '').slice(0, 120)}"? Any open reports for this comment will be resolved.`,
      confirmLabel: 'Delete Comment',
      variant: 'danger',
      onConfirm: async () => {
        setBusyId(commentId);
        try {
          await deleteCommentAdmin(commentId);
          toast.success('Comment deleted.');
          closeModal();
          await Promise.all([
            refreshTarget === 'reports' ? loadReports() : loadComments(),
            loadOverview(),
          ]);
        } catch (err) {
          toast.error(err?.message || 'Failed to delete comment.');
        } finally {
          setBusyId('');
        }
      },
    });
  };

  // --- Challenge Actions ---
  const openCreateChallenge = () => {
    setEditingChallengeId(null);
    setChallengeForm(EMPTY_CHALLENGE_FORM);
    setShowChallengeForm(true);
    setActiveTab('challenges');
  };

  const openEditChallenge = (ch) => {
    setEditingChallengeId(ch.id);
    setChallengeForm({
      title: ch.title || '',
      description: ch.description || '',
      rules: ch.rules || '',
      coverImage: ch.coverImage || '',
      startDate: toDateInputValue(ch.startDate),
      endDate: toDateInputValue(ch.endDate),
      status: ch.status || CHALLENGE_STATUS.UPCOMING,
    });
    setShowChallengeForm(true);
    setActiveTab('challenges');
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      toast.error(validationErr);
      return;
    }

    setCoverUploading(true);
    try {
      const { imageUrl } = await uploadToCloudinary(file, {
        folder: 'sketchstartup/challenges',
      });
      setChallengeForm((prev) => ({ ...prev, coverImage: imageUrl }));
      toast.success('Challenge cover uploaded!');
    } catch (err) {
      toast.error(err?.message || 'Cover upload failed.');
    } finally {
      setCoverUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleSaveChallenge = async (e) => {
    e.preventDefault();
    if (!challengeForm.startDate || !challengeForm.endDate) {
      toast.error('Please select both a start date and a submission deadline.');
      return;
    }

    setSavingChallenge(true);
    try {
      const payload = {
        ...challengeForm,
        startDate: `${challengeForm.startDate}T00:00:00`,
        endDate: `${challengeForm.endDate}T23:59:59`,
      };

      if (editingChallengeId) {
        await updateChallengeAdmin(editingChallengeId, payload);
        toast.success('Challenge updated!');
      } else {
        await createChallengeAdmin(payload);
        toast.success('Challenge created!');
      }

      setShowChallengeForm(false);
      setEditingChallengeId(null);
      setChallengeForm(EMPTY_CHALLENGE_FORM);
      await Promise.all([loadChallenges(), loadOverview()]);
    } catch (err) {
      toast.error(err?.message || 'Could not save challenge.');
    } finally {
      setSavingChallenge(false);
    }
  };

  const requestIssueCertificates = (ch) => {
    setConfirmState({
      isOpen: true,
      title: 'Issue Official Verifiable Certificates?',
      message: `This will lock rankings for "${ch.title}", generate QR-verifiable winner (#1–#3) and participation certificates for all approved entries, and notify each artist.`,
      confirmLabel: 'Issue Certificates',
      variant: 'primary',
      onConfirm: async () => {
        setBusyId(`cert_${ch.id}`);
        try {
          const result = await issueChallengeCertificatesAdmin(ch);
          toast.success(
            `Issued ${result.issuedCount} verifiable ${
              result.issuedCount === 1 ? 'certificate' : 'certificates'
            } for "${ch.title}"!`
          );
          closeModal();
        } catch (err) {
          toast.error(err?.message || 'Could not issue certificates.');
        } finally {
          setBusyId('');
        }
      },
    });
  };

  const requestDeleteChallenge = (ch) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Challenge?',
      message: `Delete "${ch.title}"? Existing artworks will stay in the gallery, but the challenge page will be removed.`,
      confirmLabel: 'Delete Challenge',
      variant: 'danger',
      onConfirm: async () => {
        setBusyId(ch.id);
        try {
          await deleteChallengeAdmin(ch.id);
          toast.success('Challenge deleted.');
          closeModal();
          await Promise.all([loadChallenges(), loadOverview()]);
        } catch (err) {
          toast.error(err?.message || 'Failed to delete challenge.');
        } finally {
          setBusyId('');
        }
      },
    });
  };

  // --- User Management Actions ---
  const handleToggleVerified = async (member) => {
    const nextVerified = !member.verified;
    setBusyId(member.id);
    try {
      await toggleUserVerifiedAdmin(member.id, nextVerified);
      setUsersList((prev) =>
        prev.map((u) => (u.id === member.id ? { ...u, verified: nextVerified } : u))
      );
      toast.success(
        nextVerified
          ? `${member.displayName || 'Artist'} is now a Verified Artist!`
          : `Verified badge removed from ${member.displayName || 'artist'}.`
      );
    } catch (err) {
      toast.error(err?.message || 'Failed to update verified status.');
    } finally {
      setBusyId('');
    }
  };

  const requestToggleUserStatus = (targetUser) => {
    const nextDisabled = !targetUser.disabled;
    setConfirmState({
      isOpen: true,
      title: nextDisabled ? 'Disable User Account?' : 'Re-enable User Account?',
      message: nextDisabled
        ? `Disable ${targetUser.displayName || targetUser.email}? They will be blocked from submitting artworks, voting, commenting, or editing their profile.`
        : `Restore full access for ${targetUser.displayName || targetUser.email}?`,
      confirmLabel: nextDisabled ? 'Disable Account' : 'Enable Account',
      variant: nextDisabled ? 'danger' : 'primary',
      onConfirm: async () => {
        setBusyId(targetUser.id);
        try {
          await toggleUserDisabledAdmin(targetUser.id, nextDisabled);
          toast.success(nextDisabled ? 'User account disabled.' : 'User account restored.');
          closeModal();
          await loadUsers();
        } catch (err) {
          toast.error(err?.message || 'Failed to update user status.');
        } finally {
          setBusyId('');
        }
      },
    });
  };

  // --- Report Actions ---
  const handleResolveReport = async (reportId, status) => {
    setBusyId(reportId);
    try {
      await resolveReportAdmin(reportId, status);
      toast.success(`Report marked as ${status}.`);
      await Promise.all([loadReports(), loadOverview()]);
    } catch (err) {
      toast.error(err?.message || 'Failed to update report.');
    } finally {
      setBusyId('');
    }
  };

  const refreshActiveTab = () => {
    loadOverview();
    if (activeTab === 'overview') {
      loadArtworks(ARTWORK_STATUS.PENDING);
      loadChallenges();
    }
    if (activeTab === 'moderation') loadArtworks();
    if (activeTab === 'challenges') loadChallenges();
    if (activeTab === 'spotlight') loadSpotlight();
    if (activeTab === 'comments') loadComments();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'reports') loadReports();
  };

  const statCards = [
    {
      label: 'Total Users',
      value: overview.totalUsers,
      icon: Users,
      accent: 'text-accent-violet',
      ring: 'border-accent-violet/30 bg-accent-violet/10',
    },
    {
      label: 'Total Artworks',
      value: overview.approvedArtworks,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
      ring: 'border-emerald-500/30 bg-emerald-500/10',
    },
    {
      label: 'Pending Reviews',
      value: overview.pendingSubmissions,
      icon: Clock,
      accent: 'text-accent-gold',
      ring: 'border-accent-gold/30 bg-accent-gold/10',
    },
    {
      label: 'Total Challenges',
      value: overview.totalChallenges,
      icon: Trophy,
      accent: 'text-sky-400',
      ring: 'border-sky-500/30 bg-sky-500/10',
    },
  ];

  const eligibleSpotlightUsers = usersList.filter((u) => !u.disabled);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT GLASS SIDEBAR (Desktop) */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="glass-panel sticky top-24 flex flex-col justify-between border-white/10 p-4">
            <div>
              <div className="mb-5 flex items-center gap-2.5 border-b border-white/10 px-2 pb-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#D946EF] text-white shadow-glow">
                  <Paintbrush className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-white">
                    Sketch<span className="text-gradient-brand">Startup</span>
                  </p>
                  <p className="text-[11px] font-semibold text-accent-gold">Admin Console</p>
                </div>
              </div>

              <nav className="space-y-1.5" aria-label="Admin sections">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const badgeCount =
                    item.id === 'moderation'
                      ? overview.pendingSubmissions
                      : item.id === 'reports'
                      ? overview.openReports
                      : 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setTabError('');
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-glow'
                          : 'text-ink-secondary hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-accent-gold/20 text-accent-gold'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="mt-8 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={handleAdminLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN RIGHT CONTENT WORKSPACE */}
        <div className="min-w-0 space-y-6 lg:col-span-9">
          {/* Header Bar */}
          <div className="glass-panel flex flex-wrap items-center justify-between gap-4 border-white/10 p-5 sm:p-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/40 bg-accent-gold/10 px-3 py-1 text-[11px] font-bold text-accent-gold">
                <Shield className="h-3.5 w-3.5" />
                Admin Control Center
              </span>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                Admin Dashboard
              </h1>
              <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
                Manage submissions, challenges, verifiable certificates, spotlights, and community
                safety.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={openCreateChallenge} className="btn-gold py-2 text-xs">
                <Plus className="h-3.5 w-3.5" />
                New Challenge
              </button>
              <button
                type="button"
                onClick={refreshActiveTab}
                className="btn-secondary py-2 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Nav Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeCount =
                item.id === 'moderation'
                  ? overview.pendingSubmissions
                  : item.id === 'reports'
                  ? overview.openReports
                  : 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setTabError('');
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                      : 'border border-white/10 bg-white/5 text-ink-secondary'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {badgeCount > 0 && (
                    <span className="rounded-full bg-accent-gold/25 px-1.5 py-0.5 text-[10px] font-bold text-accent-gold">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 4 Neon KPI Stat Cards */}
          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {statCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05, ease: STUDIO_EASE }}
                  className="card-surface border-white/10 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">{card.label}</span>
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl border ${card.ring}`}
                    >
                      <Icon className={`h-4 w-4 ${card.accent}`} />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {loadingOverview ? '—' : card.value}
                  </p>
                </motion.div>
              );
            })}
          </section>

          {tabError && <ErrorMessage message={tabError} />}

          {/* TAB 0: DASHBOARD OVERVIEW (Recent Submissions + Current Challenge Quick Panel) */}
          {activeTab === 'overview' && (
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              {/* Recent Pending Submissions */}
              <div className="glass-panel border-white/10 p-5 xl:col-span-7">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-white">
                    Recent Pending Submissions
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setArtworkFilter(ARTWORK_STATUS.PENDING);
                      setActiveTab('moderation');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent-violet hover:text-accent-gold"
                  >
                    View All
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {loadingArtworks ? (
                  <LoadingSpinner label="Checking queue..." />
                ) : artworks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center">
                    <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-400" />
                    <p className="mt-2 text-sm font-semibold text-white">All caught up!</p>
                    <p className="mt-1 text-xs text-ink-muted">
                      No pending artwork submissions waiting for review.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {artworks.slice(0, 4).map((item) => {
                      const isBusy = busyId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0D0B18]/80 p-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Link
                              to={`/artwork/${item.id}`}
                              className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-elevated"
                            >
                              <img
                                src={getThumbnailUrl(item.imageUrl, 240)}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            </Link>
                            <div className="min-w-0">
                              <Link
                                to={`/artwork/${item.id}`}
                                className="block truncate text-sm font-bold text-white hover:text-accent-violet"
                              >
                                {item.title}
                              </Link>
                              <p className="truncate text-xs text-ink-secondary">
                                by {item.artistName || 'Artist'} &bull;{' '}
                                {formatDisplayDate(item.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleModerate(item.id, ARTWORK_STATUS.APPROVED)}
                              className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleModerate(item.id, ARTWORK_STATUS.REJECTED)}
                              className="rounded-full border border-rose-500/40 bg-rose-500/15 px-3.5 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Current Challenge Quick Card */}
              <div className="glass-panel flex flex-col justify-between border-white/10 p-5 xl:col-span-5">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-white">
                      Current Challenge
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('challenges')}
                      className="text-xs font-semibold text-accent-violet hover:text-accent-gold"
                    >
                      All ({challenges.length})
                    </button>
                  </div>

                  {loadingChallenges ? (
                    <LoadingSpinner label="Loading challenge..." />
                  ) : activeChallengeCard ? (
                    <div className="space-y-4">
                      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated">
                        {activeChallengeCard.coverImage ? (
                          <img
                            src={getCardBannerUrl(activeChallengeCard.coverImage, 600)}
                            alt={activeChallengeCard.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent-violet/25 to-accent-magenta/15">
                            <Trophy className="h-10 w-10 text-accent-gold" />
                          </div>
                        )}
                        <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-canvas/85 px-2.5 py-0.5 text-[11px] font-bold capitalize text-accent-gold backdrop-blur-md">
                          {activeChallengeCard.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold text-white">
                          {activeChallengeCard.title}
                        </h3>
                        <p className="mt-1 text-xs text-ink-secondary">
                          Ends {formatDisplayDate(activeChallengeCard.endDate)} &bull;{' '}
                          <strong className="text-white">
                            {activeChallengeCard.entryCount ?? 0}
                          </strong>{' '}
                          approved entries
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center">
                      <Trophy className="mx-auto h-7 w-7 text-accent-gold" />
                      <p className="mt-2 text-xs text-ink-secondary">No challenges created yet.</p>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex gap-2 border-t border-white/10 pt-4">
                  {activeChallengeCard ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditChallenge(activeChallengeCard)}
                        className="btn-primary flex-1 py-2 text-xs"
                      >
                        Manage
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        to={`/challenges/${activeChallengeCard.id}`}
                        className="btn-secondary py-2 text-xs"
                      >
                        Open
                      </Link>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={openCreateChallenge}
                      className="btn-gold w-full py-2 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create First Challenge
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* TAB 1: ARTWORK MODERATION */}
          {activeTab === 'moderation' && (
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: ARTWORK_STATUS.PENDING, label: 'Pending' },
                    { key: ARTWORK_STATUS.APPROVED, label: 'Approved' },
                    { key: ARTWORK_STATUS.REJECTED, label: 'Rejected' },
                  ].map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setArtworkFilter(st.key)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                        artworkFilter === st.key
                          ? 'bg-accent-gold text-[#090812] shadow-goldGlow'
                          : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-ink-muted">Showing {artworks.length} submissions</p>
              </div>

              {loadingArtworks ? (
                <LoadingSpinner label="Loading submissions..." />
              ) : artworks.length === 0 ? (
                <EmptyState
                  icon={ImageIcon}
                  title={`No ${artworkFilter} artworks`}
                  description="Everything in this moderation queue has been reviewed."
                />
              ) : (
                <div className="space-y-4">
                  {artworks.map((item) => {
                    const isBusy = busyId === item.id;
                    const wipImages = Array.isArray(item.wipImages) ? item.wipImages : [];

                    return (
                      <div
                        key={item.id}
                        className="card-surface flex flex-col gap-5 border-white/10 p-4 sm:flex-row sm:items-center sm:p-5"
                      >
                        <Link
                          to={`/artwork/${item.id}`}
                          className="h-44 w-full shrink-0 overflow-hidden rounded-xl bg-surface-elevated sm:h-28 sm:w-36"
                        >
                          <img
                            src={getThumbnailUrl(item.imageUrl, 400)}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        </Link>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/artwork/${item.id}`}
                              className="text-base font-bold text-white hover:text-accent-violet"
                            >
                              {item.title}
                            </Link>
                            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-ink-secondary">
                              {item.category}
                            </span>
                            {item.challengeTitle && (
                              <span className="rounded-full bg-accent-gold/15 px-2.5 py-0.5 text-[11px] font-medium text-accent-gold">
                                Challenge: {item.challengeTitle}
                              </span>
                            )}
                            {wipImages.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                                <Layers className="h-3 w-3" />
                                {wipImages.length} WIP Proof
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-ink-secondary">
                            By{' '}
                            <Link
                              to={`/artist/${item.artistId}`}
                              className="font-medium text-white hover:text-accent-violet"
                            >
                              {item.artistName || 'Artist'}
                            </Link>{' '}
                            &bull; {formatDisplayDate(item.createdAt)} &bull; Votes:{' '}
                            {item.voteCount ?? 0}
                          </p>

                          {item.toolsUsed && (
                            <p className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                              <PenTool className="h-3 w-3 text-accent-violet" />
                              {item.toolsUsed}
                            </p>
                          )}

                          <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
                            {item.description}
                          </p>

                          {wipImages.length > 0 && (
                            <div className="flex items-center gap-2 pt-1.5">
                              <span className="text-[11px] font-medium text-ink-muted">
                                Process proof:
                              </span>
                              {wipImages.map((wipUrl, idx) => (
                                <a
                                  key={wipUrl}
                                  href={wipUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Open WIP stage ${idx + 1}`}
                                  className="h-10 w-10 overflow-hidden rounded-lg border border-white/15 hover:border-accent-gold"
                                >
                                  <img
                                    src={getThumbnailUrl(wipUrl, 160)}
                                    alt={`WIP ${idx + 1}`}
                                    className="h-full w-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                          {item.status !== ARTWORK_STATUS.APPROVED && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleModerate(item.id, ARTWORK_STATUS.APPROVED)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}

                          {item.status !== ARTWORK_STATUS.REJECTED && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleModerate(item.id, ARTWORK_STATUS.REJECTED)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => requestDeleteArtwork(item.id, item.title, 'moderation')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 2: CHALLENGE MANAGEMENT */}
          {activeTab === 'challenges' && (
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-white">
                  Manage Challenges ({challenges.length})
                </h2>
                {!showChallengeForm && (
                  <button type="button" onClick={openCreateChallenge} className="btn-gold py-2 text-xs">
                    <Plus className="h-4 w-4" />
                    Create Challenge
                  </button>
                )}
              </div>

              {showChallengeForm && (
                <form
                  onSubmit={handleSaveChallenge}
                  className="glass-panel mb-8 space-y-5 border-accent-violet/35 p-6"
                  noValidate
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="text-base font-bold text-white">
                      {editingChallengeId ? 'Edit Challenge' : 'Create New Challenge'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowChallengeForm(false)}
                      className="text-ink-muted hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                        Challenge Title <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={challengeForm.title}
                        onChange={(e) =>
                          setChallengeForm((prev) => ({ ...prev, title: e.target.value }))
                        }
                        placeholder="e.g., Dreamscape Art Challenge"
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                        Status <span className="text-rose-400">*</span>
                      </label>
                      <select
                        value={challengeForm.status}
                        onChange={(e) =>
                          setChallengeForm((prev) => ({ ...prev, status: e.target.value }))
                        }
                        className="input-field"
                      >
                        <option value={CHALLENGE_STATUS.UPCOMING}>Upcoming</option>
                        <option value={CHALLENGE_STATUS.ACTIVE}>Active</option>
                        <option value={CHALLENGE_STATUS.CLOSED}>Closed</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                        Start Date <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={challengeForm.startDate}
                        onChange={(e) =>
                          setChallengeForm((prev) => ({ ...prev, startDate: e.target.value }))
                        }
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                        Submission Deadline <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={challengeForm.endDate}
                        onChange={(e) =>
                          setChallengeForm((prev) => ({ ...prev, endDate: e.target.value }))
                        }
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                      Cover Banner Image
                    </label>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <input
                        type="url"
                        value={challengeForm.coverImage}
                        onChange={(e) =>
                          setChallengeForm((prev) => ({ ...prev, coverImage: e.target.value }))
                        }
                        placeholder="Upload below or paste an image URL..."
                        className="input-field flex-1"
                      />
                      <button
                        type="button"
                        disabled={coverUploading}
                        onClick={() => coverInputRef.current?.click()}
                        className="btn-secondary shrink-0 py-2.5 text-xs"
                      >
                        {coverUploading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <UploadCloud className="h-4 w-4" />
                        )}
                        {coverUploading ? 'Uploading...' : 'Upload Cover'}
                      </button>
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </div>
                    {challengeForm.coverImage && (
                      <img
                        src={challengeForm.coverImage}
                        alt="Cover preview"
                        className="mt-3 h-36 w-full rounded-xl border border-white/10 object-cover"
                      />
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                      Description <span className="text-rose-400">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={2000}
                      value={challengeForm.description}
                      onChange={(e) =>
                        setChallengeForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      placeholder="Describe the theme, inspiration, and what the community should create..."
                      className="input-field resize-y"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
                      Rules &amp; Guidelines
                    </label>
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={challengeForm.rules}
                      onChange={(e) =>
                        setChallengeForm((prev) => ({ ...prev, rules: e.target.value }))
                      }
                      placeholder="e.g., Original human artwork only. Any medium allowed (Sketch, Paint, Digital)."
                      className="input-field resize-y"
                    />
                  </div>

                  <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      disabled={savingChallenge}
                      onClick={() => setShowChallengeForm(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingChallenge || coverUploading}
                      className="btn-primary"
                    >
                      {savingChallenge ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : editingChallengeId ? (
                        'Update Challenge'
                      ) : (
                        'Publish Challenge'
                      )}
                    </button>
                  </div>
                </form>
              )}

              {loadingChallenges ? (
                <LoadingSpinner label="Loading challenges..." />
              ) : challenges.length === 0 ? (
                <EmptyState
                  icon={Trophy}
                  title="No challenges created yet"
                  description="Launch your first art challenge so artists can participate and compete for votes."
                  action={
                    <button type="button" onClick={openCreateChallenge} className="btn-gold">
                      <Plus className="h-4 w-4" />
                      Create First Challenge
                    </button>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {challenges.map((ch) => {
                    const isClosed = ch.status === CHALLENGE_STATUS.CLOSED;
                    const isIssuingCerts = busyId === `cert_${ch.id}`;

                    return (
                      <div
                        key={ch.id}
                        className="card-surface flex flex-col justify-between gap-4 border-white/10 p-5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                              to={`/challenges/${ch.id}`}
                              className="text-base font-bold text-white hover:text-accent-violet"
                            >
                              {ch.title}
                            </Link>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                ch.status === CHALLENGE_STATUS.ACTIVE
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : ch.status === CHALLENGE_STATUS.UPCOMING
                                  ? 'bg-accent-gold/15 text-accent-gold'
                                  : 'bg-white/10 text-ink-muted'
                              }`}
                            >
                              {ch.status}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-1 text-xs text-ink-secondary">
                            {ch.description}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-muted">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-accent-gold" />
                              {formatDisplayDate(ch.startDate)} to {formatDisplayDate(ch.endDate)}
                            </span>
                            <span>Entries: {ch.entryCount ?? 0}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {isClosed && (
                            <button
                              type="button"
                              disabled={isIssuingCerts || busyId === ch.id}
                              onClick={() => requestIssueCertificates(ch)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
                            >
                              {isIssuingCerts ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Award className="h-3.5 w-3.5" />
                              )}
                              Issue Certificates
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditChallenge(ch)}
                            className="btn-secondary py-1.5 text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={busyId === ch.id}
                            onClick={() => requestDeleteChallenge(ch)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 3: ARTIST OF THE WEEK SPOTLIGHT */}
          {activeTab === 'spotlight' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Artist of the Week Spotlight
                  </h2>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Highlight one standout creator on the Home Page and automatically notify them.
                  </p>
                </div>
                {currentSpotlight && (
                  <button
                    type="button"
                    onClick={requestClearSpotlight}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Spotlight
                  </button>
                )}
              </div>

              {loadingSpotlight ? (
                <LoadingSpinner label="Loading spotlight settings..." />
              ) : (
                <>
                  <form
                    onSubmit={handlePublishSpotlight}
                    className="glass-panel space-y-5 border-white/10 p-6"
                    noValidate
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="spotlight-artist"
                          className="mb-1.5 block text-xs font-semibold text-ink-primary"
                        >
                          Select Artist <span className="text-rose-400">*</span>
                        </label>
                        <select
                          id="spotlight-artist"
                          required
                          disabled={savingSpotlight}
                          value={spotlightArtistId}
                          onChange={(e) => {
                            setSpotlightArtistId(e.target.value);
                            setSpotlightArtworkUrl('');
                          }}
                          className="input-field"
                        >
                          <option value="">Choose an artist...</option>
                          {eligibleSpotlightUsers.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.displayName || member.email}
                              {member.username ? ` (@${member.username})` : ''} —{' '}
                              {member.approvedArtworkCount ?? 0} artworks
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="spotlight-image"
                          className="mb-1.5 block text-xs font-semibold text-ink-primary"
                        >
                          Featured Artwork URL (Optional)
                        </label>
                        <input
                          id="spotlight-image"
                          type="url"
                          disabled={savingSpotlight}
                          value={spotlightArtworkUrl}
                          onChange={(e) => setSpotlightArtworkUrl(e.target.value)}
                          placeholder="Leave blank to auto-pick latest approved artwork"
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="spotlight-note"
                          className="text-xs font-semibold text-ink-primary"
                        >
                          Curator&apos;s Note <span className="text-rose-400">*</span>
                        </label>
                        <span className="text-xs text-ink-muted">{spotlightNote.length}/300</span>
                      </div>
                      <textarea
                        id="spotlight-note"
                        rows={3}
                        required
                        maxLength={300}
                        disabled={savingSpotlight}
                        value={spotlightNote}
                        onChange={(e) => setSpotlightNote(e.target.value)}
                        placeholder="Why does this artist stand out this week?"
                        className="input-field resize-y"
                      />
                    </div>

                    <div className="flex justify-end border-t border-white/10 pt-4">
                      <button
                        type="submit"
                        disabled={savingSpotlight || !spotlightArtistId}
                        className="btn-gold"
                      >
                        {savingSpotlight ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Publishing...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" />
                            Publish Artist of the Week
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {currentSpotlight ? (
                    <div>
                      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink-muted">
                        Live Home Page Preview
                      </p>
                      <ArtistSpotlightBanner spotlight={currentSpotlight} />
                    </div>
                  ) : (
                    <EmptyState
                      icon={Crown}
                      title="No Artist of the Week active"
                      description="Select an artist above and publish a short curator note to display the spotlight banner on the Home Page."
                    />
                  )}
                </>
              )}
            </section>
          )}

          {/* TAB 4: COMMENT MODERATION */}
          {activeTab === 'comments' && (
            <section>
              <h2 className="mb-5 font-display text-lg font-bold text-white">
                Recent Comments ({commentsList.length})
              </h2>

              {loadingComments ? (
                <LoadingSpinner label="Loading comments..." />
              ) : commentsList.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No comments posted yet"
                  description="Community feedback left on artworks will appear here for moderation."
                />
              ) : (
                <div className="space-y-4">
                  {commentsList.map((comment) => (
                    <div
                      key={comment.id}
                      className="card-surface flex flex-col justify-between gap-4 border-white/10 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <Link
                            to={`/artist/${comment.authorId}`}
                            className="font-bold text-white hover:text-accent-violet"
                          >
                            {comment.authorName || 'User'}
                          </Link>
                          <span className="text-ink-muted">commented on</span>
                          <Link
                            to={`/artwork/${comment.artworkId}`}
                            className="font-semibold text-accent-gold hover:underline"
                          >
                            {comment.artworkTitle || 'Artwork'}
                          </Link>
                          <span className="text-ink-muted">
                            &bull; {formatDisplayDate(comment.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-ink-secondary">{comment.text}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Link
                          to={`/artwork/${comment.artworkId}`}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          View Art
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === comment.id}
                          onClick={() => requestDeleteComment(comment.id, comment.text, 'comments')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 5: USER MANAGEMENT */}
          {activeTab === 'users' && (
            <section>
              <h2 className="mb-5 font-display text-lg font-bold text-white">
                Registered Users ({usersList.length})
              </h2>

              {loadingUsers ? (
                <LoadingSpinner label="Loading users..." />
              ) : usersList.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No users found"
                  description="Registered users will appear here."
                />
              ) : (
                <div className="glass-panel overflow-x-auto border-white/10">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-b border-white/10 bg-white/5 text-xs uppercase text-ink-muted">
                      <tr>
                        <th className="px-5 py-3.5">Artist</th>
                        <th className="px-5 py-3.5">Email</th>
                        <th className="px-5 py-3.5">Artworks</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs">
                      {usersList.map((member) => {
                        const isSelf = member.id === user?.uid;
                        const profileUrl = member.username
                          ? `/@${member.username}`
                          : `/artist/${member.id}`;

                        return (
                          <tr key={member.id} className="hover:bg-white/[0.03]">
                            <td className="px-5 py-4 font-semibold text-white">
                              <div className="flex items-center gap-1.5">
                                <span>{member.displayName || 'Unnamed Artist'}</span>
                                {member.verified && (
                                  <BadgeCheck
                                    className="h-4 w-4 text-accent-gold"
                                    title="Verified Artist"
                                  />
                                )}
                                {isSelf && (
                                  <span className="ml-1 rounded bg-accent-gold/15 px-1.5 py-0.5 text-[10px] text-accent-gold">
                                    You
                                  </span>
                                )}
                              </div>
                              {member.username && (
                                <p className="mt-0.5 text-[11px] font-normal text-accent-violet">
                                  @{member.username}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-4 text-ink-secondary">{member.email}</td>
                            <td className="px-5 py-4 text-white">
                              {member.approvedArtworkCount ?? 0}
                            </td>
                            <td className="px-5 py-4">
                              {member.disabled ? (
                                <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-400">
                                  Disabled
                                </span>
                              ) : (
                                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <Link to={profileUrl} className="btn-secondary py-1.5 text-xs">
                                  Profile
                                  <ExternalLink className="h-3 w-3" />
                                </Link>

                                <button
                                  type="button"
                                  disabled={busyId === member.id}
                                  onClick={() => handleToggleVerified(member)}
                                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                                    member.verified
                                      ? 'border border-accent-gold/40 bg-accent-gold/15 text-accent-gold hover:bg-accent-gold/25'
                                      : 'border border-white/15 bg-white/5 text-ink-secondary hover:border-accent-gold/40 hover:text-accent-gold'
                                  }`}
                                >
                                  <BadgeCheck className="h-3.5 w-3.5" />
                                  {member.verified ? 'Unverify' : 'Verify'}
                                </button>

                                {!isSelf && (
                                  <button
                                    type="button"
                                    disabled={busyId === member.id}
                                    onClick={() => requestToggleUserStatus(member)}
                                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                                      member.disabled
                                        ? 'bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30'
                                        : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                                    }`}
                                  >
                                    <Ban className="h-3.5 w-3.5" />
                                    {member.disabled ? 'Enable' : 'Disable'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* TAB 6: REPORTS */}
          {activeTab === 'reports' && (
            <section>
              <h2 className="mb-5 font-display text-lg font-bold text-white">
                Content Reports ({reports.length})
              </h2>

              {loadingReports ? (
                <LoadingSpinner label="Loading reports..." />
              ) : reports.length === 0 ? (
                <EmptyState
                  icon={Flag}
                  title="No reports submitted"
                  description="User-reported artworks and comments requiring review will show up here."
                />
              ) : (
                <div className="space-y-4">
                  {reports.map((rep) => {
                    const isOpen = rep.status === 'open';
                    const isBusy = busyId === rep.id;
                    const isCommentReport = rep.targetType === 'comment';

                    return (
                      <div
                        key={rep.id}
                        className="card-surface flex flex-col justify-between gap-4 border-white/10 p-5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                isCommentReport
                                  ? 'bg-accent-violet/20 text-accent-violet'
                                  : 'bg-accent-gold/15 text-accent-gold'
                              }`}
                            >
                              {isCommentReport ? 'Comment Report' : 'Artwork Report'}
                            </span>

                            <Link
                              to={`/artwork/${rep.artworkId}`}
                              className="text-sm font-bold text-white hover:text-accent-violet"
                            >
                              {rep.artworkTitle || 'Reported Content'}
                            </Link>

                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                isOpen
                                  ? 'bg-rose-500/15 text-rose-400'
                                  : 'bg-white/10 text-ink-muted'
                              }`}
                            >
                              {rep.status}
                            </span>
                          </div>

                          {isCommentReport && rep.commentText && (
                            <blockquote className="rounded-xl border-l-2 border-accent-violet bg-canvas/70 px-3 py-2 text-xs text-ink-primary">
                              <span className="font-semibold text-ink-muted">
                                {rep.commentAuthorName || 'User'}:{' '}
                              </span>
                              &ldquo;{rep.commentText}&rdquo;
                            </blockquote>
                          )}

                          <p className="text-xs leading-relaxed text-ink-secondary">
                            <strong className="text-white">Reason:</strong> {rep.reason}
                          </p>
                          <p className="text-xs text-ink-muted">
                            Reported on {formatDisplayDate(rep.createdAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/artwork/${rep.artworkId}`}
                            className="btn-secondary py-1.5 text-xs"
                          >
                            Inspect
                            <ExternalLink className="h-3 w-3" />
                          </Link>

                          {isOpen && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleResolveReport(rep.id, 'resolved')}
                                className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                              >
                                Resolve
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleResolveReport(rep.id, 'dismissed')}
                                className="btn-secondary py-1.5 text-xs"
                              >
                                Dismiss
                              </button>
                              {isCommentReport && rep.commentId ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    requestDeleteComment(rep.commentId, rep.commentText, 'reports')
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete Comment
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    requestDeleteArtwork(
                                      rep.artworkId,
                                      rep.artworkTitle || 'Reported Artwork',
                                      'reports'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete Art
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        loading={Boolean(busyId)}
        onConfirm={confirmState.onConfirm}
        onCancel={closeModal}
      />
    </div>
  );
}
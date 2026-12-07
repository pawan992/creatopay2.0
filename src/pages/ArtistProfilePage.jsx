import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  AtSign,
  Box,
  Briefcase,
  Calendar,
  Camera,
  Check,
  Coffee,
  Copy,
  Edit3,
  ExternalLink,
  FolderPlus,
  Globe,
  Heart,
  Image as ImageIcon,
  Inbox,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Palette,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getUserProfileById, updateArtistProfile } from '../services/userService';
import { updateArtistSupportProfile } from '../services/supportService';
import { getArtworksByArtist } from '../services/artworkService';
import {
  createArtistCollection,
  deleteArtistCollection,
  getArtistCollections,
  updateArtistCollection,
} from '../services/portfolioService';
import {
  checkUsernameAvailability,
  claimOrChangeUsername,
  normalizeUsername,
  resolveUsernameToUid,
  validateUsernameFormat,
} from '../services/usernameService';
import {
  deleteCommissionInquiry,
  getArtistCommissionInquiries,
  getSentCommissionInquiries,
  updateCommissionInquiryStatus,
} from '../services/commissionService';
import { validateImageFile } from '../services/cloudinaryService';
import { getAvatarUrl, getThumbnailUrl } from '../utils/cloudinaryOptimize';
import { getArtistBadges } from '../utils/artistBadges';
import { ARTWORK_STATUS } from '../constants/appConfig';
import usePageMeta from '../hooks/usePageMeta';
import ArtworkGrid from '../components/artwork/ArtworkGrid';
import ArtistBadges from '../components/artist/ArtistBadges';
import FollowButton from '../components/artist/FollowButton';
import SupportArtistModal from '../components/artist/SupportArtistModal';
import PortfolioCollectionModal from '../components/artist/PortfolioCollectionModal';
import CommissionInquiryModal from '../components/artist/CommissionInquiryModal';
import CommissionChatDrawer from '../components/artist/CommissionChatDrawer';
import ConfirmationModal from '../components/common/ConfirmationModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import CreatorXpCard from '../components/artist/CreatorXpCard';

function formatJoinedDate(timestamp) {
  if (!timestamp) return 'Member';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return `Joined ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
}

function formatInquiryDate(timestamp) {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ArtistProfilePage({ handleParam = null }) {
  const { artistId: routeArtistId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [resolvedUid, setResolvedUid] = useState(handleParam ? null : routeArtistId);
  const [artist, setArtist] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [sentInquiries, setSentInquiries] = useState([]);
  const [inquiryView, setInquiryView] = useState('received'); // 'received' | 'sent'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageMeta({
    title: artist?.displayName
      ? `${artist.displayName}${artist.username ? ` (@${artist.username})` : ''} — Artist Portfolio`
      : 'Artist Portfolio',
    description:
      artist?.bio ||
      artist?.specialty ||
      'View original artworks and collections on SketchStartup.',
    image: artist?.photoURL || undefined,
    type: 'profile',
  });

  const isOwnProfile = Boolean(user?.uid && resolvedUid && user.uid === resolvedUid);

  // Portfolio view tabs: 'artworks' | 'collections' | 'inquiries'
  const [activeTab, setActiveTab] = useState('artworks');
  const [selectedCollectionId, setSelectedCollectionId] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Modals & inquiry actions
  const [commissionModalOpen, setCommissionModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [busyInquiryId, setBusyInquiryId] = useState('');
  const [activeChatInquiry, setActiveChatInquiry] = useState(null);

  // Edit profile state
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({ state: 'idle', message: '' });
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [artistLocation, setArtistLocation] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [commissionsOpen, setCommissionsOpen] = useState(false);
  const [commissionRate, setCommissionRate] = useState('');
  const [commissionNote, setCommissionNote] = useState('');
  const [upiId, setUpiId] = useState('');
  const [supportUrl, setSupportUrl] = useState('');
  const [supportNote, setSupportNote] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');
  const avatarInputRef = useRef(null);

  // Collection modal state
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [savingCollection, setSavingCollection] = useState(false);
  const [deletingCollection, setDeletingCollection] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadPortfolio() {
      setLoading(true);
      setError('');
      setEditing(false);
      setSelectedCollectionId(null);

      try {
        let targetUid = routeArtistId;
        if (handleParam) {
          targetUid = await resolveUsernameToUid(handleParam);
          if (!active) return;
          if (!targetUid) {
            setResolvedUid(null);
            setArtist(null);
            setError(`No artist found with handle @${normalizeUsername(handleParam)}.`);
            setLoading(false);
            return;
          }
        }

        setResolvedUid(targetUid);
        const viewerIsOwner = Boolean(user?.uid && user.uid === targetUid);

        const [profileData, artworkData, collectionData, inquiryData, sentInquiryData] =
          await Promise.all([
            getUserProfileById(targetUid),
            getArtworksByArtist(targetUid, viewerIsOwner),
            getArtistCollections(targetUid).catch(() => []),
            viewerIsOwner
              ? getArtistCommissionInquiries(targetUid).catch(() => [])
              : Promise.resolve([]),
            viewerIsOwner
              ? getSentCommissionInquiries(targetUid).catch(() => [])
              : Promise.resolve([]),
          ]);

        if (!active) return;

        if (!profileData) {
          setArtist(null);
          setError('Artist profile not found.');
        } else {
          setArtist(profileData);
          setArtworks(artworkData);
          setCollections(collectionData);
          setInquiries(inquiryData);
          setSentInquiries(sentInquiryData);

          if (viewerIsOwner && searchParams.get('tab') === 'inquiries') {
            setActiveTab('inquiries');
            const requestedView = searchParams.get('view') === 'sent' ? 'sent' : 'received';
            setInquiryView(requestedView);

            // Auto-open Commission Chat Drawer if notification link has ?chat=<inquiryId>
            const chatId = searchParams.get('chat');
            if (chatId) {
              const foundInReceived = inquiryData.find((i) => i.id === chatId);
              const foundInSent = sentInquiryData.find((i) => i.id === chatId);

              if (foundInReceived) {
                setInquiryView('received');
                setActiveChatInquiry(foundInReceived);
              } else if (foundInSent) {
                setInquiryView('sent');
                setActiveChatInquiry(foundInSent);
              }
            }
          } else {
            setActiveTab('artworks');
          }
        }
      } catch (err) {
        console.error('Artist profile load error:', err);
        if (active) setError('Unable to load artist portfolio.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPortfolio();

    return () => {
      active = false;
    };
  }, [routeArtistId, handleParam, user?.uid, searchParams]);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview('');
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const displayedAvatar = avatarPreview || getAvatarUrl(artist?.photoURL, 240);

  useEffect(() => {
    setAvatarLoadFailed(false);
  }, [displayedAvatar]);

  const approvedArtworks = useMemo(
    () => artworks.filter((a) => a.status === ARTWORK_STATUS.APPROVED),
    [artworks]
  );

  const pendingOrRejected = useMemo(
    () => artworks.filter((a) => a.status !== ARTWORK_STATUS.APPROVED),
    [artworks]
  );

  const totalVotesReceived = useMemo(
    () => approvedArtworks.reduce((sum, item) => sum + (item.voteCount || 0), 0),
    [approvedArtworks]
  );

  const badges = useMemo(
    () => getArtistBadges(artist, approvedArtworks),
    [artist, approvedArtworks]
  );

  const newInquiriesCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries]
  );

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === selectedCollectionId) || null,
    [collections, selectedCollectionId]
  );

  const activeCollectionArtworks = useMemo(() => {
    if (!activeCollection) return [];
    const approvedMap = new Map(approvedArtworks.map((a) => [a.id, a]));
    return (activeCollection.artworkIds || [])
      .map((id) => approvedMap.get(id))
      .filter(Boolean);
  }, [activeCollection, approvedArtworks]);

  const shareablePath = artist?.username
    ? `/@${artist.username}`
    : `/artist/${resolvedUid || routeArtistId}`;

  const handleCopyPortfolioLink = async () => {
    const profileUrl = `${window.location.origin}${shareablePath}`;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopiedLink(true);
      toast.success(`Portfolio link copied: ${profileUrl}`);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast.info(`Share link: ${profileUrl}`);
    }
  };

  const handleOpenCommissionModal = () => {
    if (!user) {
      toast.info('Please log in to send a commission inquiry.');
      navigate('/login', { state: { from: location } });
      return;
    }
    setCommissionModalOpen(true);
  };

  const startEditing = () => {
    setDisplayName(artist?.displayName || '');
    setUsernameInput(artist?.username || '');
    setUsernameStatus({ state: 'idle', message: '' });
    setSpecialty(artist?.specialty || '');
    setBio(artist?.bio || '');
    setArtistLocation(artist?.location || '');
    setWebsiteUrl(artist?.websiteUrl || '');
    setCommissionsOpen(Boolean(artist?.commissionsOpen));
    setCommissionRate(artist?.commissionRate || '');
    setCommissionNote(artist?.commissionNote || '');
    setUpiId(artist?.upiId || '');
    setSupportUrl(artist?.supportUrl || '');
    setSupportNote(artist?.supportNote || '');
    setAvatarFile(null);
    setEditError('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setAvatarFile(null);
    setEditError('');
    setEditing(false);
  };

  const handleCheckHandle = async () => {
    const check = validateUsernameFormat(usernameInput);
    if (!check.valid) {
      setUsernameStatus({ state: 'error', message: check.error });
      return;
    }
    if (!check.handle) {
      setUsernameStatus({ state: 'idle', message: 'Leave blank to use default portfolio link.' });
      return;
    }

    setUsernameStatus({ state: 'checking', message: 'Checking availability...' });
    try {
      const res = await checkUsernameAvailability(check.handle, user?.uid);
      if (res.available) {
        setUsernameInput(res.handle);
        setUsernameStatus({
          state: 'available',
          message: `@${res.handle} is available!`,
        });
      } else {
        setUsernameStatus({ state: 'error', message: res.error });
      }
    } catch {
      setUsernameStatus({ state: 'error', message: 'Could not check availability right now.' });
    }
  };

  const handleAvatarChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const validationErr = validateImageFile(selected);
    if (validationErr) {
      setEditError(validationErr);
      return;
    }
    setEditError('');
    setAvatarFile(selected);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setEditError('');

    const normalizedNextHandle = normalizeUsername(usernameInput);
    const currentHandle = normalizeUsername(artist?.username || '');
    const handleCheck = validateUsernameFormat(normalizedNextHandle);
    if (!handleCheck.valid) {
      setEditError(handleCheck.error);
      return;
    }

    setSavingProfile(true);
    try {
      let finalUsername = currentHandle;
      if (normalizedNextHandle !== currentHandle) {
        finalUsername = await claimOrChangeUsername(
          user.uid,
          normalizedNextHandle,
          currentHandle
        );
      }

      const updated = await updateArtistProfile(user.uid, {
        displayName,
        specialty,
        bio,
        location: artistLocation,
        websiteUrl,
        commissionsOpen,
        commissionRate,
        commissionNote,
        avatarFile,
        currentPhotoURL: artist?.photoURL || '',
      });

      const supportSaved = await updateArtistSupportProfile(user.uid, {
        upiId,
        supportUrl,
        supportNote,
      });

      setArtist((prev) => ({
        ...prev,
        ...updated,
        ...supportSaved,
        username: finalUsername,
      }));
      setAvatarFile(null);
      setEditing(false);
      toast.success('Portfolio profile updated!');

      if (finalUsername && handleParam && finalUsername !== normalizeUsername(handleParam)) {
        navigate(`/@${finalUsername}`, { replace: true });
      } else if (!finalUsername && handleParam) {
        navigate(`/artist/${user.uid}`, { replace: true });
      }
    } catch (err) {
      const message = err?.message || 'Failed to update profile.';
      setEditError(message);
      toast.error(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveCollection = async (payload) => {
    setSavingCollection(true);
    try {
      if (editingCollection) {
        const updated = await updateArtistCollection(editingCollection.id, payload);
        setCollections((prev) =>
          prev.map((c) => (c.id === editingCollection.id ? { ...c, ...updated } : c))
        );
        toast.success('Collection updated!');
      } else {
        const created = await createArtistCollection({
          artistId: user.uid,
          ...payload,
        });
        setCollections((prev) => [created, ...prev]);
        setActiveTab('collections');
        toast.success('Portfolio collection created!');
      }
      setCollectionModalOpen(false);
      setEditingCollection(null);
    } finally {
      setSavingCollection(false);
    }
  };

  const confirmDeleteCollection = async () => {
    if (!deletingCollection) return;
    setSavingCollection(true);
    try {
      await deleteArtistCollection(deletingCollection.id);
      setCollections((prev) => prev.filter((c) => c.id !== deletingCollection.id));
      if (selectedCollectionId === deletingCollection.id) {
        setSelectedCollectionId(null);
      }
      setDeletingCollection(null);
      toast.success('Collection deleted.');
    } catch (err) {
      toast.error(err?.message || 'Could not delete collection.');
    } finally {
      setSavingCollection(false);
    }
  };

  const handleInquiryStatus = async (inquiryId, nextStatus) => {
    setBusyInquiryId(inquiryId);
    try {
      await updateCommissionInquiryStatus(inquiryId, nextStatus);
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? { ...item, status: nextStatus } : item))
      );
      toast.success(`Inquiry marked as ${nextStatus}.`);
    } catch (err) {
      toast.error(err?.message || 'Could not update inquiry status.');
    } finally {
      setBusyInquiryId('');
    }
  };

  const handleDeleteInquiry = async (inquiryId) => {
    setBusyInquiryId(inquiryId);
    try {
      await deleteCommissionInquiry(inquiryId);
      setInquiries((prev) => prev.filter((item) => item.id !== inquiryId));
      toast.info('Inquiry deleted.');
    } catch (err) {
      toast.error(err?.message || 'Could not delete inquiry.');
    } finally {
      setBusyInquiryId('');
    }
  };

  const selectPortfolioTab = (tabName) => {
    setActiveTab(tabName);
    setSelectedCollectionId(null);
    if (tabName === 'inquiries') {
      setSearchParams({ tab: 'inquiries', view: inquiryView }, { replace: true });
    } else if (searchParams.has('tab') || searchParams.has('view') || searchParams.has('chat')) {
      setSearchParams({}, { replace: true });
    }
  };

  const selectInquirySubTab = (viewName) => {
    setInquiryView(viewName);
    setSearchParams({ tab: 'inquiries', view: viewName }, { replace: true });
  };

  const handleCloseChatDrawer = () => {
    setActiveChatInquiry(null);
    if (searchParams.has('chat')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('chat');
      setSearchParams(nextParams, { replace: true });
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading artist portfolio..." />;

  if (error || !artist) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorMessage title="Portfolio Not Found" message={error} />
      </div>
    );
  }

  const showAvatarImage = Boolean(displayedAvatar && !avatarLoadFailed);
  const artistInitial =
    String((editing ? displayName : artist.displayName) || artist.username || 'A')
      .trim()
      .charAt(0)
      .toUpperCase() || 'A';

  const followerCount = Number(artist.followerCount || 0);
  const followingCount = Number(artist.followingCount || 0);
  const hasTipJar = Boolean(artist.upiId || artist.supportUrl);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Artist Portfolio Header / Edit Form */}
      <section className="glass-panel relative overflow-hidden border-white/10 p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent-violet/20 blur-[100px]"
        />

        {editing ? (
          <form onSubmit={handleSaveProfile} className="relative space-y-6" noValidate>
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="font-display text-lg font-bold text-white">
                Edit Your Portfolio Profile
              </h2>
              <button
                type="button"
                onClick={cancelEditing}
                disabled={savingProfile}
                className="text-ink-muted hover:text-white"
                aria-label="Cancel editing"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
              >
                {editError}
              </div>
            )}

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="relative h-24 w-24 shrink-0">
                <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-accent-violet/60 bg-surface-elevated">
                  {showAvatarImage ? (
                    <img
                      src={displayedAvatar}
                      alt="Profile preview"
                      onError={() => setAvatarLoadFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899] font-display text-4xl font-extrabold text-white select-none">
                      {artistInitial}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-accent-violet text-white shadow-lg transition hover:bg-accent-violetHover disabled:opacity-50"
                  aria-label="Upload new profile photo"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>

              <div className="text-xs text-ink-secondary">
                <p className="font-semibold text-white">Profile Photo</p>
                <p className="mt-1">JPEG, PNG, or WebP up to 5 MB. Square photos look best.</p>
              </div>
            </div>

            {/* Custom @username Handle */}
            <div className="rounded-2xl border border-accent-violet/30 bg-accent-violet/10 p-4">
              <label
                htmlFor="profile-username"
                className="mb-1.5 block text-xs font-semibold text-white"
              >
                Custom Portfolio Handle (/@username)
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-violet" />
                  <input
                    id="profile-username"
                    type="text"
                    maxLength={24}
                    disabled={savingProfile}
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                      setUsernameStatus({ state: 'idle', message: '' });
                    }}
                    placeholder="your_art_handle"
                    className="input-field pl-9"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingProfile || usernameStatus.state === 'checking'}
                  onClick={handleCheckHandle}
                  className="btn-secondary shrink-0 py-2.5 text-xs"
                >
                  {usernameStatus.state === 'checking' ? 'Checking...' : 'Check Availability'}
                </button>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Your shareable link:{' '}
                <span className="font-medium text-white">
                  {window.location.origin}/@{usernameInput || 'your_handle'}
                </span>
              </p>
              {usernameStatus.message && (
                <p
                  className={`mt-1.5 text-xs font-medium ${
                    usernameStatus.state === 'available'
                      ? 'text-emerald-400'
                      : usernameStatus.state === 'error'
                      ? 'text-rose-400'
                      : 'text-ink-secondary'
                  }`}
                >
                  {usernameStatus.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Artist Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={50}
                  disabled={savingProfile}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-specialty"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Artistic Specialty / Headline
                </label>
                <input
                  id="profile-specialty"
                  type="text"
                  maxLength={80}
                  disabled={savingProfile}
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="e.g., Charcoal & Digital Illustrator"
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-location"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Location (Optional)
                </label>
                <input
                  id="profile-location"
                  type="text"
                  maxLength={80}
                  disabled={savingProfile}
                  value={artistLocation}
                  onChange={(e) => setArtistLocation(e.target.value)}
                  placeholder="e.g., Jaipur, India"
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-website"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Website / Social Link (Optional)
                </label>
                <input
                  id="profile-website"
                  type="url"
                  maxLength={160}
                  disabled={savingProfile}
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://instagram.com/yourhandle"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="profile-bio" className="text-xs font-semibold text-ink-primary">
                  Artist Bio
                </label>
                <span className="text-xs text-ink-muted">{bio.length}/400</span>
              </div>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={400}
                disabled={savingProfile}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell visitors about your style, mediums, and creative focus..."
                className="input-field resize-y"
              />
            </div>

            {/* Direct UPI Tip Jar Settings */}
            <div className="space-y-4 rounded-2xl border border-accent-violet/30 bg-accent-violet/5 p-4 sm:p-5">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <Coffee className="h-4 w-4 text-accent-gold" />
                  Direct Supporter Tip Jar (0% Platform Fee)
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Add your UPI ID for instant QR/app tips or an external creator support page.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-upi-id"
                    className="mb-1.5 block text-xs font-semibold text-ink-primary"
                  >
                    UPI ID (Optional)
                  </label>
                  <input
                    id="profile-upi-id"
                    type="text"
                    maxLength={80}
                    disabled={savingProfile}
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g., yourname@okaxis"
                    className="input-field"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-support-url"
                    className="mb-1.5 block text-xs font-semibold text-ink-primary"
                  >
                    External Tip Link (Optional)
                  </label>
                  <input
                    id="profile-support-url"
                    type="url"
                    maxLength={200}
                    disabled={savingProfile}
                    value={supportUrl}
                    onChange={(e) => setSupportUrl(e.target.value)}
                    placeholder="https://buymeacoffee.com/yourhandle"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-support-note"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Supporter Message (Optional)
                </label>
                <input
                  id="profile-support-note"
                  type="text"
                  maxLength={180}
                  disabled={savingProfile}
                  value={supportNote}
                  onChange={(e) => setSupportNote(e.target.value)}
                  placeholder="e.g., Every tip goes straight into sketchbooks, inks & canvas!"
                  className="input-field"
                />
              </div>
            </div>

            {/* Commissions Settings */}
            <div className="space-y-4 rounded-2xl border border-accent-gold/30 bg-accent-gold/5 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-sm font-bold text-white">
                    <Briefcase className="h-4 w-4 text-accent-gold" />
                    Open for Commissions
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Show a Request Commission button on your portfolio and receive inquiries in your
                    inbox.
                  </p>
                </div>

                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={commissionsOpen}
                    disabled={savingProfile}
                    onChange={(e) => setCommissionsOpen(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="h-6 w-11 rounded-full bg-surface-border transition peer-checked:bg-accent-gold peer-focus:ring-2 peer-focus:ring-accent-gold/50 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5" />
                </label>
              </div>

              {commissionsOpen && (
                <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-comm-rate"
                      className="mb-1.5 block text-xs font-semibold text-ink-primary"
                    >
                      Starting Price / Range (Optional)
                    </label>
                    <input
                      id="profile-comm-rate"
                      type="text"
                      maxLength={60}
                      disabled={savingProfile}
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(e.target.value)}
                      placeholder="e.g., Starting at ₹1,500 or $30"
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-comm-note"
                      className="mb-1.5 block text-xs font-semibold text-ink-primary"
                    >
                      Commission Info (Optional)
                    </label>
                    <input
                      id="profile-comm-note"
                      type="text"
                      maxLength={300}
                      disabled={savingProfile}
                      value={commissionNote}
                      onChange={(e) => setCommissionNote(e.target.value)}
                      placeholder="e.g., Custom portraits, album covers, 5–7 day delivery."
                      className="input-field"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={cancelEditing}
                disabled={savingProfile}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={savingProfile} className="btn-primary">
                {savingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="relative space-y-6">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              {/* Glowing Gradient Ring Avatar (with First-Letter Fallback Logo) */}
              <div className="shrink-0 rounded-full bg-gradient-to-tr from-[#7C3AED] via-[#D946EF] to-[#F5C451] p-[3px] shadow-glow">
                <div className="h-24 w-24 overflow-hidden rounded-full bg-canvas p-0.5">
                  {showAvatarImage ? (
                    <img
                      src={displayedAvatar}
                      alt={artist.displayName}
                      onError={() => setAvatarLoadFailed(true)}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div
                      aria-label={artist.displayName || 'Artist'}
                      className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899] font-display text-4xl font-extrabold text-white select-none"
                    >
                      {artistInitial}
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                        {artist.displayName || 'Artist'}
                      </h1>
                      {artist.username && (
                        <span className="rounded-full border border-accent-violet/35 bg-accent-violet/15 px-3 py-0.5 text-xs font-semibold text-purple-200">
                          @{artist.username}
                        </span>
                      )}
                    </div>
                    {artist.specialty && (
                      <p className="mt-1 text-sm font-medium text-accent-gold">{artist.specialty}</p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {!isOwnProfile && (
                      <FollowButton
                        artistId={resolvedUid}
                        artistName={artist.displayName || 'this artist'}
                        onFollowChange={({ followerCount: nextCount }) => {
                          setArtist((prev) =>
                            prev ? { ...prev, followerCount: nextCount } : prev
                          );
                        }}
                      />
                    )}

                    {!isOwnProfile && hasTipJar && (
                      <button
                        type="button"
                        onClick={() => setSupportModalOpen(true)}
                        className="btn-gold py-2 text-xs"
                      >
                        <Coffee className="h-3.5 w-3.5" />
                        Support Artist
                      </button>
                    )}

                    {approvedArtworks.length > 0 && (
                      <Link
                        to={`/gallery-3d?artist=${resolvedUid}`}
                        className="btn-secondary border-accent-gold/40 py-2 text-xs text-accent-gold hover:border-accent-gold hover:text-accent-gold"
                      >
                        <Box className="h-3.5 w-3.5" />
                        3D Gallery
                      </Link>
                    )}

                    {!isOwnProfile && artist.commissionsOpen && (
                      <button
                        type="button"
                        onClick={handleOpenCommissionModal}
                        className="btn-secondary border-emerald-500/40 py-2 text-xs text-emerald-300 hover:border-emerald-400"
                      >
                        <Briefcase className="h-3.5 w-3.5" />
                        Commission
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyPortfolioLink}
                      className="btn-secondary py-2 text-xs"
                    >
                      {copiedLink ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedLink ? 'Link Copied' : 'Share'}
                    </button>

                    {isOwnProfile && (
                      <>
                        <button
                          type="button"
                          onClick={startEditing}
                          className="btn-secondary py-2 text-xs"
                        >
                          <Edit3 className="h-4 w-4" />
                          Edit Profile
                        </button>
                        <Link to="/submit" className="btn-primary py-2 text-xs">
                          <Upload className="h-4 w-4" />
                          Submit Artwork
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                {/* Artist Earned Badges */}
                {badges.length > 0 && (
                  <div className="mt-3">
                    <ArtistBadges badges={badges} />
                  </div>
                )}

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                  {artist.bio || 'No bio added yet.'}
                </p>

                {/* Live Social & Portfolio Stats Row */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Users className="h-3.5 w-3.5 text-emerald-400" />
                    {followerCount} {followerCount === 1 ? 'Follower' : 'Followers'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                    <strong className="text-white">{followingCount}</strong> Following
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-white">
                    <ImageIcon className="h-3.5 w-3.5 text-accent-violet" />
                    {approvedArtworks.length}{' '}
                    {approvedArtworks.length === 1 ? 'Artwork' : 'Artworks'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-white">
                    <Heart className="h-3.5 w-3.5 text-accent-gold" />
                    {totalVotesReceived} {totalVotesReceived === 1 ? 'Vote' : 'Votes'}
                  </span>
                  {artist.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-accent-gold" />
                      {artist.location}
                    </span>
                  )}
                  {artist.websiteUrl && (
                    <a
                      href={artist.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-accent-violet hover:text-accent-gold"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Portfolio Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-accent-violet" />
                    {formatJoinedDate(artist.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Open for Commissions Strip */}
            {artist.commissionsOpen && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-5 py-3.5">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                      Open for Commissions
                    </span>
                    {artist.commissionRate && (
                      <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-accent-gold">
                        {artist.commissionRate}
                      </span>
                    )}
                  </div>
                  {artist.commissionNote && (
                    <p className="text-xs text-ink-secondary">{artist.commissionNote}</p>
                  )}
                </div>

                {!isOwnProfile && (
                  <button
                    type="button"
                    onClick={handleOpenCommissionModal}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Mail className="h-3.5 w-3.5 text-accent-gold" />
                    Send Brief
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Creator XP Level & Daily Flame Streak Card */}
      <CreatorXpCard
        artist={{ ...artist, uid: artist.uid || resolvedUid }}
        isOwnProfile={isOwnProfile}
        onXpUpdated={(res) => {
          setArtist((prev) =>
            prev
              ? {
                  ...prev,
                  xp: res.xp,
                  streakCount: res.streakCount,
                  longestStreak: res.longestStreak,
                  lastActiveDate: res.lastActiveDate,
                }
              : prev
          );
        }}
      />

      {/* Portfolio Navigation Tabs */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => selectPortfolioTab('artworks')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'artworks'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
            }`}
          >
            <Palette className="h-4 w-4" />
            All Artworks ({approvedArtworks.length})
          </button>

          <button
            type="button"
            onClick={() => selectPortfolioTab('collections')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'collections'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            Collections ({collections.length})
          </button>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => selectPortfolioTab('inquiries')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === 'inquiries'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
              }`}
            >
              <Inbox className="h-4 w-4" />
              Commission Inquiries
              {newInquiriesCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    activeTab === 'inquiries'
                      ? 'bg-white/20 text-white'
                      : 'bg-accent-gold/20 text-accent-gold'
                  }`}
                >
                  {newInquiriesCount}
                </span>
              )}
            </button>
          )}
        </div>

        {isOwnProfile && approvedArtworks.length > 0 && activeTab !== 'inquiries' && (
          <button
            type="button"
            onClick={() => {
              setEditingCollection(null);
              setCollectionModalOpen(true);
            }}
            className="btn-gold py-2 text-xs"
          >
            <FolderPlus className="h-4 w-4" />
            New Collection
          </button>
        )}
      </div>

      {/* TAB 1: ALL APPROVED ARTWORKS */}
      {activeTab === 'artworks' && (
        <section className="mt-8">
          {approvedArtworks.length > 0 ? (
            <ArtworkGrid artworks={approvedArtworks} actionLabel="View Artwork" />
          ) : (
            <EmptyState
              icon={Palette}
              title="No approved artworks yet"
              description={
                isOwnProfile
                  ? 'Submit your first artwork to start building your public portfolio.'
                  : 'This artist has not published any approved artworks yet.'
              }
              action={
                isOwnProfile ? (
                  <Link to="/submit" className="btn-primary">
                    Submit Artwork
                  </Link>
                ) : null
              }
            />
          )}
        </section>
      )}

      {/* TAB 2: PORTFOLIO COLLECTIONS */}
      {activeTab === 'collections' && (
        <section className="mt-8">
          {activeCollection ? (
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedCollectionId(null)}
                    className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-violet hover:text-accent-gold"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    All Collections
                  </button>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {activeCollection.title}
                  </h2>
                  {activeCollection.description && (
                    <p className="mt-1 text-sm text-ink-secondary">
                      {activeCollection.description}
                    </p>
                  )}
                </div>

                {isOwnProfile && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCollection(activeCollection);
                        setCollectionModalOpen(true);
                      }}
                      className="btn-secondary py-2 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Collection
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCollection(activeCollection)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {activeCollectionArtworks.length > 0 ? (
                <ArtworkGrid artworks={activeCollectionArtworks} actionLabel="View Artwork" />
              ) : (
                <EmptyState
                  icon={Layers}
                  title="No artworks in this collection"
                  description="Artworks in this collection may have been removed or unpublished."
                />
              )}
            </div>
          ) : collections.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No collections created yet"
              description={
                isOwnProfile
                  ? 'Group your approved artworks into themed series (e.g., Ink Sketches, Portraits) for a sharper portfolio.'
                  : 'This artist has not organized their work into collections yet.'
              }
              action={
                isOwnProfile && approvedArtworks.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCollection(null);
                      setCollectionModalOpen(true);
                    }}
                    className="btn-gold"
                  >
                    <FolderPlus className="h-4 w-4" />
                    Create First Collection
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {collections.map((col) => {
                const count = (col.artworkIds || []).filter((id) =>
                  approvedArtworks.some((a) => a.id === id)
                ).length;

                return (
                  <article
                    key={col.id}
                    className="card-surface group overflow-hidden border-white/10 hover:border-accent-violet/60 hover:shadow-glow"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCollectionId(col.id)}
                      className="block w-full text-left"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-elevated">
                        {col.coverImage ? (
                          <img
                            src={getThumbnailUrl(col.coverImage, 700)}
                            alt={col.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-ink-muted">
                            <Layers className="h-10 w-10" />
                          </div>
                        )}
                        <span className="absolute bottom-3 right-3 rounded-full bg-canvas/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                          {count} {count === 1 ? 'piece' : 'pieces'}
                        </span>
                      </div>

                      <div className="p-5">
                        <h3 className="font-display text-base font-bold text-white group-hover:text-accent-violet">
                          {col.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {col.description || 'Curated portfolio series.'}
                        </p>
                      </div>
                    </button>

                    {isOwnProfile && (
                      <div className="flex items-center justify-end gap-2 border-t border-white/10 px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCollection(col);
                            setCollectionModalOpen(true);
                          }}
                          className="text-xs font-medium text-ink-secondary hover:text-accent-violet"
                        >
                          Edit
                        </button>
                        <span className="text-white/15">|</span>
                        <button
                          type="button"
                          onClick={() => setDeletingCollection(col)}
                          className="text-xs font-medium text-ink-secondary hover:text-rose-400"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: OWNER-ONLY COMMISSION INQUIRIES INBOX (RECEIVED + SENT REQUESTS) */}
      {isOwnProfile && activeTab === 'inquiries' && (
        <section className="mt-8">
          {/* Sub-tabs: Received (Artist) vs Sent (Client) */}
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => selectInquirySubTab('received')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                inquiryView === 'received'
                  ? 'bg-accent-violet text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
              }`}
            >
              Received ({inquiries.length})
            </button>
            <button
              type="button"
              onClick={() => selectInquirySubTab('sent')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                inquiryView === 'sent'
                  ? 'bg-accent-gold text-[#090812] shadow-goldGlow'
                  : 'border border-white/10 bg-white/5 text-ink-secondary hover:text-white'
              }`}
            >
              Sent Requests ({sentInquiries.length})
            </button>
          </div>

          {inquiryView === 'sent' ? (
            sentInquiries.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No sent commission requests yet"
                description="When you send a commission brief to an artist, your live chat thread will appear here."
              />
            ) : (
              <div className="space-y-4">
                {sentInquiries.map((inq) => (
                  <article key={inq.id} className="card-surface border-white/10 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Link
                            to={`/artist/${inq.artistId}`}
                            className="text-base font-bold text-white hover:text-accent-gold"
                          >
                            {inq.artistName || 'Artist'}
                          </Link>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              inq.status === 'new'
                                ? 'bg-accent-gold/20 text-accent-gold'
                                : inq.status === 'replied'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-white/10 text-ink-muted'
                            }`}
                          >
                            {inq.status}
                          </span>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-accent-violet">
                            Budget: {inq.budget}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-muted">
                          Sent on {formatInquiryDate(inq.createdAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveChatInquiry(inq)}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Open Chat
                      </button>
                    </div>

                    <p className="mt-4 whitespace-pre-line rounded-xl border border-white/10 bg-canvas/60 p-4 text-sm leading-relaxed text-ink-secondary">
                      {inq.projectDetails}
                    </p>
                  </article>
                ))}
              </div>
            )
          ) : inquiries.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No commission inquiries yet"
              description={
                artist.commissionsOpen
                  ? 'Your portfolio is marked Open for Commissions. Client requests will appear here.'
                  : 'Turn on "Open for Commissions" in Edit Profile so interested clients can reach out to you.'
              }
              action={
                !artist.commissionsOpen ? (
                  <button type="button" onClick={startEditing} className="btn-gold">
                    Enable Commissions
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              {inquiries.map((inq) => {
                const isBusy = busyInquiryId === inq.id;
                return (
                  <article
                    key={inq.id}
                    className={`card-surface border-white/10 p-5 sm:p-6 ${
                      inq.status === 'new' ? 'border-accent-gold/45 bg-accent-gold/5' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-bold text-white">{inq.senderName}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              inq.status === 'new'
                                ? 'bg-accent-gold/20 text-accent-gold'
                                : inq.status === 'replied'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-white/10 text-ink-muted'
                            }`}
                          >
                            {inq.status}
                          </span>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-accent-violet">
                            Budget: {inq.budget}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-secondary">
                          Reply contact:{' '}
                          <strong className="select-all text-white">{inq.senderContact}</strong>{' '}
                          &bull; {formatInquiryDate(inq.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveChatInquiry(inq)}
                          className="btn-primary py-1.5 text-xs"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Open Chat
                        </button>
                        {inq.status !== 'replied' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleInquiryStatus(inq.id, 'replied')}
                            className="rounded-full bg-emerald-600/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-600/30 disabled:opacity-50"
                          >
                            Mark Replied
                          </button>
                        )}
                        {inq.status !== 'closed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleInquiryStatus(inq.id, 'closed')}
                            className="btn-secondary py-1.5 text-xs"
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteInquiry(inq.id)}
                          className="rounded-full border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          aria-label="Delete inquiry"
                          title="Delete inquiry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-4 whitespace-pre-line rounded-xl border border-white/10 bg-canvas/60 p-4 text-sm leading-relaxed text-ink-secondary">
                      {inq.projectDetails}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Owner-only Pending & Rejected Submissions */}
      {isOwnProfile && pendingOrRejected.length > 0 && activeTab !== 'inquiries' && (
        <section className="mt-14">
          <div className="mb-4">
            <h2 className="font-display text-xl font-bold text-white">
              Your Pending &amp; Reviewed Submissions ({pendingOrRejected.length})
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Only visible to you and platform moderators.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pendingOrRejected.map((item) => (
              <Link
                key={item.id}
                to={`/artwork/${item.id}`}
                className="card-surface flex items-center gap-4 border-white/10 p-4 hover:border-accent-violet/50"
              >
                <img
                  src={getThumbnailUrl(item.imageUrl, 200)}
                  alt={item.title}
                  className="h-16 w-16 rounded-xl bg-surface-elevated object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{item.category}</p>
                  <span
                    className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      item.status === ARTWORK_STATUS.PENDING
                        ? 'bg-accent-gold/15 text-accent-gold'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Collection Create/Edit Modal */}
      <PortfolioCollectionModal
        isOpen={collectionModalOpen}
        initialCollection={editingCollection}
        approvedArtworks={approvedArtworks}
        saving={savingCollection}
        onSave={handleSaveCollection}
        onClose={() => {
          setCollectionModalOpen(false);
          setEditingCollection(null);
        }}
      />

      {/* Commission Inquiry Modal */}
      <CommissionInquiryModal
        isOpen={commissionModalOpen}
        artist={artist}
        onClose={() => setCommissionModalOpen(false)}
      />

      {/* Real-Time Commission Chat Drawer */}
      <CommissionChatDrawer
        isOpen={Boolean(activeChatInquiry)}
        inquiry={activeChatInquiry}
        onClose={handleCloseChatDrawer}
      />

      {/* Direct Artist UPI Support Modal */}
      <SupportArtistModal
        isOpen={supportModalOpen}
        artist={artist}
        onClose={() => setSupportModalOpen(false)}
      />

      {/* Delete Collection Confirmation */}
      <ConfirmationModal
        isOpen={Boolean(deletingCollection)}
        title="Delete Collection?"
        message={`Remove the "${deletingCollection?.title}" collection? Your artworks will remain safely in your portfolio.`}
        confirmLabel="Delete Collection"
        variant="danger"
        loading={savingCollection}
        onConfirm={confirmDeleteCollection}
        onCancel={() => setDeletingCollection(null)}
      />
    </div>
  );
}
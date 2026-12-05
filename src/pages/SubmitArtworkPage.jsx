import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clapperboard,
  Hash,
  ImagePlus,
  Layers,
  Loader2,
  Palette,
  PenTool,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SUBMISSION_CATEGORIES } from '../constants/appConfig';
import {
  createArtworkSubmission,
  parseArtworkTags,
  validateImageFile,
} from '../services/artworkService';
import { getActiveChallenges, isChallengeAcceptingEntries } from '../services/challengeService';
import { parseProcessVideoUrl } from '../utils/processVideo';
import usePageMeta from '../hooks/usePageMeta';
import ImageUploader from '../components/artwork/ImageUploader';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import { awardUserXp } from '../services/gamificationService';

export default function SubmitArtworkPage() {
  usePageMeta({
    title: 'Submit Artwork',
    description:
      'Upload your original artwork, tools used, tags, process reel link, and WIP proof to SketchStartup.',
    noIndex: true,
  });

  const { user, userProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const preselectedChallengeId = searchParams.get('challenge') || '';
  const incomingPrompt = (searchParams.get('prompt') || '').trim();
  const incomingCategory = (searchParams.get('category') || '').trim();

  const initialCategory = SUBMISSION_CATEGORIES.includes(incomingCategory)
    ? incomingCategory
    : SUBMISSION_CATEGORIES[0];

  const [title, setTitle] = useState(() => (incomingPrompt ? incomingPrompt.slice(0, 100) : ''));
  const [description, setDescription] = useState(() =>
    incomingPrompt
      ? `Created for the SketchStartup Daily Sketch Prompt: "${incomingPrompt}".\n\n`
      : ''
  );
  const [category, setCategory] = useState(initialCategory);
  const [toolsUsed, setToolsUsed] = useState('');
  const [tagsInput, setTagsInput] = useState(() => (incomingPrompt ? 'daily-prompt' : ''));
  const [processVideoUrl, setProcessVideoUrl] = useState('');
  const [selectedChallengeId, setSelectedChallengeId] = useState(preselectedChallengeId);
  const [file, setFile] = useState(null);

  // WIP process proof files (max 2)
  const [wipItems, setWipItems] = useState([]);
  const wipInputRef = useRef(null);

  const [activeChallenges, setActiveChallenges] = useState([]);
  const [loadingChallenges, setLoadingChallenges] = useState(true);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittedArtworkId, setSubmittedArtworkId] = useState('');

  const parsedTags = useMemo(() => parseArtworkTags(tagsInput), [tagsInput]);
  const videoPreviewInfo = useMemo(
    () => parseProcessVideoUrl(processVideoUrl),
    [processVideoUrl]
  );

  useEffect(() => {
    let active = true;
    getActiveChallenges()
      .then((list) => {
        if (!active) return;
        const openOnly = list.filter((c) => isChallengeAcceptingEntries(c));
        setActiveChallenges(openOnly);

        if (preselectedChallengeId && !openOnly.some((c) => c.id === preselectedChallengeId)) {
          setSelectedChallengeId('');
        }
      })
      .catch((err) => {
        console.error('Could not fetch active challenges:', err);
      })
      .finally(() => {
        if (active) setLoadingChallenges(false);
      });

    return () => {
      active = false;
    };
  }, [preselectedChallengeId]);

  useEffect(() => {
    return () => {
      wipItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddWipFiles = (e) => {
    const incoming = Array.from(e.target.files || []);
    if (wipInputRef.current) wipInputRef.current.value = '';
    if (incoming.length === 0) return;

    const remainingSlots = 2 - wipItems.length;
    if (remainingSlots <= 0) {
      toast.info('You can attach up to 2 process photos.');
      return;
    }

    const accepted = [];
    for (const candidate of incoming.slice(0, remainingSlots)) {
      const validationErr = validateImageFile(candidate);
      if (validationErr) {
        toast.error(`Skipped "${candidate.name}": ${validationErr}`);
        continue;
      }
      accepted.push({
        file: candidate,
        previewUrl: URL.createObjectURL(candidate),
      });
    }

    if (accepted.length > 0) {
      setWipItems((prev) => [...prev, ...accepted]);
    }
  };

  const handleRemoveWip = (index) => {
    setWipItems((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const validateForm = () => {
    const nextErrors = {};
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      nextErrors.title = 'Title must be between 3 and 100 characters.';
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 1200) {
      nextErrors.description = 'Description must be between 10 and 1200 characters.';
    }
    if (!SUBMISSION_CATEGORIES.includes(category)) {
      nextErrors.category = 'Please choose a valid category.';
    }
    if (toolsUsed.trim().length > 120) {
      nextErrors.toolsUsed = 'Tools / medium must be 120 characters or fewer.';
    }
    if (processVideoUrl.trim() && !videoPreviewInfo.valid) {
      nextErrors.processVideoUrl = videoPreviewInfo.error;
    }
    if (!file) {
      nextErrors.file = 'Please upload your finished artwork image.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateForm()) return;

    const chosenChallenge = selectedChallengeId
      ? activeChallenges.find((c) => c.id === selectedChallengeId) || null
      : null;

    if (selectedChallengeId && (!chosenChallenge || !isChallengeAcceptingEntries(chosenChallenge))) {
      setSubmitError('The selected challenge is no longer accepting submissions.');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const created = await createArtworkSubmission({
        user,
        userProfile,
        title,
        description,
        category,
        toolsUsed,
        tagsInput,
        processVideoUrl,
        file,
        wipFiles: wipItems.map((item) => item.file),
        challenge: chosenChallenge,
        onProgress: setUploadProgress,
      });

      setSubmittedArtworkId(created.id);
      awardUserXp(user.uid, 'ARTWORK_SUBMIT').catch(() => {});
      toast.success('Artwork submitted! It is now pending moderator approval.');
    } catch (err) {
      console.error('Submission failed:', err);
      const message =
        err?.code === 'permission-denied'
          ? 'Submission rejected by Firestore rules. Verify challenge deadline and account status.'
          : err?.message || 'Failed to submit artwork. Please try again.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    wipItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setTitle('');
    setDescription('');
    setCategory(SUBMISSION_CATEGORIES[0]);
    setToolsUsed('');
    setTagsInput('');
    setProcessVideoUrl('');
    setSelectedChallengeId('');
    setFile(null);
    setWipItems([]);
    setErrors({});
    setSubmitError('');
    setUploadProgress(0);
    setSubmittedArtworkId('');
  };

  if (submittedArtworkId) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16">
        <div className="glass-panel border-emerald-500/35 p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white">Artwork Submitted!</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            Your artwork is currently <strong className="text-accent-gold">Pending Review</strong>.
            Once approved by moderators, it goes live in the gallery and enters community voting.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={`/artwork/${submittedArtworkId}`} className="btn-primary">
              View Submission
            </Link>
            <Link
              to={userProfile?.username ? `/@${userProfile.username}` : `/artist/${user.uid}`}
              className="btn-secondary"
            >
              Go to My Portfolio
            </Link>
            <button type="button" onClick={resetForm} className="btn-secondary">
              Submit Another
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Neon Header Banner */}
      <div className="glass-panel relative mb-8 overflow-hidden border-accent-violet/35 p-6 sm:p-8">
        <CosmicCanvas3D variant="ambient" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-accent-violet/25 blur-[90px]"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/40 bg-accent-violet/15 px-3 py-1 text-xs font-semibold text-purple-200">
            <Sparkles className="h-3.5 w-3.5 text-accent-gold" />
            Creator Upload Studio
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Submit Your <span className="text-gradient-brand">Artwork</span>
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Showcase your creativity with optional WIP process proof, timelapse reels, and discovery
            tags.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Main Form Column */}
        <div className="lg:col-span-8">
          {incomingPrompt && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-accent-gold/40 bg-accent-gold/10 p-4 text-xs leading-relaxed text-ink-primary">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" />
              <p>
                Pre-filled from <strong className="text-accent-gold">Daily Sketch Prompt</strong>{' '}
                with <span className="font-mono text-accent-violet">#daily-prompt</span>. Customize
                any field before submitting.
              </p>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
            >
              {submitError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="glass-panel space-y-6 border-white/10 p-6 sm:p-8"
            noValidate
          >
            <ImageUploader
              label="Finished Artwork Image"
              file={file}
              onFileSelect={(selected) => {
                setFile(selected);
                if (selected) setErrors((prev) => ({ ...prev, file: '' }));
              }}
              error={errors.file}
              disabled={submitting}
            />

            <div>
              <label
                htmlFor="art-title"
                className="mb-1.5 block text-xs font-semibold text-ink-primary"
              >
                Artwork Title <span className="text-rose-400">*</span>
              </label>
              <input
                id="art-title"
                type="text"
                required
                maxLength={100}
                disabled={submitting}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g., Monsoon Dusk in Charcoal"
                className="input-field"
              />
              {errors.title && <p className="mt-1.5 text-xs text-rose-400">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="art-category"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Category <span className="text-rose-400">*</span>
                </label>
                <select
                  id="art-category"
                  disabled={submitting}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
                >
                  {SUBMISSION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.category}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="art-challenge"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-primary"
                >
                  <Trophy className="h-3.5 w-3.5 text-accent-gold" />
                  Challenge (Optional)
                </label>
                <select
                  id="art-challenge"
                  disabled={submitting || loadingChallenges}
                  value={selectedChallengeId}
                  onChange={(e) => setSelectedChallengeId(e.target.value)}
                  className="input-field"
                >
                  <option value="">None — General Gallery Only</option>
                  {activeChallenges.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="art-tools"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-primary"
                >
                  <PenTool className="h-3.5 w-3.5 text-accent-violet" />
                  Tools / Medium Used (Optional)
                </label>
                <input
                  id="art-tools"
                  type="text"
                  maxLength={120}
                  disabled={submitting}
                  value={toolsUsed}
                  onChange={(e) => setToolsUsed(e.target.value)}
                  placeholder="e.g., Charcoal on 300gsm paper, Procreate"
                  className="input-field"
                />
                {errors.toolsUsed && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.toolsUsed}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="art-tags"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-primary"
                >
                  <Hash className="h-3.5 w-3.5 text-accent-gold" />
                  Tags (Up to 5, comma-separated)
                </label>
                <input
                  id="art-tags"
                  type="text"
                  maxLength={140}
                  disabled={submitting}
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g., portrait, charcoal, monochrome"
                  className="input-field"
                />
                {parsedTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parsedTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-accent-violet/35 bg-accent-violet/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Process Reel / Timelapse Link */}
            <div>
              <label
                htmlFor="art-process-video"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-primary"
              >
                <Clapperboard className="h-3.5 w-3.5 text-accent-violet" />
                Process Reel / Timelapse Link (Optional)
              </label>
              <input
                id="art-process-video"
                type="url"
                maxLength={240}
                disabled={submitting}
                value={processVideoUrl}
                onChange={(e) => {
                  setProcessVideoUrl(e.target.value);
                  if (errors.processVideoUrl) {
                    setErrors((prev) => ({ ...prev, processVideoUrl: '' }));
                  }
                }}
                placeholder="https://instagram.com/reel/... or https://youtube.com/shorts/..."
                className="input-field"
              />
              {errors.processVideoUrl ? (
                <p className="mt-1.5 text-xs text-rose-400">{errors.processVideoUrl}</p>
              ) : processVideoUrl.trim() && videoPreviewInfo.valid ? (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Detected: {videoPreviewInfo.label}{' '}
                  {videoPreviewInfo.embedUrl ? '(inline player enabled)' : '(external link)'}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-ink-muted">
                  Attach your Instagram Reel, YouTube Short, or timelapse video so viewers can watch
                  your making process and follow your channel.
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="art-description" className="text-xs font-semibold text-ink-primary">
                  Description <span className="text-rose-400">*</span>
                </label>
                <span className="text-xs text-ink-muted">{description.length}/1200</span>
              </div>
              <textarea
                id="art-description"
                rows={4}
                required
                maxLength={1200}
                disabled={submitting}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
                }}
                placeholder="Tell us about your artwork, technique, and inspiration..."
                className="input-field resize-y"
              />
              {errors.description && (
                <p className="mt-1.5 text-xs text-rose-400">{errors.description}</p>
              )}
            </div>

            {/* WIP Process Proof */}
            <div className="rounded-2xl border border-white/10 bg-[#0A0814]/80 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-xs font-bold text-white">
                    <Layers className="h-4 w-4 text-accent-gold" />
                    Work-in-Progress (WIP) Proof (Optional — Max 2)
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Unlocks the interactive Before/After Split Slider on your artwork page.
                  </p>
                </div>

                {wipItems.length < 2 && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => wipInputRef.current?.click()}
                    className="btn-secondary py-2 text-xs"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Add WIP ({wipItems.length}/2)
                  </button>
                )}
                <input
                  ref={wipInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleAddWipFiles}
                  className="hidden"
                />
              </div>

              {wipItems.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {wipItems.map((item, idx) => (
                    <div
                      key={item.previewUrl}
                      className="relative overflow-hidden rounded-xl border border-white/10 bg-surface"
                    >
                      <img
                        src={item.previewUrl}
                        alt={`Process stage ${idx + 1}`}
                        className="h-36 w-full object-cover"
                      />
                      <div className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="font-semibold text-ink-secondary">Stage {idx + 1}</span>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleRemoveWip(idx)}
                          className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {submitting && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-ink-secondary">
                  <span>Uploading artwork &amp; process photos...</span>
                  <span className="font-bold text-accent-violet">{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#D946EF] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => navigate(-1)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary px-7">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Submit Artwork
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Studio Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="glass-panel border-accent-violet/35 p-6">
            <h2 className="font-display text-base font-bold text-white">
              What Happens After Upload?
            </h2>
            <ul className="mt-4 space-y-3.5 text-xs leading-relaxed text-ink-secondary">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-violet/20 text-accent-violet">
                  <Palette className="h-4 w-4" />
                </span>
                <span>
                  <strong className="text-white">Auto Color Palette:</strong> We automatically
                  extract 5 dominant Hex swatches from your piece.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-gold/20 text-accent-gold">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <span>
                  <strong className="text-white">WIP Split Reveal &amp; Reels:</strong> Attach WIP
                  shots or a process reel to show your craft step-by-step.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span>
                  <strong className="text-white">Human Moderation:</strong> Moderators review every
                  submission for originality before publishing.
                </span>
              </li>
            </ul>
          </div>

          <div className="card-surface border-white/10 p-6">
            <h3 className="font-display text-sm font-bold text-white">Originality Checklist</h3>
            <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-ink-secondary">
              <li>Only upload original human-made sketches, paintings, or digital art.</li>
              <li>Use clear lighting and crisp framing (JPG, PNG, or WebP up to 5 MB).</li>
              <li>Include 3–5 descriptive tags so collectors and fans can find your work.</li>
            </ul>
            <Link
              to="/guidelines"
              className="mt-4 inline-block text-xs font-semibold text-accent-violet hover:text-accent-gold"
            >
              Read full Community Guidelines &rarr;
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
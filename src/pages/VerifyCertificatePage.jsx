import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  ShieldCheck,
  Trophy,
  User,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { getCertificateById } from '../services/certificateService';
import { downloadCertificatePng } from '../utils/certificateGenerator';
import { getThumbnailUrl } from '../utils/cloudinaryOptimize';
import usePageMeta from '../hooks/usePageMeta';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

function formatDate(timestamp) {
  if (!timestamp) return 'Verified';
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function VerifyCertificatePage() {
  const { certId } = useParams();
  const toast = useToast();

  const [certificate, setCertificate] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  usePageMeta({
    title: certificate
      ? `Verified Certificate: ${certificate.artistName} (${certificate.awardTitle})`
      : 'Verify Official Certificate',
    description: certificate
      ? `Official SketchStartup credential ${certificate.certId || certificate.id} awarded for "${certificate.challengeTitle}".`
      : 'Verify the authenticity of an official SketchStartup challenge certificate.',
    image: certificate?.artworkImageUrl || undefined,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getCertificateById(certId)
      .then(async (data) => {
        if (!active) return;
        if (!data) {
          setError(`No official SketchStartup certificate found for ID "${certId}".`);
          return;
        }
        setCertificate(data);

        const verifyFullUrl = `${window.location.origin}/verify/${data.certId || data.id}`;
        const generatedQr = await QRCode.toDataURL(verifyFullUrl, {
          width: 180,
          margin: 1,
          color: { dark: '#0B0B0F', light: '#FFFFFF' },
        }).catch(() => '');

        if (active) setQrUrl(generatedQr);
      })
      .catch(() => {
        if (active) setError('Unable to verify this certificate right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [certId]);

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Verification URL copied!');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(url);
    }
  };

  const handleDownload = async () => {
    if (!certificate) return;
    setDownloading(true);
    try {
      await downloadCertificatePng(certificate);
      toast.success('Certificate PNG downloaded!');
    } catch (err) {
      toast.error(err?.message || 'Failed to download certificate.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying certificate authenticity..." />;
  }

  if (error || !certificate) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorMessage
          title="Certificate Not Verified"
          message={error || 'This certificate ID is invalid or does not exist in our records.'}
        />
        <div className="mt-6 text-center">
          <Link to="/challenges" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Explore Official Challenges
          </Link>
        </div>
      </div>
    );
  }

  const isWinner = certificate.rank && certificate.rank <= 3;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Authentic Verification Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-emerald-200">Verified Official Certificate</p>
            <p className="text-xs text-emerald-300/80">
              Credential ID{' '}
              <span className="font-mono font-semibold">
                {certificate.certId || certificate.id}
              </span>{' '}
              is authentic and issued by SketchStartup.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleCopyLink} className="btn-secondary py-2 text-xs">
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="btn-gold py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Exporting...' : 'Download PNG'}
          </button>
        </div>
      </div>

      {/* Credential Showcase Card */}
      <article
        className={`card-surface overflow-hidden ${
          isWinner ? 'border-accent-gold/50 shadow-goldGlow' : 'border-accent-violet/40 shadow-glow'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Details */}
          <div className="space-y-6 p-6 sm:p-8 lg:col-span-7">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-wider ${
                isWinner
                  ? 'border-accent-gold/50 bg-accent-gold/15 text-accent-gold'
                  : 'border-accent-violet/45 bg-accent-violet/15 text-accent-violet'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {certificate.awardTitle}
            </span>

            <div>
              <p className="text-xs uppercase tracking-widest text-ink-muted">Presented To</p>
              <h1 className="mt-1 text-3xl font-extrabold text-ink-primary sm:text-4xl">
                {certificate.artistName}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {certificate.subtitle}
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-surface-border bg-canvas/60 p-4 text-xs">
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Trophy className="h-3.5 w-3.5 text-accent-gold" />
                  Challenge
                </span>
                <Link
                  to={`/challenges/${certificate.challengeId}`}
                  className="font-semibold text-ink-primary hover:text-accent-violet"
                >
                  {certificate.challengeTitle}
                </Link>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-ink-muted">Submitted Artwork</span>
                <Link
                  to={`/artwork/${certificate.artworkId}`}
                  className="font-semibold text-accent-gold hover:underline"
                >
                  {certificate.artworkTitle}
                </Link>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-ink-muted">Final Rank</span>
                <span className="font-bold text-ink-primary">
                  #{certificate.rank} of {certificate.totalEntries} approved entries
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Heart className="h-3.5 w-3.5 text-accent-violet" />
                  Verified Votes
                </span>
                <span className="font-bold text-ink-primary">{certificate.voteCount ?? 0}</span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Calendar className="h-3.5 w-3.5 text-accent-violet" />
                  Date Issued
                </span>
                <span className="font-semibold text-ink-primary">
                  {formatDate(certificate.issuedAt)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link to={`/artist/${certificate.artistId}`} className="btn-secondary py-2 text-xs">
                <User className="h-3.5 w-3.5" />
                View Artist Portfolio
              </Link>
              <Link to={`/artwork/${certificate.artworkId}`} className="btn-secondary py-2 text-xs">
                Inspect Artwork
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Panel: Artwork Preview + Verification QR */}
          <div className="flex flex-col justify-between gap-6 border-t border-surface-border bg-surface-elevated/40 p-6 lg:col-span-5 lg:border-l lg:border-t-0">
            <div className="overflow-hidden rounded-2xl border border-surface-border bg-canvas">
              {certificate.artworkImageUrl ? (
                <img
                  src={getThumbnailUrl(certificate.artworkImageUrl, 700)}
                  alt={certificate.artworkTitle}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-xs text-ink-muted">
                  Artwork Thumbnail
                </div>
              )}
            </div>

            {qrUrl && (
              <div className="flex items-center gap-4 rounded-2xl border border-surface-border bg-canvas/70 p-4">
                <img
                  src={qrUrl}
                  alt="Certificate Verification QR Code"
                  className="h-20 w-20 shrink-0 rounded-lg bg-white p-1"
                />
                <div className="min-w-0 text-xs">
                  <p className="font-bold text-ink-primary">Scan to Verify</p>
                  <p className="mt-1 leading-relaxed text-ink-muted">
                    Scan this QR code anytime to confirm this award record directly on SketchStartup.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
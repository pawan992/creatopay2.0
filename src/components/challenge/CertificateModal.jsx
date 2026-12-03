import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Check, Copy, Download, ExternalLink, Loader2, ShieldCheck, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  downloadCertificatePng,
  generateCertificateDataUrl,
} from '../../utils/certificateGenerator';

export default function CertificateModal({ isOpen, certificate, onClose }) {
  const toast = useToast();
  const [previewUrl, setPreviewUrl] = useState('');
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !certificate) return;
    let active = true;
    setRendering(true);
    setError('');

    generateCertificateDataUrl(certificate)
      .then((url) => {
        if (active) setPreviewUrl(url);
      })
      .catch((err) => {
        console.error('Certificate render error:', err);
        if (active) setError('Could not generate certificate preview.');
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, certificate]);

  if (!isOpen || !certificate) return null;

  const certId = certificate.certId || certificate.id;
  const verifyPath = `/verify/${certId}`;
  const verifyFullUrl = `${window.location.origin}${verifyPath}`;

  const handleCopyVerifyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verifyFullUrl);
      setCopied(true);
      toast.success('Verification link copied! Share it on LinkedIn or Instagram.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(verifyFullUrl);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCertificatePng(certificate);
      toast.success('Official HD Certificate PNG downloaded!');
    } catch (err) {
      toast.error(err?.message || 'Could not download certificate.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-surface-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-accent-gold" />
            <div>
              <h2 id="certificate-modal-title" className="text-base font-bold text-ink-primary">
                Official Verifiable Certificate
              </h2>
              <p className="font-mono text-xs text-accent-violet">{certId}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink-primary"
            aria-label="Close certificate modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-center rounded-2xl border border-surface-border bg-canvas p-4">
            {rendering ? (
              <div className="flex aspect-[1920/1357] w-full max-w-2xl flex-col items-center justify-center gap-2 text-xs text-ink-secondary">
                <Loader2 className="h-7 w-7 animate-spin text-accent-gold" />
                Generating HD certificate &amp; QR code...
              </div>
            ) : error ? (
              <div className="py-16 text-center text-xs text-rose-400">{error}</div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={`Official Certificate ${certId}`}
                className="w-full max-w-3xl rounded-xl border border-surface-border shadow-2xl"
              />
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Scannable QR &amp; public verification URL: <strong className="font-mono">{verifyPath}</strong>
            </span>
            <Link
              to={verifyPath}
              onClick={onClose}
              className="inline-flex items-center gap-1 font-semibold text-accent-gold hover:underline"
            >
              Open Verify Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-surface-border px-6 py-4">
          <button
            type="button"
            onClick={handleCopyVerifyUrl}
            className="btn-secondary"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? 'Verify Link Copied' : 'Copy Verify Link'}
          </button>

          <button
            type="button"
            disabled={rendering || downloading || Boolean(error)}
            onClick={handleDownload}
            className="btn-gold"
          >
            {downloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Exporting PNG...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download HD PNG
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
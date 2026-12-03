import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { validateImageFile } from '../../services/artworkService';

export default function ImageUploader({
  file,
  onFileSelect,
  error,
  disabled = false,
  label = 'Artwork Image',
  helperText = 'JPEG, PNG, or WebP up to 5 MB.',
}) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleIncomingFile = (incoming) => {
    if (!incoming) return;
    const validationError = validateImageFile(incoming);
    if (validationError) {
      setLocalError(validationError);
      onFileSelect(null);
      return;
    }
    setLocalError('');
    onFileSelect(incoming);
  };

  const handleInputChange = (e) => {
    const selected = e.target.files?.[0];
    handleIncomingFile(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    handleIncomingFile(dropped);
  };

  const handleClear = () => {
    setLocalError('');
    onFileSelect(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const displayError = localError || error;

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-ink-primary">
        {label} <span className="text-rose-400">*</span>
      </label>

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-2xl border border-surface-border bg-canvas">
          <img
            src={previewUrl}
            alt="Artwork preview"
            className="max-h-96 w-full object-contain bg-canvas"
          />
          <div className="flex items-center justify-between border-t border-surface-border bg-surface-elevated px-4 py-3 text-xs">
            <div className="min-w-0 pr-3">
              <p className="truncate font-medium text-ink-primary">{file?.name}</p>
              <p className="text-ink-muted">
                {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : ''}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="btn-secondary py-1.5 text-xs"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Change
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !disabled && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
            dragActive
              ? 'border-accent-violet bg-accent-violet/10'
              : 'border-surface-border bg-canvas/60 hover:border-accent-violet/60 hover:bg-surface-elevated/40'
          } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-surface-border bg-surface-elevated text-accent-violet">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-ink-primary">
            Click to upload or drag and drop
          </p>
          <p className="mt-1 text-xs text-ink-muted">{helperText}</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        disabled={disabled}
        className="hidden"
      />

      {displayError && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-400">
          {displayError}
        </p>
      )}
    </div>
  );
}
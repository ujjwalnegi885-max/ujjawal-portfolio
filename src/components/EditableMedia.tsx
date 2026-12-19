import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Trash2, Video, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { saveMediaBlob } from '../lib/storage';

export type MediaReplaceKind = 'image' | 'video' | 'url';

interface EditableMediaOverlayProps {
  label: string;
  accept: 'image' | 'video' | 'both';
  onReplace: (newRef: string, kind: MediaReplaceKind) => void;
  onRemove?: () => void;
  positionClass?: string;
  compact?: boolean;
}

export const EditableMediaOverlay: React.FC<EditableMediaOverlayProps> = ({
  label,
  accept,
  onReplace,
  onRemove,
  positionClass = 'top-3 right-3',
  compact = false,
}) => {
  const { editMode, notify } = usePortfolio();
  const [urlDialogOpen, setUrlDialogOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!editMode) return null;

  const acceptAttr =
    accept === 'image'
      ? 'image/*'
      : accept === 'video'
      ? 'video/mp4,video/webm,video/quicktime,.mov,.mp4,.webm'
      : 'image/*,video/mp4,video/webm,video/quicktime,.mov,.mp4,.webm';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
      const idbRef = await saveMediaBlob(file, { name: file.name, type: file.type });
      onReplace(idbRef, isVideo ? 'video' : 'image');
      notify(`${label} saved permanently`, 'success');
    } catch {
      notify(`Could not save ${label}`, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <>
      <div
        className={`absolute ${positionClass} z-30 flex items-center gap-1.5`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileRef}
          type="file"
          accept={acceptAttr}
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[#090909]/92 text-[#F5F5F5] border border-[var(--accent)]/70 rounded hover:bg-[var(--accent)] hover:text-[#090909] transition-colors backdrop-blur-md cursor-pointer whitespace-nowrap"
          title={`Upload / Replace ${label}`}
        >
          {accept === 'video' ? <Video className="w-3.5 h-3.5" /> : <ImagePlus className="w-3.5 h-3.5" />}
          <span>{uploading ? 'Saving...' : compact ? label : `Replace ${label}`}</span>
        </button>
        <button
          type="button"
          onClick={() => setUrlDialogOpen(true)}
          className="p-1.5 bg-[#090909]/90 text-[#F5F5F5] border border-white/20 rounded hover:border-[var(--accent)] transition-colors backdrop-blur-md cursor-pointer"
          title="Set URL"
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={() => {
              onRemove();
              notify(`${label} removed`, 'info');
            }}
            className="p-1.5 bg-[#090909]/90 text-red-400 border border-red-400/30 rounded hover:bg-red-500 hover:text-white transition-colors backdrop-blur-md cursor-pointer"
            title={`Remove ${label}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {urlDialogOpen && (
        <div
          className="fixed inset-0 z-[1100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setUrlDialogOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-[#151515] border border-white/15 rounded-lg p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-[#F5F5F5]">Set {label} URL</h4>
              <button
                type="button"
                onClick={() => setUrlDialogOpen(false)}
                className="text-[#A0A0A0] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://... (MP4, YouTube, Vimeo, or image URL)"
              className="w-full px-3 py-2.5 text-sm bg-[#090909] border border-white/15 rounded text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)] mb-4"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUrlDialogOpen(false)}
                className="px-3.5 py-2 text-xs text-[#A0A0A0] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (urlInput.trim()) {
                    const isDirectVideo = /\.(mp4|webm|mov|m4v)(\?|$)|youtube\.com|youtu\.be|vimeo\.com/i.test(
                      urlInput.trim()
                    );
                    onReplace(urlInput.trim(), isDirectVideo ? 'video' : 'url');
                    notify(`${label} URL updated`, 'success');
                  }
                  setUrlDialogOpen(false);
                  setUrlInput('');
                }}
                className="px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
              >
                Apply URL
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

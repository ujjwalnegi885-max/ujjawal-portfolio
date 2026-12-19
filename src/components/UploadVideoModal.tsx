import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Film, ImagePlus, Link2, Upload, X } from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { IMG_HERO_POSTER } from '../data/defaults';
import { saveMediaBlob } from '../lib/storage';
import {
  captureFrameThumbnail,
  extractVideoMetadata,
  parseVideoSource,
} from '../lib/videoUtils';
import {
  VIDEO_CATEGORIES,
  type AspectRatio,
  type VideoCategory,
  type VideoProject,
} from '../types/portfolio';

const ASPECT_OPTIONS: AspectRatio[] = ['16:9', '9:16', '1:1', '4:5', '21:9'];

export const UploadVideoModal: React.FC = () => {
  const {
    uploadModalOpen,
    setUploadModalOpen,
    editingProject,
    setEditingProject,
    updateState,
    notify,
  } = usePortfolio();

  const [mode, setMode] = useState<'file' | 'url'>('file');
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [thumbnailRef, setThumbnailRef] = useState('');

  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [category, setCategory] = useState<VideoCategory>('Brand Commercials');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState('01:00');
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [role, setRole] = useState('Editor & Colorist');
  const [softwareText, setSoftwareText] = useState('Premiere Pro, After Effects, DaVinci Resolve');
  const [description, setDescription] = useState('');
  const [creativeBrief, setCreativeBrief] = useState('');
  const [featured, setFeatured] = useState(false);
  const [published, setPublished] = useState(true);
  const [detectedNote, setDetectedNote] = useState('');

  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const resolvedEditingThumb = useResolvedMediaUrl(editingProject?.thumbnailUrl);

  useEffect(() => {
    if (!uploadModalOpen) return;
    if (editingProject) {
      setTitle(editingProject.title);
      setClient(editingProject.client);
      setCategory(editingProject.category);
      setYear(editingProject.year);
      setAspectRatio(editingProject.aspectRatio);
      setDuration(editingProject.duration);
      setDurationSeconds(editingProject.durationSeconds || 60);
      setRole(editingProject.role);
      setSoftwareText(editingProject.softwareUsed.join(', '));
      setDescription(editingProject.description);
      setCreativeBrief(editingProject.creativeBrief);
      setFeatured(editingProject.featured);
      setPublished(editingProject.published);
      setThumbnailRef(editingProject.thumbnailUrl);
      setThumbnailPreview(resolvedEditingThumb || editingProject.thumbnailUrl);
      if (editingProject.videoUrl && !editingProject.videoUrl.startsWith('idb:')) {
        setMode('url');
        setVideoUrlInput(editingProject.videoUrl);
      } else {
        setMode('file');
        setVideoUrlInput('');
      }
    } else {
      setTitle('');
      setClient('');
      setCategory('Brand Commercials');
      setYear(String(new Date().getFullYear()));
      setAspectRatio('16:9');
      setDuration('01:00');
      setDurationSeconds(60);
      setRole('Editor & Colorist');
      setSoftwareText('Premiere Pro, After Effects, DaVinci Resolve');
      setDescription('');
      setCreativeBrief('');
      setFeatured(false);
      setPublished(true);
      setVideoFile(null);
      setLocalPreviewUrl('');
      setVideoUrlInput('');
      setThumbnailPreview('');
      setThumbnailRef('');
      setDetectedNote('');
      setProgress(0);
    }
  }, [uploadModalOpen, editingProject, resolvedEditingThumb]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const handleClose = () => {
    setUploadModalOpen(false);
    setEditingProject(null);
  };

  const ingestVideoFile = async (file: File) => {
    if (!/video\/(mp4|webm|quicktime)|\.mov$|\.mp4$|\.webm$/i.test(file.type + file.name)) {
      notify('Please upload an MP4, WebM, or MOV video file', 'error');
      return;
    }
    setVideoFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const tempUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(tempUrl);
    setProgress(25);

    try {
      const meta = await extractVideoMetadata(file);
      setAspectRatio(meta.aspectRatio);
      setDuration(meta.durationLabel);
      setDurationSeconds(Math.round(meta.durationSeconds));
      setDetectedNote(
        `Auto-detected ${meta.width}×${meta.height} (${meta.aspectRatio}) · ${meta.durationLabel}`
      );
      setProgress(100);
    } catch {
      setDetectedNote('Video loaded — set aspect ratio and duration manually if needed');
      setProgress(100);
    }
  };

  const handleCaptureFrame = () => {
    if (!previewVideoRef.current) return;
    const dataUrl = captureFrameThumbnail(previewVideoRef.current);
    if (dataUrl) {
      setThumbnailPreview(dataUrl);
      setThumbnailRef(dataUrl);
      notify('Frame captured as thumbnail', 'success');
    } else {
      notify('Scrub video to a loaded frame first', 'error');
    }
  };

  const handleCustomThumb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const idbRef = await saveMediaBlob(file, { name: file.name, type: file.type });
      setThumbnailRef(idbRef);
      setThumbnailPreview(URL.createObjectURL(file));
      notify('Custom thumbnail ready', 'success');
    } catch {
      notify('Failed to load thumbnail', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Please enter a project title', 'error');
      return;
    }

    setSaving(true);
    setProgress(35);

    try {
      let finalVideoRef = editingProject?.videoUrl || '';
      let sourceType: VideoProject['sourceType'] = editingProject?.sourceType || 'showcase';

      if (mode === 'file' && videoFile) {
        setProgress(65);
        finalVideoRef = await saveMediaBlob(videoFile, {
          name: videoFile.name,
          type: videoFile.type,
        });
        sourceType = 'local';
      } else if (mode === 'url' && videoUrlInput.trim()) {
        finalVideoRef = videoUrlInput.trim();
        const parsed = parseVideoSource(finalVideoRef);
        sourceType =
          parsed.type === 'youtube' ? 'youtube' : parsed.type === 'vimeo' ? 'vimeo' : 'url';
      }

      setProgress(88);

      // Auto-capture current frame if no custom thumbnail was chosen
      let finalThumb = thumbnailRef || editingProject?.thumbnailUrl || '';
      if (!finalThumb && previewVideoRef.current) {
        const autoShot = captureFrameThumbnail(previewVideoRef.current);
        if (autoShot) finalThumb = autoShot;
      }
      if (!finalThumb) finalThumb = IMG_HERO_POSTER;

      const projectPayload: VideoProject = {
        id: editingProject?.id || `proj-${Date.now()}`,
        title: title.trim(),
        client: client.trim() || 'Independent',
        category,
        duration: duration.trim() || '00:00',
        durationSeconds,
        year: year.trim() || String(new Date().getFullYear()),
        aspectRatio,
        videoUrl: finalVideoRef,
        thumbnailUrl: finalThumb,
        description: description.trim() || 'Custom edited video cut stored permanently in IndexedDB.',
        creativeBrief: creativeBrief.trim(),
        role: role.trim() || 'Editor',
        softwareUsed: softwareText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        btsImages: editingProject?.btsImages || [],
        featured,
        published,
        createdAt: editingProject?.createdAt || new Date().toISOString(),
        sourceType,
      };

      updateState((prev) => ({
        ...prev,
        projects: editingProject
          ? prev.projects.map((p) => (p.id === editingProject.id ? projectPayload : p))
          : [projectPayload, ...prev.projects],
      }));

      setProgress(100);
      notify(
        editingProject
          ? 'Project updated permanently'
          : 'Video uploaded & stored permanently in IndexedDB',
        'success'
      );
      handleClose();
    } catch {
      notify('Upload failed — please try a smaller file or direct URL', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!uploadModalOpen) return null;

  const inputCls =
    'w-full px-3 py-2 text-xs md:text-sm bg-[#090909] border border-white/15 rounded-md text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)]';

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/85 backdrop-blur-md overflow-y-auto p-4 md:p-6 flex items-start justify-center"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#131313] border border-white/15 rounded-xl overflow-hidden shadow-2xl my-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#F5F5F5]">
              {editingProject ? 'Edit Video Project' : 'Upload Video Project'}
            </h2>
            <p className="text-[11px] text-[#A0A0A0]">
              Stored permanently in IndexedDB — survives refreshes until explicitly deleted
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-[#A0A0A0] hover:text-white cursor-pointer"
            aria-label="Close upload modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left: Video Source & Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-1 bg-[#090909] p-1 rounded-md border border-white/10">
              <button
                type="button"
                onClick={() => setMode('file')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded cursor-pointer transition-colors ${
                  mode === 'file' ? 'bg-[var(--accent)] text-[#090909]' : 'text-[#A0A0A0]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>File Upload</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('url')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded cursor-pointer transition-colors ${
                  mode === 'url' ? 'bg-[var(--accent)] text-[#090909]' : 'text-[#A0A0A0]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Video URL</span>
              </button>
            </div>

            {mode === 'file' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) ingestVideoFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                  dragging
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                    : 'border-white/20 bg-[#0b0b0b] hover:border-white/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mov"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) ingestVideoFile(file);
                  }}
                  className="hidden"
                />
                <Film className="w-7 h-7 text-[var(--accent)] mx-auto mb-2.5" />
                <p className="text-xs font-medium text-[#F5F5F5]">
                  {videoFile ? videoFile.name : 'Drop MP4, WebM, or MOV here'}
                </p>
                <p className="text-[11px] text-[#A0A0A0] mt-1">
                  or click to browse from your device
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1.5">
                  YouTube, Vimeo, or Direct MP4 URL
                </label>
                <input
                  type="url"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or https://.../video.mp4"
                  className={inputCls}
                />
              </div>
            )}

            {/* Progress Bar */}
            {progress > 0 && (
              <div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {detectedNote && (
                  <p className="text-[11px] text-[var(--accent)] mt-1.5">{detectedNote}</p>
                )}
              </div>
            )}

            {/* Live Video Preview + Frame Capture */}
            {localPreviewUrl && (
              <div className="space-y-2">
                <video
                  ref={previewVideoRef}
                  src={localPreviewUrl}
                  controls
                  muted
                  playsInline
                  className="w-full max-h-48 rounded-md bg-black object-contain border border-white/10"
                />
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded border border-white/20 text-[#F5F5F5] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Capture Current Frame as Thumbnail</span>
                </button>
              </div>
            )}

            {/* Thumbnail Preview / Upload */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#A0A0A0]">Cover Thumbnail</span>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustomThumb}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => thumbInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>Upload Image</span>
                </button>
              </div>
              {thumbnailPreview && (
                <div className="aspect-video rounded overflow-hidden bg-black border border-white/10">
                  <img
                    src={thumbnailPreview}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right: Metadata Fields */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Midnight Cut — Launch Film"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Client / Brand</label>
                <input
                  type="text"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  placeholder="Studio / Brand Name"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="col-span-2">
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VideoCategory)}
                  className={inputCls}
                >
                  {VIDEO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Aspect Ratio</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                  className={inputCls}
                >
                  {ASPECT_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Duration</label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="01:24"
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Year</label>
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Role</label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Lead Editor & Colorist"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">
                Software Used (comma-separated)
              </label>
              <input
                type="text"
                value={softwareText}
                onChange={(e) => setSoftwareText(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief editorial summary of the cut and visual pacing..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Creative Brief</label>
              <textarea
                rows={2}
                value={creativeBrief}
                onChange={(e) => setCreativeBrief(e.target.value)}
                placeholder="Goal, audience mood, or narrative direction..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="flex items-center gap-2 text-xs text-[#F5F5F5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-[#D4FF3F]"
                />
                <span>Feature in flagship showcase</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#F5F5F5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="accent-[#D4FF3F]"
                />
                <span>Published publicly</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#0d0d0d] border-t border-white/10 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs text-[#A0A0A0] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Saving to IndexedDB...' : editingProject ? 'Save Changes' : 'Save Video Project'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

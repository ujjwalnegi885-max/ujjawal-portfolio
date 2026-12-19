import React, { useMemo, useRef, useState } from 'react';
import {
  Eye,
  Grid2x2,
  LayoutDashboard,
  Pencil,
  Play,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { saveMediaBlob } from '../lib/storage';
import { extractVideoMetadata, getAspectClass, parseVideoSource } from '../lib/videoUtils';
import {
  VIDEO_CATEGORIES,
  type PortfolioViewMode,
  type VideoCategory,
  type VideoProject,
} from '../types/portfolio';
import { EditableText } from './EditableText';

interface VideoCardProps {
  project: VideoProject;
  forceAspect?: string;
}

const VideoCard: React.FC<VideoCardProps> = ({ project, forceAspect }) => {
  const {
    editMode,
    updateState,
    openDetail,
    openLightbox,
    setEditingProject,
    setUploadModalOpen,
    deleteProject,
    notify,
  } = usePortfolio();
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [uploadingQuick, setUploadingQuick] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const quickFileRef = useRef<HTMLInputElement>(null);

  const thumbSrc = useResolvedMediaUrl(project.thumbnailUrl);
  const videoSrc = useResolvedMediaUrl(project.videoUrl);
  const parsed = parseVideoSource(videoSrc);
  const canHoverPlayVideo = Boolean(videoSrc) && parsed.type === 'direct';

  const handleMouseEnter = () => {
    setHovered(true);
    if (videoRef.current && canHoverPlayVideo) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleQuickReplaceMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQuick(true);
    try {
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
      const idbRef = await saveMediaBlob(file, { name: file.name, type: file.type });

      if (isVideo) {
        let nextAspect = project.aspectRatio;
        let nextDuration = project.duration;
        let nextDurationSec = project.durationSeconds;
        try {
          const meta = await extractVideoMetadata(file);
          nextAspect = meta.aspectRatio;
          nextDuration = meta.durationLabel;
          nextDurationSec = Math.round(meta.durationSeconds);
        } catch {
          // keep existing metadata if browser can't decode header
        }
        updateState((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === project.id
              ? {
                  ...p,
                  videoUrl: idbRef,
                  aspectRatio: nextAspect,
                  duration: nextDuration,
                  durationSeconds: nextDurationSec,
                  sourceType: 'local',
                }
              : p
          ),
        }));
        notify(`Video replaced on "${project.title}"`, 'success');
      } else {
        setImgError(false);
        updateState((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === project.id ? { ...p, thumbnailUrl: idbRef } : p
          ),
        }));
        notify(`Thumbnail replaced on "${project.title}"`, 'success');
      }
    } catch {
      notify('Could not replace media', 'error');
    } finally {
      setUploadingQuick(false);
      e.target.value = '';
    }
  };

  const aspectCls = forceAspect || getAspectClass(project.aspectRatio);

  return (
    <article
      className="group relative flex flex-col break-inside-avoid mb-7"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Media Frame */}
      <div
        onClick={() => {
          if (!editMode) openDetail(project.id);
        }}
        className={`relative w-full ${aspectCls} overflow-hidden rounded-lg bg-[var(--bg-secondary)] ${
          editMode ? '' : 'cursor-pointer'
        } border border-white/[0.06] group-hover:border-white/20 transition-colors`}
      >
        {/* Thumbnail Base */}
        {thumbSrc && !imgError ? (
          <img
            src={thumbSrc}
            alt={project.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
              hovered && !canHoverPlayVideo ? 'animate-hover-reel' : 'group-hover:scale-[1.03]'
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1d1d1d] to-[#0c0c0c] p-6 text-center">
            <span className="font-heading text-lg font-semibold text-white/65">
              {project.title}
            </span>
          </div>
        )}

        {/* Real Muted Hover Video Preview */}
        {canHoverPlayVideo && (
          <video
            ref={videoRef}
            src={videoSrc}
            muted
            loop
            playsInline
            preload="metadata"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              hovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        )}

        {/* Subtle Scrim on Hover */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-60 group-hover:opacity-90 transition-opacity duration-300 pointer-events-none"
          aria-hidden="true"
        />

        {/* Center Play Affordance */}
        {!editMode && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openLightbox(project.id);
              }}
              aria-label={`Play ${project.title}`}
              className="pointer-events-auto w-13 h-13 rounded-full bg-[#090909]/70 border border-white/25 text-white flex items-center justify-center backdrop-blur-md opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 hover:bg-[var(--accent)] hover:text-[#090909] hover:border-[var(--accent)] transition-all duration-200 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </button>
          </div>
        )}

        {/* Minimal Unboxed Duration & Ratio Footer inside frame */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-medium text-white/85">
          <span className="tabular-nums pointer-events-none">{project.aspectRatio}</span>
          <EditableText
            id={`proj.${project.id}.duration`}
            label="Duration"
            value={project.duration}
            onChange={(val) =>
              updateState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === project.id ? { ...p, duration: val } : p
                ),
              }))
            }
            className="tabular-nums"
          />
        </div>

        {/* Edit Mode Inline Controls */}
        {editMode && (
          <div
            className="absolute top-2.5 right-2.5 left-2.5 z-20 flex flex-wrap items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              ref={quickFileRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mov,image/*"
              onChange={handleQuickReplaceMedia}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => quickFileRef.current?.click()}
              disabled={uploadingQuick}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded bg-[#090909]/92 border border-[var(--accent)]/70 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#090909] transition-colors cursor-pointer"
              title="Upload Video or Replace Thumbnail"
            >
              <Upload className="w-3 h-3" />
              <span>{uploadingQuick ? 'Saving...' : 'Upload'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProject(project);
                setUploadModalOpen(true);
              }}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded bg-[#090909]/92 border border-white/25 text-white hover:border-[var(--accent)] transition-colors cursor-pointer"
              title="Edit Full Project"
            >
              <Pencil className="w-3 h-3" />
              <span>Details</span>
            </button>
            <button
              type="button"
              onClick={() => deleteProject(project.id)}
              className="p-1.5 rounded bg-[#090909]/92 border border-red-400/40 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
              title="Delete Video Project"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Editorial Unboxed Metadata Below Frame — EVERY text is inline-editable! */}
      <div className="pt-3.5 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <EditableText
            id={`proj.${project.id}.title`}
            label="Project Title"
            value={project.title}
            onChange={(val) =>
              updateState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === project.id ? { ...p, title: val } : p
                ),
              }))
            }
            as="h3"
            className="text-left font-heading text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate block w-full"
          />
          <p className="mt-1 text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <EditableText
              id={`proj.${project.id}.client`}
              label="Client Name"
              value={project.client}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === project.id ? { ...p, client: val } : p
                  ),
                }))
              }
            />
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <EditableText
              id={`proj.${project.id}.year`}
              label="Year"
              value={project.year}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === project.id ? { ...p, year: val } : p
                  ),
                }))
              }
              className="tabular-nums"
            />
          </p>
        </div>
        <button
          type="button"
          onClick={() => openDetail(project.id)}
          className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors p-1 shrink-0 cursor-pointer"
          title="View project details"
          aria-label={`View ${project.title} details`}
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
};

export const PortfolioSection: React.FC = () => {
  const { state, updateState, editMode, setUploadModalOpen, setEditingProject } = usePortfolio();
  const [viewMode, setViewMode] = useState<PortfolioViewMode>('mixed');
  const [category, setCategory] = useState<'All Work' | VideoCategory>('All Work');

  const visibleProjects = useMemo(() => {
    return state.projects.filter((p) => {
      if (!editMode && !p.published) return false;
      if (category !== 'All Work' && p.category !== category) return false;
      if (viewMode === 'vertical') return p.aspectRatio === '9:16' || p.aspectRatio === '4:5';
      if (viewMode === 'horizontal') return p.aspectRatio === '16:9' || p.aspectRatio === '21:9';
      return true;
    });
  }, [state.projects, category, viewMode, editMode]);

  const viewButtons: Array<{ id: PortfolioViewMode; label: string; icon: React.ReactNode }> = [
    { id: 'mixed', label: 'Mixed Gallery', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'vertical', label: 'Vertical Reels', icon: <RectangleVertical className="w-3.5 h-3.5" /> },
    { id: 'horizontal', label: 'Horizontal Films', icon: <RectangleHorizontal className="w-3.5 h-3.5" /> },
    { id: 'grid', label: 'Grid View', icon: <Grid2x2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <section
      id="work"
      className="py-24 md:py-32 px-5 md:px-10 max-w-[1440px] mx-auto"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <EditableText
            id="workHeading"
            label="Portfolio Heading"
            value={state.workHeading}
            onChange={(val) => updateState((prev) => ({ ...prev, workHeading: val }))}
            as="h2"
            className="font-heading text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--text-primary)] mb-4"
          />
          <EditableText
            id="workSubheading"
            label="Portfolio Subheading"
            value={state.workSubheading}
            onChange={(val) => updateState((prev) => ({ ...prev, workSubheading: val }))}
            as="p"
            multiline
            className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          {editMode && (
            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setUploadModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Upload New Video</span>
            </button>
          )}

          {/* View Toggles */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-secondary)] p-1.5 rounded-lg border border-white/[0.07]">
            {viewButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setViewMode(btn.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === btn.id
                    ? 'bg-[var(--accent)] text-[#090909]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {btn.icon}
                <span>{btn.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-5 overflow-x-auto py-6 mb-6 border-b border-white/[0.05] scrollbar-none">
        {(['All Work', ...VIDEO_CATEGORIES] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`text-xs md:text-[13px] font-medium whitespace-nowrap shrink-0 pb-1.5 border-b transition-colors cursor-pointer ${
                active
                  ? 'text-[var(--accent)] border-[var(--accent)]'
                  : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Gallery Layout */}
      {visibleProjects.length === 0 ? (
        <div className="py-24 text-center rounded-lg border border-dashed border-white/15 bg-[var(--bg-secondary)]/40">
          <p className="font-heading text-xl text-[var(--text-primary)] mb-2">
            No projects match this filter yet
          </p>
          <p className="text-sm text-[var(--text-secondary)] mb-6">
            Switch categories or upload a new video cut to populate this showcase.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setUploadModalOpen(true);
            }}
            className="px-5 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
          >
            + Upload Video
          </button>
        </div>
      ) : viewMode === 'mixed' ? (
        <div className="columns-1 md:columns-2 lg:columns-3 gap-7">
          {visibleProjects.map((project) => (
            <VideoCard key={project.id} project={project} />
          ))}
        </div>
      ) : viewMode === 'vertical' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {visibleProjects.map((project) => (
            <VideoCard key={project.id} project={project} forceAspect="aspect-[9/16]" />
          ))}
        </div>
      ) : viewMode === 'horizontal' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {visibleProjects.map((project) => (
            <VideoCard key={project.id} project={project} forceAspect="aspect-video" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {visibleProjects.map((project) => (
            <VideoCard key={project.id} project={project} forceAspect="aspect-[4/3]" />
          ))}
        </div>
      )}
    </section>
  );
};

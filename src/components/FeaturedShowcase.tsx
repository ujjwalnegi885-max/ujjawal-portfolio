import React, { useState } from 'react';
import { ArrowUpRight, Play, Trash2 } from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { parseVideoSource } from '../lib/videoUtils';
import type { VideoProject } from '../types/portfolio';
import { EditableMediaOverlay } from './EditableMedia';
import { EditableText } from './EditableText';

const FeaturedItem: React.FC<{ project: VideoProject; index: number }> = ({ project, index }) => {
  const { updateState, editMode, openDetail, openLightbox, deleteProject } = usePortfolio();
  const [imgErr, setImgErr] = useState(false);
  const thumbSrc = useResolvedMediaUrl(project.thumbnailUrl);
  const videoSrc = useResolvedMediaUrl(project.videoUrl);
  const parsed = parseVideoSource(videoSrc);
  const isDirectVideo = Boolean(videoSrc) && parsed.type === 'direct';

  return (
    <div className="relative rounded-xl overflow-hidden border border-white/[0.08] bg-[var(--bg-secondary)] group">
      {/* Large Cinematic Video Stage */}
      <div className="relative w-full aspect-[16/9] md:aspect-[21/9] overflow-hidden bg-black">
        {isDirectVideo ? (
          <video
            src={videoSrc}
            poster={thumbSrc || undefined}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : thumbSrc && !imgErr ? (
          <img
            src={thumbSrc}
            alt={project.title}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover animate-ken-burns"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1f1f1f] to-[#0a0a0a]" />
        )}

        <div
          className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/35 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        {/* Direct Video / Image Upload & Remove in Edit Mode */}
        <EditableMediaOverlay
          label="Featured Media"
          accept="both"
          compact
          positionClass="top-4 right-4"
          onReplace={(newRef, kind) => {
            if (kind === 'video') {
              updateState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === project.id ? { ...p, videoUrl: newRef, sourceType: 'local' } : p
                ),
              }));
            } else {
              setImgErr(false);
              updateState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === project.id ? { ...p, thumbnailUrl: newRef } : p
                ),
              }));
            }
          }}
          onRemove={
            project.videoUrl
              ? () =>
                  updateState((prev) => ({
                    ...prev,
                    projects: prev.projects.map((p) =>
                      p.id === project.id ? { ...p, videoUrl: '' } : p
                    ),
                  }))
              : undefined
          }
        />

        {editMode && (
          <button
            type="button"
            onClick={() => deleteProject(project.id)}
            className="absolute top-4 left-4 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded bg-[#090909]/92 border border-red-400/40 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
            title="Delete featured project"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Project</span>
          </button>
        )}

        {/* Subtle Play Button Trigger */}
        {!editMode && (
          <button
            type="button"
            onClick={() => openLightbox(project.id)}
            aria-label={`Play ${project.title}`}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 md:w-20 md:h-20 rounded-full bg-[#090909]/65 border border-white/30 text-white flex items-center justify-center backdrop-blur-md hover:bg-[var(--accent)] hover:text-[#090909] hover:border-[var(--accent)] hover:scale-105 transition-all cursor-pointer"
          >
            <Play className="w-6 h-6 md:w-7 md:h-7 fill-current ml-1" />
          </button>
        )}

        {/* Flagship Editorial Info Overlay — Every text is inline-editable! */}
        <div className="absolute bottom-0 inset-x-0 p-6 md:p-10 lg:p-12 flex flex-col md:flex-row md:items-end justify-between gap-6 z-20">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[var(--accent)] tracking-wide mb-2 tabular-nums flex flex-wrap items-center gap-x-2">
              <span>0{index + 1}.</span>
              <EditableText
                id={`featured.${project.id}.client`}
                label="Featured Client"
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
                id={`featured.${project.id}.year`}
                label="Featured Year"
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
            <EditableText
              id={`featured.${project.id}.title`}
              label="Featured Title"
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
              className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[var(--text-primary)] mb-3"
            />
            <EditableText
              id={`featured.${project.id}.description`}
              label="Featured Description"
              value={project.description}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === project.id ? { ...p, description: val } : p
                  ),
                }))
              }
              as="p"
              multiline
              className="text-sm md:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed"
            />
          </div>

          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
              <span>Role:</span>
              <EditableText
                id={`featured.${project.id}.role`}
                label="Role"
                value={project.role}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    projects: prev.projects.map((p) =>
                      p.id === project.id ? { ...p, role: val } : p
                    ),
                  }))
                }
                className="text-[var(--text-primary)]"
              />
            </span>
            <button
              type="button"
              onClick={() => openDetail(project.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded bg-[var(--text-primary)] text-[#090909] hover:bg-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>View Project</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FeaturedShowcase: React.FC = () => {
  const { state, updateState } = usePortfolio();
  const featured = state.projects.filter((p) => p.featured && p.published);

  if (featured.length === 0) return null;

  return (
    <section
      id="featured"
      className="py-20 md:py-28 px-5 md:px-10 max-w-[1440px] mx-auto"
    >
      <div className="flex items-end justify-between mb-10 pb-6 border-b border-white/[0.08]">
        <EditableText
          id="featuredHeading"
          label="Featured Heading"
          value={state.featuredHeading}
          onChange={(val) => updateState((prev) => ({ ...prev, featuredHeading: val }))}
          as="h2"
          className="font-heading text-[clamp(2rem,3.5vw,3rem)] font-bold tracking-[-0.03em] text-[var(--text-primary)]"
        />
        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {featured.length} Flagship {featured.length === 1 ? 'Work' : 'Works'}
        </span>
      </div>

      <div className="flex flex-col gap-10">
        {featured.map((project, idx) => (
          <FeaturedItem key={project.id} project={project} index={idx} />
        ))}
      </div>
    </section>
  );
};

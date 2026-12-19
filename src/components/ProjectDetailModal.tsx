import React, { useMemo } from 'react';
import { Pencil, Play, Trash2, X } from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { parseVideoSource } from '../lib/videoUtils';
import { ResolvedImage } from './ResolvedImage';

export const ProjectDetailModal: React.FC = () => {
  const {
    state,
    detailProjectId,
    closeDetail,
    openDetail,
    openLightbox,
    editMode,
    setEditingProject,
    setUploadModalOpen,
    deleteProject,
  } = usePortfolio();

  const project = useMemo(
    () => state.projects.find((p) => p.id === detailProjectId) || null,
    [state.projects, detailProjectId]
  );

  const thumbSrc = useResolvedMediaUrl(project?.thumbnailUrl);
  const videoSrc = useResolvedMediaUrl(project?.videoUrl);
  const parsed = parseVideoSource(videoSrc);

  const related = useMemo(() => {
    if (!project) return [];
    return state.projects
      .filter((p) => p.published && p.id !== project.id)
      .sort((a, b) => (a.category === project.category ? -1 : b.category === project.category ? 1 : 0))
      .slice(0, 3);
  }, [state.projects, project]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-[900] bg-black/88 backdrop-blur-lg overflow-y-auto p-4 md:p-8 flex justify-center items-start"
      onClick={closeDetail}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-5xl bg-[#111111] border border-white/12 rounded-xl overflow-hidden shadow-2xl my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-[#111111]/95 backdrop-blur-md border-b border-white/[0.08]">
          <div className="min-w-0">
            <p className="text-xs text-[var(--accent)] truncate">
              {project.client} · {project.category} · {project.year}
            </p>
            <h2 className="font-heading text-lg md:text-xl font-bold text-[var(--text-primary)] truncate">
              {project.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {editMode && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    closeDetail();
                    setEditingProject(project);
                    setUploadModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-[var(--accent)]/50 text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[#090909] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteProject(project.id)}
                  className="p-2 rounded border border-red-400/30 text-red-400 hover:bg-red-500 hover:text-white cursor-pointer"
                  aria-label="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={closeDetail}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[var(--accent)] hover:text-[#090909] text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero Video Stage */}
        <div className="relative w-full aspect-video bg-black overflow-hidden">
          {parsed.type === 'direct' && videoSrc ? (
            <video
              src={videoSrc}
              poster={thumbSrc || undefined}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          ) : (parsed.type === 'youtube' || parsed.type === 'vimeo') && parsed.embedUrl ? (
            <iframe
              src={parsed.embedUrl}
              title={project.title}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <>
              {thumbSrc && (
                <img
                  src={thumbSrc}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    closeDetail();
                    openLightbox(project.id);
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[var(--accent)] text-[#090909] font-semibold text-sm hover:scale-105 transition-transform cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Open Lightbox Player</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Case Study Content */}
        <div className="p-6 md:p-10 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-8 space-y-6">
              <div>
                <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-2">Overview</h3>
                <p className="text-base md:text-lg text-[var(--text-primary)] leading-relaxed">
                  {project.description}
                </p>
              </div>

              {project.creativeBrief && (
                <div>
                  <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                    Creative Brief
                  </h3>
                  <p className="text-sm md:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                    {project.creativeBrief}
                  </p>
                </div>
              )}
            </div>

            <dl className="lg:col-span-4 divide-y divide-white/[0.08] border-y border-white/[0.08] self-start">
              <div className="py-3.5 flex justify-between gap-4 text-xs">
                <dt className="text-[var(--text-secondary)]">Role</dt>
                <dd className="text-[var(--text-primary)] text-right font-medium">{project.role}</dd>
              </div>
              <div className="py-3.5 flex justify-between gap-4 text-xs">
                <dt className="text-[var(--text-secondary)]">Format</dt>
                <dd className="text-[var(--text-primary)] tabular-nums">{project.aspectRatio}</dd>
              </div>
              <div className="py-3.5 flex justify-between gap-4 text-xs">
                <dt className="text-[var(--text-secondary)]">Runtime</dt>
                <dd className="text-[var(--text-primary)] tabular-nums">{project.duration}</dd>
              </div>
              <div className="py-3.5 flex flex-col gap-1.5 text-xs">
                <dt className="text-[var(--text-secondary)]">Software Used</dt>
                <dd className="text-[var(--text-primary)] leading-relaxed">
                  {project.softwareUsed.join(' · ')}
                </dd>
              </div>
            </dl>
          </div>

          {/* Behind the Scenes Stills */}
          {project.btsImages && project.btsImages.length > 0 && (
            <div>
              <h3 className="font-heading text-lg font-semibold text-[var(--text-primary)] mb-4">
                Behind the Scenes
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.btsImages.map((img, i) => (
                  <div
                    key={`${project.id}-bts-${i}`}
                    className="aspect-video rounded-lg overflow-hidden bg-[#181818] border border-white/[0.06]"
                  >
                    <ResolvedImage
                      src={img}
                      alt={`${project.title} behind the scenes ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Related Projects */}
          {related.length > 0 && (
            <div className="pt-8 border-t border-white/[0.08]">
              <h3 className="font-heading text-lg font-semibold text-[var(--text-primary)] mb-5">
                Related Cuts
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {related.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDetail(item.id)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="aspect-video rounded-lg overflow-hidden bg-[#181818] mb-2.5 border border-white/[0.06]">
                      <ResolvedImage
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <p className="font-heading text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {item.client} · {item.aspectRatio}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

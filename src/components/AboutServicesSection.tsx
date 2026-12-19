import React, { useState } from 'react';
import { Download, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { parseVideoSource } from '../lib/videoUtils';
import { EditableMediaOverlay } from './EditableMedia';
import { EditableText } from './EditableText';

export const AboutSection: React.FC = () => {
  const { state, updateState } = usePortfolio();
  const { about } = state;
  const [imgErr, setImgErr] = useState(false);

  const portraitSrc = useResolvedMediaUrl(about.portraitUrl);
  const introVideoSrc = useResolvedMediaUrl(about.introVideoUrl);
  const resumeSrc = useResolvedMediaUrl(about.resumeUrl);
  const parsedIntro = parseVideoSource(introVideoSrc);
  const hasDirectIntroVideo = Boolean(introVideoSrc) && parsedIntro.type === 'direct';

  const metadataRows = [
    { key: 'experience', label: 'Experience', value: about.experience },
    { key: 'location', label: 'Location', value: about.location },
    { key: 'languages', label: 'Languages', value: about.languages },
    { key: 'skills', label: 'Core Craft', value: about.skills },
    { key: 'achievements', label: 'Recognition', value: about.achievements },
  ].filter((row) => row.value && row.value.trim().length > 0);

  return (
    <section
      id="about"
      className="py-24 md:py-32 px-5 md:px-10 max-w-[1440px] mx-auto border-t border-white/[0.08]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
        {/* Portrait / Intro Video Column */}
        <div className="lg:col-span-5 relative">
          <div className="relative w-full aspect-[3/4] lg:h-full lg:min-h-[520px] rounded-xl overflow-hidden bg-[var(--bg-secondary)] border border-white/[0.08]">
            {hasDirectIntroVideo ? (
              <video
                src={introVideoSrc}
                poster={portraitSrc || undefined}
                controls
                playsInline
                className="w-full h-full object-cover"
              />
            ) : portraitSrc && !imgErr ? (
              <img
                src={portraitSrc}
                alt="Filmmaker and video editor inside color grading suite"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1d1d1d] to-[#0a0a0a] flex items-center justify-center p-8 text-center">
                <span className="font-heading text-xl text-white/50">Portrait Frame</span>
              </div>
            )}

            <EditableMediaOverlay
              label="Portrait / Video"
              accept="both"
              onReplace={(newRef, kind) => {
                if (kind === 'video') {
                  updateState((prev) => ({
                    ...prev,
                    about: { ...prev.about, introVideoUrl: newRef },
                  }));
                } else {
                  setImgErr(false);
                  updateState((prev) => ({
                    ...prev,
                    about: { ...prev.about, portraitUrl: newRef },
                  }));
                }
              }}
              onRemove={() =>
                updateState((prev) => ({
                  ...prev,
                  about: { ...prev.about, portraitUrl: '', introVideoUrl: '' },
                }))
              }
            />
          </div>
        </div>

        {/* Editorial Biography Column */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <EditableText
              id="about.sectionTitle"
              label="About Title"
              value={about.sectionTitle}
              onChange={(val) =>
                updateState((prev) => ({ ...prev, about: { ...prev.about, sectionTitle: val } }))
              }
              as="h2"
              className="font-heading text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--text-primary)] mb-8"
            />

            <EditableText
              id="about.bio"
              label="Biography"
              value={about.bio}
              onChange={(val) =>
                updateState((prev) => ({ ...prev, about: { ...prev.about, bio: val } }))
              }
              as="p"
              multiline
              className="text-base md:text-xl text-[var(--text-secondary)] leading-[1.7] max-w-2xl mb-12"
            />

            {/* Automatically hide incomplete fields until configured */}
            {metadataRows.length > 0 && (
              <dl className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {metadataRows.map((row) => (
                  <div
                    key={row.key}
                    className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
                  >
                    <dt className="sm:col-span-4 text-xs font-medium text-[var(--text-secondary)] tracking-wide">
                      {row.label}
                    </dt>
                    <dd className="sm:col-span-8 text-sm md:text-[15px] text-[var(--text-primary)] leading-relaxed">
                      <EditableText
                        id={`about.${row.key}`}
                        label={row.label}
                        value={row.value}
                        onChange={(val) =>
                          updateState((prev) => ({
                            ...prev,
                            about: { ...prev.about, [row.key]: val },
                          }))
                        }
                        multiline={row.key === 'skills' || row.key === 'achievements'}
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Resume Download — automatically hidden if not configured */}
          {resumeSrc && (
            <div className="pt-10">
              <a
                href={resumeSrc}
                download={about.resumeFileName || 'Resume.pdf'}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded border border-white/20 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Resume {about.resumeFileName ? `(${about.resumeFileName})` : ''}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export const ServicesSection: React.FC = () => {
  const { state, updateState, editMode, notify } = usePortfolio();

  const visibleServices = state.services.filter((s) => editMode || s.visible);

  const handleAddService = () => {
    updateState((prev) => ({
      ...prev,
      services: [
        ...prev.services,
        {
          id: `srv-${Date.now()}`,
          title: 'New Post-Production Service',
          description: 'Describe your editing deliverable, turnaround cadence, and creative approach.',
          price: 'Custom Quote',
          visible: true,
        },
      ],
    }));
    notify('Service added — click text to edit inline', 'success');
  };

  return (
    <section
      id="services"
      className="py-24 md:py-32 px-5 md:px-10 max-w-[1440px] mx-auto border-t border-white/[0.08]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
        <div className="max-w-2xl">
          <EditableText
            id="servicesHeading"
            label="Services Heading"
            value={state.servicesHeading}
            onChange={(val) => updateState((prev) => ({ ...prev, servicesHeading: val }))}
            as="h2"
            className="font-heading text-[clamp(2.25rem,4.5vw,3.5rem)] font-bold tracking-[-0.03em] text-[var(--text-primary)] mb-3"
          />
          <EditableText
            id="servicesSubheading"
            label="Services Subheading"
            value={state.servicesSubheading}
            onChange={(val) => updateState((prev) => ({ ...prev, servicesSubheading: val }))}
            as="p"
            multiline
            className="text-sm md:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed"
          />
        </div>

        {editMode && (
          <button
            type="button"
            onClick={handleAddService}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/[0.08] border border-white/[0.08] rounded-xl overflow-hidden">
        {visibleServices.map((srv, idx) => (
          <div
            key={srv.id}
            className={`relative bg-[var(--bg-primary)] p-8 md:p-10 hover:bg-[var(--bg-secondary)] transition-colors flex flex-col justify-between gap-8 ${
              !srv.visible ? 'opacity-50' : ''
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <span className="text-xs font-medium text-[var(--accent)] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>

                {editMode && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          services: prev.services.map((item) =>
                            item.id === srv.id ? { ...item, visible: !item.visible } : item
                          ),
                        }))
                      }
                      className="p-1.5 rounded border border-white/15 text-[var(--text-secondary)] hover:text-white cursor-pointer"
                      title={srv.visible ? 'Hide service' : 'Show service'}
                    >
                      {srv.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateState((prev) => ({
                          ...prev,
                          services: prev.services.filter((item) => item.id !== srv.id),
                        }));
                        notify('Service deleted', 'info');
                      }}
                      className="p-1.5 rounded border border-red-400/30 text-red-400 hover:bg-red-500 hover:text-white cursor-pointer"
                      title="Delete service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <EditableText
                id={`service.${srv.id}.title`}
                label="Service Title"
                value={srv.title}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    services: prev.services.map((item) =>
                      item.id === srv.id ? { ...item, title: val } : item
                    ),
                  }))
                }
                as="h3"
                className="font-heading text-xl md:text-2xl font-semibold text-[var(--text-primary)] mb-3"
              />
              <EditableText
                id={`service.${srv.id}.description`}
                label="Service Description"
                value={srv.description}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    services: prev.services.map((item) =>
                      item.id === srv.id ? { ...item, description: val } : item
                    ),
                  }))
                }
                as="p"
                multiline
                className="text-sm md:text-[15px] text-[var(--text-secondary)] leading-relaxed"
              />
            </div>

            {(srv.price || editMode) && (
              <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Starting Investment</span>
                <EditableText
                  id={`service.${srv.id}.price`}
                  label="Service Price"
                  value={srv.price || ''}
                  placeholder="Optional price"
                  onChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      services: prev.services.map((item) =>
                        item.id === srv.id ? { ...item, price: val } : item
                      ),
                    }))
                  }
                  className="font-semibold text-[var(--text-primary)] tabular-nums"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export const SoftwareSection: React.FC = () => {
  const { state, updateState, editMode, notify } = usePortfolio();
  const visibleTools = state.software.filter((t) => editMode || t.visible);

  return (
    <section
      id="software"
      className="py-20 md:py-28 px-5 md:px-10 max-w-[1440px] mx-auto border-t border-white/[0.08]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl">
          <EditableText
            id="softwareHeading"
            label="Software Heading"
            value={state.softwareHeading}
            onChange={(val) => updateState((prev) => ({ ...prev, softwareHeading: val }))}
            as="h2"
            className="font-heading text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold tracking-[-0.03em] text-[var(--text-primary)] mb-2"
          />
          <EditableText
            id="softwareSubheading"
            label="Software Subheading"
            value={state.softwareSubheading}
            onChange={(val) => updateState((prev) => ({ ...prev, softwareSubheading: val }))}
            as="p"
            className="text-sm text-[var(--text-secondary)]"
          />
        </div>

        {editMode && (
          <button
            type="button"
            onClick={() => {
              updateState((prev) => ({
                ...prev,
                software: [
                  ...prev.software,
                  {
                    id: `sw-${Date.now()}`,
                    name: 'New Tool',
                    shortCode: 'NT',
                    specialty: 'Pipeline Stage',
                    visible: true,
                  },
                ],
              }));
              notify('Tool added', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Tool</span>
          </button>
        )}
      </div>

      {/* Monochrome Editorial Pipeline Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-3">
        {visibleTools.map((tool) => (
          <div
            key={tool.id}
            className={`group relative flex flex-col justify-between p-4 rounded-lg bg-[var(--bg-secondary)]/70 border border-white/[0.07] hover:border-white/25 transition-colors min-h-[120px] ${
              !tool.visible ? 'opacity-40' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <EditableText
                id={`sw.${tool.id}.shortCode`}
                label="Tool Code"
                value={tool.shortCode}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    software: prev.software.map((x) =>
                      x.id === tool.id ? { ...x, shortCode: val.slice(0, 3) } : x
                    ),
                  }))
                }
                as="span"
                className="font-heading text-xl font-bold tracking-tight text-[var(--text-primary)]/90 group-hover:text-[var(--accent)] transition-colors"
              />
              {editMode && (
                <button
                  type="button"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      software: prev.software.filter((x) => x.id !== tool.id),
                    }));
                    notify(`Removed ${tool.name}`, 'info');
                  }}
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                  aria-label={`Remove ${tool.name}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="mt-4">
              <EditableText
                id={`sw.${tool.id}.name`}
                label="Tool Name"
                value={tool.name}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    software: prev.software.map((x) => (x.id === tool.id ? { ...x, name: val } : x)),
                  }))
                }
                as="p"
                className="text-xs font-semibold text-[var(--text-primary)] leading-snug"
              />
              <EditableText
                id={`sw.${tool.id}.specialty`}
                label="Tool Specialty"
                value={tool.specialty}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    software: prev.software.map((x) =>
                      x.id === tool.id ? { ...x, specialty: val } : x
                    ),
                  }))
                }
                as="p"
                className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

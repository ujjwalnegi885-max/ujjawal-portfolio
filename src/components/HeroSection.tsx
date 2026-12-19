import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Play, Volume2, VolumeX } from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { parseVideoSource } from '../lib/videoUtils';
import { EditableMediaOverlay } from './EditableMedia';
import { EditableText } from './EditableText';

export const HeroSection: React.FC = () => {
  const { state, updateState, editMode, setShowreelModalOpen, getAnimClass } = usePortfolio();
  const [muted, setMuted] = useState(true);
  const [posterError, setPosterError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const showreelVideoSrc = useResolvedMediaUrl(state.hero.showreelVideoUrl);
  const posterSrc = useResolvedMediaUrl(state.hero.showreelPosterUrl);
  const parsedVideo = parseVideoSource(showreelVideoSrc);
  const isDirectVideo = Boolean(showreelVideoSrc) && parsedVideo.type === 'direct';

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-[100svh] w-full flex flex-col justify-end overflow-hidden bg-[var(--bg-primary)]"
    >
      {/* Background Showreel Layer */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {isDirectVideo ? (
          <video
            ref={videoRef}
            src={showreelVideoSrc}
            poster={posterSrc || undefined}
            autoPlay
            loop
            muted={muted}
            playsInline
            className="w-full h-full object-cover scale-[1.01]"
          />
        ) : posterSrc && !posterError ? (
          <>
            <img
              src={posterSrc}
              alt="Cinematic director showreel frame"
              referrerPolicy="no-referrer"
              onError={() => setPosterError(true)}
              className="w-full h-full object-cover animate-ken-burns"
            />
            {/* Subtle animated volumetric light pass for cinematic reel feel */}
            <div
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-light-sweep"
              aria-hidden="true"
            />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#161616] via-[#090909] to-[#11180b]" />
        )}

        {/* Measured Contrast Scrim for 4.5:1+ Legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/50 to-[#090909]/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#090909]/80 via-[#090909]/25 to-transparent"
          aria-hidden="true"
        />

        {/* Dedicated Inline Edit Controls for Background Image & Showreel Video */}
        {editMode && (
          <div className="absolute top-24 right-5 md:right-10 z-30 flex flex-wrap items-center justify-end gap-2">
            <EditableMediaOverlay
              label="BG Image"
              accept="image"
              compact
              positionClass="static"
              onReplace={(newRef) => {
                setPosterError(false);
                updateState((prev) => ({
                  ...prev,
                  hero: {
                    ...prev.hero,
                    showreelPosterUrl: newRef,
                    // Clear looping video override so the newly selected background image shows immediately
                    showreelVideoUrl: '',
                  },
                }));
              }}
              onRemove={
                state.hero.showreelPosterUrl
                  ? () =>
                      updateState((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, showreelPosterUrl: '' },
                      }))
                  : undefined
              }
            />
            <EditableMediaOverlay
              label="BG Video"
              accept="video"
              compact
              positionClass="static"
              onReplace={(newRef) =>
                updateState((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, showreelVideoUrl: newRef },
                }))
              }
              onRemove={
                state.hero.showreelVideoUrl
                  ? () =>
                      updateState((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, showreelVideoUrl: '' },
                      }))
                  : undefined
              }
            />
          </div>
        )}
      </div>

      {/* Hero Editorial Foreground */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 md:px-10 pt-36 pb-16 md:pb-24">
        <div className={`max-w-4xl ${getAnimClass()}`}>
          {/* Editable Availability Line */}
          {(state.hero.availabilityBadge || editMode) && (
            <div className="mb-6">
              <EditableText
                id="hero.availabilityBadge"
                label="Availability Badge"
                value={state.hero.availabilityBadge}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, availabilityBadge: val },
                  }))
                }
                as="p"
                className="inline-block text-xs md:text-[13px] font-medium tracking-wide text-[var(--accent)] border-b border-[var(--accent)]/40 pb-1"
              />
            </div>
          )}

          {/* Main Display Headline */}
          <EditableText
            id="hero.headline"
            label="Hero Headline"
            value={state.hero.headline}
            onChange={(val) =>
              updateState((prev) => ({
                ...prev,
                hero: { ...prev.hero, headline: val },
              }))
            }
            as="h1"
            multiline
            className="font-heading font-bold text-[var(--text-primary)] tracking-[-0.03em] leading-[1.03] [text-wrap:balance] text-[clamp(2.5rem,6vw,5.25rem)] mb-6"
          />

          {/* Supporting Subline */}
          <EditableText
            id="hero.supportingText"
            label="Supporting Text"
            value={state.hero.supportingText}
            onChange={(val) =>
              updateState((prev) => ({
                ...prev,
                hero: { ...prev.hero, supportingText: val },
              }))
            }
            as="p"
            className="text-base md:text-xl text-[var(--text-secondary)] max-w-2xl leading-relaxed mb-10"
          />

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#work"
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded text-sm font-semibold bg-[var(--accent)] text-[#090909] hover:opacity-90 transition-all whitespace-nowrap shrink-0"
            >
              <EditableText
                id="hero.primaryCta"
                label="Primary Button"
                value={state.hero.primaryCta}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, primaryCta: val },
                  }))
                }
                allowDelete={false}
              />
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            <button
              type="button"
              onClick={() => setShowreelModalOpen(true)}
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded text-sm font-medium bg-white/[0.06] text-[var(--text-primary)] border border-white/20 hover:bg-white/[0.12] hover:border-white/40 backdrop-blur-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current text-[var(--accent)]" />
              <EditableText
                id="hero.secondaryCta"
                label="Secondary Button"
                value={state.hero.secondaryCta}
                onChange={(val) =>
                  updateState((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, secondaryCta: val },
                  }))
                }
                allowDelete={false}
              />
            </button>
          </div>
        </div>

        {/* Bottom Utility Row: Scroll Indicator & Sound Control */}
        <div className="mt-14 md:mt-20 pt-6 border-t border-white/10 flex items-center justify-between gap-4">
          {state.hero.showScrollIndicator ? (
            <a
              href="#work"
              className="inline-flex items-center gap-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5 animate-scroll-cue text-[var(--accent)]" />
              <span>Scroll to explore</span>
            </a>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-[var(--text-secondary)] tabular-nums">
              {state.projects.filter((p) => p.published).length} Published Cuts
            </span>
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-white/15 bg-black/40 backdrop-blur-md text-xs text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
              aria-label={muted ? 'Unmute showreel' : 'Mute showreel'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />}
              <span>{muted ? 'Sound Off' : 'Sound On'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Editorial Marquee Divider */}
      <div className="relative z-10 w-full overflow-hidden border-y border-white/[0.08] bg-[#0D0D0D] py-3.5 select-none">
        <div className="flex w-max animate-marquee whitespace-nowrap text-xs font-medium tracking-wider text-[var(--text-secondary)]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 pr-8">
              <span>Commercial Editing</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>Vertical Reels</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>Motion Graphics</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>Color Grading</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>Music Videos</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>Sound Design</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>Visual Storytelling</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
              <span>3D Look-Dev</span>
              <span aria-hidden="true" className="text-[var(--accent)]">·</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

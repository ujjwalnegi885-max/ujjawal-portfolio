import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePortfolio, useResolvedMediaUrl } from '../context/PortfolioContext';
import { formatDuration, parseVideoSource } from '../lib/videoUtils';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const VideoLightbox: React.FC = () => {
  const {
    state,
    lightboxProjectId,
    openLightbox,
    closeLightbox,
    showreelModalOpen,
    setShowreelModalOpen,
  } = usePortfolio();

  const isOpen = Boolean(lightboxProjectId) || showreelModalOpen;
  const isShowreel = showreelModalOpen && !lightboxProjectId;

  const playableList = useMemo(
    () => state.projects.filter((p) => p.published),
    [state.projects]
  );

  const currentIndex = useMemo(() => {
    if (!lightboxProjectId) return -1;
    return playableList.findIndex((p) => p.id === lightboxProjectId);
  }, [lightboxProjectId, playableList]);

  const activeProject = currentIndex >= 0 ? playableList[currentIndex] : null;

  const rawVideoRef = isShowreel ? state.hero.showreelVideoUrl : activeProject?.videoUrl || '';
  const rawPosterRef = isShowreel ? state.hero.showreelPosterUrl : activeProject?.thumbnailUrl || '';
  const title = isShowreel ? `${state.hero.brandName} — Official Showreel` : activeProject?.title || '';
  const subtitle = isShowreel
    ? state.hero.supportingText
    : activeProject
    ? `${activeProject.client} · ${activeProject.category} · ${activeProject.year}`
    : '';

  const videoSrc = useResolvedMediaUrl(rawVideoRef);
  const posterSrc = useResolvedMediaUrl(rawPosterRef);
  const parsed = parseVideoSource(videoSrc);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [simElapsed, setSimElapsed] = useState(0);

  const handleClose = () => {
    closeLightbox();
    setShowreelModalOpen(false);
  };

  const handlePrev = () => {
    if (playableList.length <= 1 || currentIndex < 0) return;
    const prevIdx = (currentIndex - 1 + playableList.length) % playableList.length;
    openLightbox(playableList[prevIdx].id);
  };

  const handleNext = () => {
    if (playableList.length <= 1 || currentIndex < 0) return;
    const nextIdx = (currentIndex + 1) % playableList.length;
    openLightbox(playableList[nextIdx].id);
  };

  // Reset playback state on media change
  useEffect(() => {
    setPlaying(true);
    setCurrentTime(0);
    setSimElapsed(0);
    setSpeed(1);
  }, [lightboxProjectId, showreelModalOpen]);

  // Simulated timer for poster-only showcase previews
  const totalSimDuration = activeProject?.durationSeconds || 60;
  useEffect(() => {
    if (!isOpen || parsed.type !== 'none' || !playing) return;
    const interval = window.setInterval(() => {
      setSimElapsed((prev) => (prev + 0.25 * speed >= totalSimDuration ? 0 : prev + 0.25 * speed));
    }, 250);
    return () => window.clearInterval(interval);
  }, [isOpen, parsed.type, playing, speed, totalSimDuration]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === ' ' && parsed.type === 'direct') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
      }
    } else {
      setPlaying((p) => !p);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  const handleVolume = (val: number) => {
    setVolume(val);
    setMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const handleSpeed = (s: number) => {
    setSpeed(s);
    if (videoRef.current) videoRef.current.playbackRate = s;
  };

  const handleSeek = (val: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    } else {
      setSimElapsed(val);
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  if (!isOpen) return null;

  const isEmbed = parsed.type === 'youtube' || parsed.type === 'vimeo';
  const displayTime = parsed.type === 'direct' ? currentTime : simElapsed;
  const displayTotal = parsed.type === 'direct' ? duration : totalSimDuration;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[1000] bg-black/96 backdrop-blur-xl flex flex-col justify-between p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 z-10">
        <div className="min-w-0">
          <h3 className="font-heading text-base md:text-lg font-bold text-white truncate">
            {title}
          </h3>
          <p className="text-xs text-[#A0A0A0] truncate">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-[var(--accent)] hover:text-[#090909] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          aria-label="Close player"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Viewport Stage */}
      <div className="relative flex-1 my-4 flex items-center justify-center min-h-0">
        {/* Prev / Next Navigation */}
        {!isShowreel && playableList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="hidden sm:flex absolute left-2 md:left-4 z-20 w-11 h-11 rounded-full bg-black/70 border border-white/20 text-white items-center justify-center hover:bg-[var(--accent)] hover:text-[#090909] hover:border-[var(--accent)] transition-colors cursor-pointer"
              aria-label="Previous video"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="hidden sm:flex absolute right-2 md:right-4 z-20 w-11 h-11 rounded-full bg-black/70 border border-white/20 text-white items-center justify-center hover:bg-[var(--accent)] hover:text-[#090909] hover:border-[var(--accent)] transition-colors cursor-pointer"
              aria-label="Next video"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <div className="relative w-full max-w-6xl h-full flex items-center justify-center rounded-lg overflow-hidden bg-[#0a0a0a]">
          {isEmbed && parsed.embedUrl ? (
            <iframe
              src={parsed.embedUrl}
              title={title}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0 aspect-video"
            />
          ) : parsed.type === 'direct' && videoSrc ? (
            <video
              ref={videoRef}
              src={videoSrc}
              poster={posterSrc || undefined}
              autoPlay
              playsInline
              onClick={togglePlay}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              onEnded={() => setPlaying(false)}
              className="max-w-full max-h-full object-contain cursor-pointer"
            />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
              {posterSrc && (
                <img
                  src={posterSrc}
                  alt={title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain transition-transform duration-700 ${
                    playing ? 'animate-ken-burns' : ''
                  }`}
                />
              )}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded bg-black/75 border border-white/15 text-xs text-white/85 backdrop-blur-md whitespace-nowrap">
                Visual frame preview — upload an MP4/WebM or add a YouTube/Vimeo link to stream
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Playback Controls (hidden for YouTube/Vimeo native iframes) */}
      {!isEmbed && (
        <div className="max-w-5xl w-full mx-auto bg-[#141414]/90 border border-white/10 rounded-lg px-4 py-3 backdrop-blur-md flex flex-col gap-2.5">
          {/* Progress Scrub Bar */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#A0A0A0] tabular-nums w-10">
              {formatDuration(displayTime)}
            </span>
            <input
              type="range"
              min={0}
              max={displayTotal || 1}
              step={0.1}
              value={Math.min(displayTime, displayTotal || 1)}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              className="flex-1 h-1 accent-[#D4FF3F] cursor-pointer"
              aria-label="Seek video"
            />
            <span className="text-[11px] text-[#A0A0A0] tabular-nums w-10 text-right">
              {formatDuration(displayTotal)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="w-8 h-8 rounded bg-[var(--accent)] text-[#090909] flex items-center justify-center cursor-pointer"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="text-white/80 hover:text-white cursor-pointer"
                aria-label={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolume(parseFloat(e.target.value))}
                className="w-20 h-1 accent-[#D4FF3F] cursor-pointer"
                aria-label="Volume"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-black/50 p-1 rounded border border-white/10">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeed(s)}
                    className={`px-2 py-0.5 text-[11px] rounded tabular-nums cursor-pointer transition-colors ${
                      speed === s
                        ? 'bg-[var(--accent)] text-[#090909] font-semibold'
                        : 'text-[#A0A0A0] hover:text-white'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

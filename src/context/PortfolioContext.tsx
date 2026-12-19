import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_STATE } from '../data/defaults';
import {
  deleteMediaBlob,
  getMediaBlobUrl,
  loadPortfolioState,
  savePortfolioState,
} from '../lib/storage';
import type {
  InlineTextStyle,
  PortfolioState,
  VideoProject,
} from '../types/portfolio';

export interface ActiveTextEditorTarget {
  id: string;
  label: string;
  value: string;
  multiline?: boolean;
  style?: InlineTextStyle;
  onSave: (nextValue: string, nextStyle: InlineTextStyle) => void;
  onDelete?: () => void;
  rect: DOMRect;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface PortfolioContextValue {
  state: PortfolioState;
  hydrated: boolean;
  updateState: (updater: (prev: PortfolioState) => PortfolioState) => void;
  editMode: boolean;
  setEditMode: (val: boolean) => void;
  activeTextTarget: ActiveTextEditorTarget | null;
  openTextEditor: (target: ActiveTextEditorTarget) => void;
  closeTextEditor: () => void;
  uploadModalOpen: boolean;
  setUploadModalOpen: (open: boolean) => void;
  editingProject: VideoProject | null;
  setEditingProject: (proj: VideoProject | null) => void;
  lightboxProjectId: string | null;
  openLightbox: (projectId: string) => void;
  closeLightbox: () => void;
  detailProjectId: string | null;
  openDetail: (projectId: string) => void;
  closeDetail: () => void;
  showreelModalOpen: boolean;
  setShowreelModalOpen: (open: boolean) => void;
  privacyModalOpen: boolean;
  setPrivacyModalOpen: (open: boolean) => void;
  deleteProject: (id: string) => Promise<void>;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  getAnimClass: () => string;
  resetAllData: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}

export function useResolvedMediaUrl(ref: string | undefined): string {
  const [resolved, setResolved] = useState<string>(() =>
    ref && !ref.startsWith('idb:') ? ref : ''
  );

  useEffect(() => {
    let cancelled = false;
    if (!ref) {
      setResolved('');
      return;
    }
    if (!ref.startsWith('idb:')) {
      setResolved(ref);
      return;
    }
    getMediaBlobUrl(ref).then((url) => {
      if (!cancelled) setResolved(url || '');
    });
    return () => {
      cancelled = true;
    };
  }, [ref]);

  return resolved;
}

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PortfolioState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [activeTextTarget, setActiveTextTarget] = useState<ActiveTextEditorTarget | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<VideoProject | null>(null);
  const [lightboxProjectId, setLightboxProjectId] = useState<string | null>(null);
  const [detailProjectId, setDetailProjectId] = useState<string | null>(null);
  const [showreelModalOpen, setShowreelModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Load persisted state from IndexedDB on boot
  useEffect(() => {
    let alive = true;
    loadPortfolioState().then((saved) => {
      if (!alive) return;
      if (saved) {
        // Shallow-merge missing keys gracefully for upgrades
        setState({
          ...DEFAULT_STATE,
          ...saved,
          hero: { ...DEFAULT_STATE.hero, ...(saved.hero || {}) },
          about: { ...DEFAULT_STATE.about, ...(saved.about || {}) },
          contact: { ...DEFAULT_STATE.contact, ...(saved.contact || {}) },
          footer: { ...DEFAULT_STATE.footer, ...(saved.footer || {}) },
          theme: { ...DEFAULT_STATE.theme, ...(saved.theme || {}) },
          seo: { ...DEFAULT_STATE.seo, ...(saved.seo || {}) },
          animation: { ...DEFAULT_STATE.animation, ...(saved.animation || {}) },
          firebaseConfig: {
            ...DEFAULT_STATE.firebaseConfig,
            ...(saved.firebaseConfig || {}),
          },
          inlineStyles: saved.inlineStyles || {},
        });
      }
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Persist to IndexedDB whenever state updates after hydration
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      savePortfolioState(state).catch(() => {});
    }, 150);
    return () => window.clearTimeout(timer);
  }, [state, hydrated]);

  // Apply live Theme CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bg-primary', state.theme.bgPrimary);
    root.style.setProperty('--bg-secondary', state.theme.bgSecondary);
    root.style.setProperty('--text-primary', state.theme.textPrimary);
    root.style.setProperty('--text-secondary', state.theme.textSecondary);
    root.style.setProperty('--accent', state.theme.accent);
    root.style.setProperty('--font-heading', `"${state.theme.headingFont}", sans-serif`);
    root.style.setProperty('--font-body', `"${state.theme.bodyFont}", sans-serif`);
    root.style.setProperty('--grain-opacity', String(state.theme.grainOpacity));
    root.style.setProperty('--anim-duration', `${state.animation.duration}s`);
    root.style.setProperty('--anim-delay', `${state.animation.delay}s`);
  }, [state.theme, state.animation]);

  // Sync live SEO meta tags
  useEffect(() => {
    if (state.seo.metaTitle) {
      document.title = state.seo.metaTitle;
    }
    const setMeta = (selector: string, attr: string, content: string) => {
      let el = document.querySelector(selector);
      if (el) el.setAttribute(attr, content);
    };
    setMeta('meta[name="description"]', 'content', state.seo.metaDescription);
    setMeta('meta[property="og:title"]', 'content', state.seo.ogTitle || state.seo.metaTitle);
    setMeta(
      'meta[property="og:description"]',
      'content',
      state.seo.ogDescription || state.seo.metaDescription
    );
  }, [state.seo]);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const updateState = useCallback((updater: (prev: PortfolioState) => PortfolioState) => {
    setState((prev) => {
      const next = updater(prev);
      return { ...next, updatedAt: new Date().toISOString() };
    });
  }, []);

  const deleteProject = useCallback(
    async (id: string) => {
      const target = state.projects.find((p) => p.id === id);
      if (target) {
        if (target.videoUrl?.startsWith('idb:')) await deleteMediaBlob(target.videoUrl);
        if (target.thumbnailUrl?.startsWith('idb:')) await deleteMediaBlob(target.thumbnailUrl);
      }
      updateState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      if (detailProjectId === id) setDetailProjectId(null);
      if (lightboxProjectId === id) setLightboxProjectId(null);
      notify('Project permanently deleted', 'info');
    },
    [state.projects, detailProjectId, lightboxProjectId, updateState, notify]
  );

  const resetAllData = useCallback(async () => {
    setState({ ...DEFAULT_STATE, updatedAt: new Date().toISOString() });
    await savePortfolioState({ ...DEFAULT_STATE, updatedAt: new Date().toISOString() });
    notify('Portfolio content restored to defaults', 'info');
  }, [notify]);

  const getAnimClass = useCallback(() => {
    switch (state.animation.preset) {
      case 'fade':
        return 'reveal-fade';
      case 'scale':
        return 'reveal-scale';
      case 'none':
        return '';
      case 'slide-up':
      default:
        return 'reveal-slide-up';
    }
  }, [state.animation.preset]);

  // Clear inline editor when exiting editMode
  useEffect(() => {
    if (!editMode) setActiveTextTarget(null);
  }, [editMode]);

  return (
    <PortfolioContext.Provider
      value={{
        state,
        hydrated,
        updateState,
        editMode,
        setEditMode,
        activeTextTarget,
        openTextEditor: setActiveTextTarget,
        closeTextEditor: () => setActiveTextTarget(null),
        uploadModalOpen,
        setUploadModalOpen,
        editingProject,
        setEditingProject,
        lightboxProjectId,
        openLightbox: (id) => setLightboxProjectId(id),
        closeLightbox: () => setLightboxProjectId(null),
        detailProjectId,
        openDetail: (id) => setDetailProjectId(id),
        closeDetail: () => setDetailProjectId(null),
        showreelModalOpen,
        setShowreelModalOpen,
        privacyModalOpen,
        setPrivacyModalOpen,
        deleteProject,
        notify,
        getAnimClass,
        resetAllData,
      }}
    >
      {children}

      {/* Minimalist subtle toast notification stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[1200] flex flex-col items-center gap-2 pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto px-4 py-2.5 text-xs font-medium tracking-wide rounded-md shadow-2xl border backdrop-blur-md transition-all"
              style={{
                backgroundColor:
                  toast.tone === 'error'
                    ? 'rgba(38, 12, 12, 0.92)'
                    : 'rgba(21, 21, 21, 0.94)',
                borderColor:
                  toast.tone === 'success'
                    ? 'var(--accent)'
                    : toast.tone === 'error'
                    ? 'rgba(248, 113, 113, 0.5)'
                    : 'rgba(255,255,255,0.14)',
                color: 'var(--text-primary)',
              }}
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </PortfolioContext.Provider>
  );
};

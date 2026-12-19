import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Briefcase,
  Copy,
  Cpu,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Film,
  Globe,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogOut,
  Mail,
  Palette,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { DEFAULT_THEME, FONT_OPTIONS } from '../data/defaults';
import {
  formatBytes,
  getMediaStorageStats,
  saveMediaBlob,
  type MediaStorageStats,
} from '../lib/storage';
import { downloadStandaloneHtml } from '../lib/exportHtml';
import { exportEnquiriesToCsv } from '../lib/videoUtils';
import type { AnimationPreset, PortfolioState } from '../types/portfolio';
import { ResolvedImage } from './ResolvedImage';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'website'
  | 'animation'
  | 'about'
  | 'services'
  | 'software'
  | 'contact'
  | 'enquiries'
  | 'theme'
  | 'seo'
  | 'storage';

interface AdminStudioProps {
  onExit: () => void;
}

const TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'projects', label: 'Manage Projects', icon: <Film className="w-4 h-4" /> },
  { id: 'website', label: 'Website Editor', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'animation', label: 'Text & Animation', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'about', label: 'About Me', icon: <User className="w-4 h-4" /> },
  { id: 'services', label: 'Services', icon: <Briefcase className="w-4 h-4" /> },
  { id: 'software', label: 'Software & Skills', icon: <Cpu className="w-4 h-4" /> },
  { id: 'contact', label: 'Contact Settings', icon: <Mail className="w-4 h-4" /> },
  { id: 'enquiries', label: 'Enquiries', icon: <Inbox className="w-4 h-4" /> },
  { id: 'theme', label: 'Theme Settings', icon: <Palette className="w-4 h-4" /> },
  { id: 'seo', label: 'SEO Settings', icon: <Globe className="w-4 h-4" /> },
  { id: 'storage', label: 'Storage & Sync', icon: <Database className="w-4 h-4" /> },
];

export const AdminStudio: React.FC<AdminStudioProps> = ({ onExit }) => {
  const {
    state,
    updateState,
    setUploadModalOpen,
    setEditingProject,
    deleteProject,
    notify,
    resetAllData,
  } = usePortfolio();

  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('kino_admin_unlocked') === 'true'
  );
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [projectSearch, setProjectSearch] = useState('');
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [storageStats, setStorageStats] = useState<MediaStorageStats>({
    count: 0,
    totalBytes: 0,
    items: [],
  });
  const [newPasscode, setNewPasscode] = useState('');

  useEffect(() => {
    if (!unlocked) return;
    getMediaStorageStats().then(setStorageStats);
  }, [unlocked, activeTab, state.projects.length]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === state.adminPasscode) {
      sessionStorage.setItem('kino_admin_unlocked', 'true');
      setUnlocked(true);
      setAuthError('');
      setPassInput('');
    } else {
      setAuthError('Incorrect owner passcode. Try again.');
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem('kino_admin_unlocked');
    setUnlocked(false);
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= state.sections.length) return;
    updateState((prev) => {
      const next = [...prev.sections];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, sections: next };
    });
  };

  const handleUploadAsset = async (
    file: File,
    onDone: (idbRef: string, fileName: string) => void
  ) => {
    try {
      const ref = await saveMediaBlob(file, { name: file.name, type: file.type });
      onDone(ref, file.name);
      notify(`${file.name} saved permanently to IndexedDB`, 'success');
      getMediaStorageStats().then(setStorageStats);
    } catch {
      notify('Failed to store file in IndexedDB', 'error');
    }
  };

  const [exportingHtml, setExportingHtml] = useState(false);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kino-cut-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Portfolio backup exported', 'success');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortfolioState;
      if (!parsed || !parsed.hero || !Array.isArray(parsed.projects)) {
        notify('Invalid backup file format', 'error');
        return;
      }
      updateState((prev) => ({
        ...prev,
        ...parsed,
        hero: { ...prev.hero, ...parsed.hero },
        about: { ...prev.about, ...parsed.about },
        contact: { ...prev.contact, ...parsed.contact },
        footer: { ...prev.footer, ...parsed.footer },
        theme: { ...prev.theme, ...parsed.theme },
        seo: { ...prev.seo, ...parsed.seo },
        animation: { ...prev.animation, ...parsed.animation },
        firebaseConfig: { ...prev.firebaseConfig, ...parsed.firebaseConfig },
      }));
      notify('Portfolio backup imported successfully', 'success');
    } catch {
      notify('Could not read JSON backup file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportStandaloneHtml = async () => {
    setExportingHtml(true);
    try {
      const { skippedLargeVideos } = await downloadStandaloneHtml(state);
      if (skippedLargeVideos.length > 0) {
        notify(
          `HTML exported! Skipped >25MB video(s): ${skippedLargeVideos.join(', ')}`,
          'info'
        );
      } else {
        notify('Standalone HTML downloaded with your updated text & videos', 'success');
      }
    } catch {
      notify('Could not generate standalone HTML', 'error');
    } finally {
      setExportingHtml(false);
    }
  };

  const handleCopyLiveLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('Live website link copied', 'success');
    } catch {
      notify(url, 'info');
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-xs md:text-sm bg-[#090909] border border-white/15 rounded-md text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)]';

  // Passcode Lock Screen
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-xl bg-[#131313] border border-white/12 p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="w-10 h-10 rounded-lg bg-white/[0.06] border border-white/15 flex items-center justify-center text-[var(--accent)]">
              <Lock className="w-5 h-5" />
            </div>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 text-xs text-[#A0A0A0] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to site</span>
            </button>
          </div>

          <h1 className="font-heading text-2xl font-bold text-[#F5F5F5] mb-2">
            Admin Studio
          </h1>
          <p className="text-xs text-[#A0A0A0] mb-6 leading-relaxed">
            Private studio dashboard for managing projects, theme, copy, enquiries, and storage.
            Initial setup passcode: <span className="text-[#F5F5F5] font-semibold">2026</span> (changeable inside settings).
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs text-[#A0A0A0] mb-1.5">Owner Passcode</label>
              <input
                type="password"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="Enter passcode"
                className={inputCls}
                autoFocus
              />
              {authError && <p className="mt-1.5 text-xs text-red-400">{authError}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-3 text-xs font-semibold rounded-md bg-[var(--accent)] text-[#090909] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Unlock Studio
            </button>
          </form>
        </div>
      </div>
    );
  }

  const publishedCount = state.projects.filter((p) => p.published).length;
  const draftCount = state.projects.filter((p) => !p.published).length;
  const featuredCount = state.projects.filter((p) => p.featured).length;
  const unreadEnquiries = state.enquiries.filter((e) => e.status === 'new').length;

  const filteredProjects = state.projects.filter((p) => {
    if (!projectSearch.trim()) return true;
    const q = projectSearch.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.client.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 bg-[#101010] border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col justify-between p-4 lg:sticky lg:top-0 lg:h-screen">
        <div className="space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pt-1">
            <div>
              <p className="font-heading text-sm font-bold text-[#F5F5F5]">
                {state.hero.brandName}
              </p>
              <p className="text-[11px] text-[#A0A0A0]">Admin Studio</p>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
            >
              View Site
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[#090909]'
                      : 'text-[#A0A0A0] hover:text-[#F5F5F5] hover:bg-white/[0.04]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.id === 'enquiries' && unreadEnquiries > 0 && (
                    <span
                      className={`ml-auto text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded ${
                        active ? 'bg-[#090909] text-[var(--accent)]' : 'bg-[var(--accent)] text-[#090909]'
                      }`}
                    >
                      {unreadEnquiries}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setUploadModalOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Video</span>
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs text-[#A0A0A0] hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Studio</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-5 md:p-8 lg:p-10 max-w-6xl w-full mx-auto space-y-8">
        {/* Top Mobile Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#F5F5F5]">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h1>
            <p className="text-xs text-[#A0A0A0] mt-0.5">
              Changes persist automatically in IndexedDB and update the public site immediately
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded border border-white/15 text-[#F5F5F5] hover:border-[var(--accent)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portfolio</span>
          </button>
        </div>

        {/* 1. OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Projects', value: state.projects.length },
                { label: 'Published', value: publishedCount },
                { label: 'Drafts', value: draftCount },
                { label: 'Featured', value: featuredCount },
                { label: 'Enquiries', value: state.enquiries.length },
                { label: 'Unread Briefs', value: unreadEnquiries },
                { label: 'Active Services', value: state.services.filter((s) => s.visible).length },
                { label: 'IndexedDB Media', value: formatBytes(storageStats.totalBytes) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-5 rounded-lg bg-[#151515] border border-white/[0.08]"
                >
                  <p className="text-xs text-[#A0A0A0] mb-2">{stat.label}</p>
                  <p className="font-heading text-2xl font-bold text-[#F5F5F5] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-base font-semibold mb-1">
                  Quick Actions
                </h2>
                <p className="text-xs text-[#A0A0A0]">
                  Upload a new film cut, refine hero copy, or review incoming client enquiries.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setUploadModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
                >
                  + Upload Video
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('website')}
                  className="px-4 py-2 text-xs rounded border border-white/15 hover:border-white/40 cursor-pointer"
                >
                  Edit Hero
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('theme')}
                  className="px-4 py-2 text-xs rounded border border-white/15 hover:border-white/40 cursor-pointer"
                >
                  Customize Theme
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. MANAGE PROJECTS */}
        {activeTab === 'projects' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search by title, client, or category..."
                className="w-full sm:w-80 px-3.5 py-2 text-xs bg-[#151515] border border-white/15 rounded-md text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setUploadModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Video Project</span>
              </button>
            </div>

            <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-lg bg-[#151515] overflow-hidden">
              {filteredProjects.map((project) => (
                <div
                  key={project.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-20 aspect-video rounded bg-black overflow-hidden shrink-0 border border-white/10">
                      {project.thumbnailUrl && (
                        <ResolvedImage
                          src={project.thumbnailUrl}
                          alt={project.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-heading text-sm font-semibold truncate">{project.title}</p>
                      <p className="text-xs text-[#A0A0A0] truncate tabular-nums">
                        {project.client} · {project.category} · {project.aspectRatio} · {project.duration}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === project.id ? { ...p, featured: !p.featured } : p
                          ),
                        }))
                      }
                      className={`p-2 rounded border text-xs cursor-pointer ${
                        project.featured
                          ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent)]/10'
                          : 'border-white/15 text-[#A0A0A0]'
                      }`}
                      title="Toggle featured"
                    >
                      <Star className={`w-3.5 h-3.5 ${project.featured ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === project.id ? { ...p, published: !p.published } : p
                          ),
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded border text-[11px] font-medium cursor-pointer ${
                        project.published
                          ? 'border-white/20 text-[#F5F5F5]'
                          : 'border-amber-400/40 text-amber-300'
                      }`}
                    >
                      {project.published ? 'Published' : 'Draft'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject(project);
                        setUploadModalOpen(true);
                      }}
                      className="p-2 rounded border border-white/15 text-[#A0A0A0] hover:text-white cursor-pointer"
                      title="Edit project"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteProject(project.id)}
                      className="p-2 rounded border border-red-400/30 text-red-400 hover:bg-red-500 hover:text-white cursor-pointer"
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. WEBSITE EDITOR */}
        {activeTab === 'website' && (
          <div className="space-y-8">
            <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-4">
              <h2 className="font-heading text-base font-semibold">Hero Content</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1">Brand / Studio Name</label>
                  <input
                    type="text"
                    value={state.hero.brandName}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, brandName: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1">Availability Badge</label>
                  <input
                    type="text"
                    value={state.hero.availabilityBadge}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, availabilityBadge: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={state.hero.headline}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, headline: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Supporting Text</label>
                <input
                  type="text"
                  value={state.hero.supportingText}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, supportingText: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1">Primary CTA</label>
                  <input
                    type="text"
                    value={state.hero.primaryCta}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, primaryCta: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1">Secondary CTA</label>
                  <input
                    type="text"
                    value={state.hero.secondaryCta}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, secondaryCta: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/[0.08]">
                <div>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1.5">
                    Showreel Video (MP4/WebM/MOV or Direct URL)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={state.hero.showreelVideoUrl}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, showreelVideoUrl: e.target.value },
                        }))
                      }
                      placeholder="https://.../showreel.mp4"
                      className={inputCls}
                    />
                    <label className="px-3 py-2 text-xs rounded border border-white/20 hover:border-[var(--accent)] cursor-pointer whitespace-nowrap shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleUploadAsset(file, (ref) =>
                              updateState((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, showreelVideoUrl: ref },
                              }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1.5">
                    Hero Background Image / Design
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={state.hero.showreelPosterUrl}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            showreelPosterUrl: e.target.value,
                            showreelVideoUrl: '',
                          },
                        }))
                      }
                      placeholder="Image URL or upload"
                      className={inputCls}
                    />
                    <label className="px-3 py-2 text-xs rounded bg-[var(--accent)] text-[#090909] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleUploadAsset(file, (ref) =>
                              updateState((prev) => ({
                                ...prev,
                                hero: {
                                  ...prev.hero,
                                  showreelPosterUrl: ref,
                                  showreelVideoUrl: '',
                                },
                              }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  {state.hero.showreelPosterUrl && (
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="w-28 aspect-video rounded overflow-hidden border border-white/10 bg-black shrink-0">
                        <ResolvedImage
                          src={state.hero.showreelPosterUrl}
                          alt="Hero background preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, showreelPosterUrl: '' },
                          }))
                        }
                        className="text-[11px] text-red-400 hover:underline cursor-pointer"
                      >
                        Remove image
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Section Reordering & Visibility */}
            <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-4">
              <h2 className="font-heading text-base font-semibold">
                Section Reordering & Visibility
              </h2>
              <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-md overflow-hidden">
                {state.sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between px-4 py-3 bg-[#0e0e0e]"
                  >
                    <span className={`text-sm font-medium ${!sec.visible ? 'text-[#A0A0A0] line-through' : ''}`}>
                      {idx + 1}. {sec.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded border border-white/15 disabled:opacity-30 cursor-pointer"
                        aria-label={`Move ${sec.label} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === state.sections.length - 1}
                        className="p-1.5 rounded border border-white/15 disabled:opacity-30 cursor-pointer"
                        aria-label={`Move ${sec.label} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            sections: prev.sections.map((item) =>
                              item.id === sec.id ? { ...item, visible: !item.visible } : item
                            ),
                          }))
                        }
                        className="p-1.5 rounded border border-white/15 cursor-pointer"
                        aria-label={`Toggle ${sec.label} visibility`}
                      >
                        {sec.visible ? <Eye className="w-3.5 h-3.5 text-[var(--accent)]" /> : <EyeOff className="w-3.5 h-3.5 text-[#A0A0A0]" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 4. TEXT & ANIMATION STUDIO */}
        {activeTab === 'animation' && (
          <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs text-[#A0A0A0] mb-1.5">Entrance Preset</label>
                <select
                  value={state.animation.preset}
                  onChange={(e) => {
                    updateState((prev) => ({
                      ...prev,
                      animation: { ...prev.animation, preset: e.target.value as AnimationPreset },
                    }));
                    setAnimReplayKey((k) => k + 1);
                  }}
                  className={inputCls}
                >
                  <option value="slide-up">Editorial Slide Up</option>
                  <option value="fade">Cinematic Fade</option>
                  <option value="scale">Scale Settle</option>
                  <option value="none">Instant (No Animation)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A0A0A0] mb-1.5 tabular-nums">
                  Duration: {state.animation.duration.toFixed(2)}s
                </label>
                <input
                  type="range"
                  min={0.2}
                  max={1.6}
                  step={0.05}
                  value={state.animation.duration}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      animation: { ...prev.animation, duration: parseFloat(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#D4FF3F] cursor-pointer mt-2"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A0A0A0] mb-1.5 tabular-nums">
                  Delay: {state.animation.delay.toFixed(2)}s
                </label>
                <input
                  type="range"
                  min={0}
                  max={0.6}
                  step={0.04}
                  value={state.animation.delay}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      animation: { ...prev.animation, delay: parseFloat(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#D4FF3F] cursor-pointer mt-2"
                />
              </div>
            </div>

            <div className="p-10 rounded-lg bg-[#090909] border border-white/10 text-center space-y-5">
              <div
                key={animReplayKey}
                className={
                  state.animation.preset === 'fade'
                    ? 'reveal-fade'
                    : state.animation.preset === 'scale'
                    ? 'reveal-scale'
                    : state.animation.preset === 'none'
                    ? ''
                    : 'reveal-slide-up'
                }
                style={{
                  animationDuration: `${state.animation.duration}s`,
                  animationDelay: `${state.animation.delay}s`,
                }}
              >
                <h3 className="font-heading text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
                  Frames Move. Stories Stay.
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mt-2">
                  Live preview reflecting your chosen motion curve, duration, and stagger delay.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAnimReplayKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Replay Preview</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. ABOUT ME */}
        {activeTab === 'about' && (
          <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Section Title</label>
                <input
                  type="text"
                  value={state.about.sectionTitle}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      about: { ...prev.about, sectionTitle: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Experience</label>
                <input
                  type="text"
                  value={state.about.experience}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      about: { ...prev.about, experience: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Biography</label>
              <textarea
                rows={4}
                value={state.about.bio}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    about: { ...prev.about, bio: e.target.value },
                  }))
                }
                className={`${inputCls} resize-y`}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Location</label>
                <input
                  type="text"
                  value={state.about.location}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      about: { ...prev.about, location: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Languages</label>
                <input
                  type="text"
                  value={state.about.languages}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      about: { ...prev.about, languages: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Skills</label>
                <input
                  type="text"
                  value={state.about.skills}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      about: { ...prev.about, skills: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Achievements</label>
                <input
                  type="text"
                  value={state.about.achievements}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      about: { ...prev.about, achievements: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.08] flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs rounded border border-white/20 hover:border-[var(--accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Portrait Image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleUploadAsset(file, (ref) =>
                        updateState((prev) => ({
                          ...prev,
                          about: { ...prev.about, portraitUrl: ref },
                        }))
                      );
                    }
                  }}
                />
              </label>

              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs rounded border border-white/20 hover:border-[var(--accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Intro Video</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleUploadAsset(file, (ref) =>
                        updateState((prev) => ({
                          ...prev,
                          about: { ...prev.about, introVideoUrl: ref },
                        }))
                      );
                    }
                  }}
                />
              </label>

              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs rounded bg-[var(--accent)] text-[#090909] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Resume PDF</span>
                <input
                  type="file"
                  accept="application/pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleUploadAsset(file, (ref, name) =>
                        updateState((prev) => ({
                          ...prev,
                          about: { ...prev.about, resumeUrl: ref, resumeFileName: name },
                        }))
                      );
                    }
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {/* 6. SERVICES */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  services: [
                    ...prev.services,
                    {
                      id: `srv-${Date.now()}`,
                      title: 'New Service',
                      description: 'Describe deliverables and turnaround.',
                      price: '',
                      visible: true,
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Service</span>
            </button>

            <div className="space-y-4">
              {state.services.map((srv) => (
                <div
                  key={srv.id}
                  className="p-5 rounded-lg bg-[#151515] border border-white/[0.08] space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <input
                        type="text"
                        value={srv.title}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            services: prev.services.map((x) =>
                              x.id === srv.id ? { ...x, title: e.target.value } : x
                            ),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <input
                      type="text"
                      value={srv.price || ''}
                      placeholder="Optional price"
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, price: e.target.value } : x
                          ),
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={srv.description}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        services: prev.services.map((x) =>
                          x.id === srv.id ? { ...x, description: e.target.value } : x
                        ),
                      }))
                    }
                    className={`${inputCls} resize-y`}
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, visible: !x.visible } : x
                          ),
                        }))
                      }
                      className="px-3 py-1.5 text-xs rounded border border-white/15 cursor-pointer"
                    >
                      {srv.visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          services: prev.services.filter((x) => x.id !== srv.id),
                        }))
                      }
                      className="p-1.5 rounded border border-red-400/30 text-red-400 hover:bg-red-500 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. SOFTWARE & SKILLS */}
        {activeTab === 'software' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  software: [
                    ...prev.software,
                    {
                      id: `sw-${Date.now()}`,
                      name: 'Cinema 4D',
                      shortCode: 'C4',
                      specialty: '3D Motion',
                      visible: true,
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Software Tool</span>
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.software.map((tool) => (
                <div
                  key={tool.id}
                  className="p-4 rounded-lg bg-[#151515] border border-white/[0.08] flex items-center gap-3"
                >
                  <input
                    type="text"
                    value={tool.shortCode}
                    maxLength={3}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        software: prev.software.map((x) =>
                          x.id === tool.id ? { ...x, shortCode: e.target.value } : x
                        ),
                      }))
                    }
                    className="w-12 px-2 py-2 text-xs font-bold text-center bg-[#090909] border border-white/15 rounded"
                  />
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={tool.name}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          software: prev.software.map((x) =>
                            x.id === tool.id ? { ...x, name: e.target.value } : x
                          ),
                        }))
                      }
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={tool.specialty}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          software: prev.software.map((x) =>
                            x.id === tool.id ? { ...x, specialty: e.target.value } : x
                          ),
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        software: prev.software.filter((x) => x.id !== tool.id),
                      }))
                    }
                    className="p-2 text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. CONTACT SETTINGS */}
        {activeTab === 'contact' && (
          <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">Studio Email</label>
                <input
                  type="email"
                  value={state.contact.email}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, email: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">
                  Phone Number (Call link)
                </label>
                <input
                  type="tel"
                  value={state.contact.phone || ''}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, phone: e.target.value },
                    }))
                  }
                  placeholder="+91 98765 43210"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  value={state.contact.whatsappNumber}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, whatsappNumber: e.target.value },
                    }))
                  }
                  placeholder="+91 98765 43210"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Availability Note</label>
              <input
                type="text"
                value={state.contact.availabilityNote}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, availabilityNote: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>

            {/* Social Links Editor (Instagram, YouTube, Vimeo, LinkedIn, etc.) */}
            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#F5F5F5]">
                  Social Links (Instagram, YouTube, Vimeo, etc.)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      contact: {
                        ...prev.contact,
                        socialLinks: [
                          ...prev.contact.socialLinks,
                          {
                            id: `soc-${Date.now()}`,
                            label: 'Instagram',
                            url: 'https://instagram.com/',
                          },
                        ],
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Link</span>
                </button>
              </div>
              <div className="space-y-2.5">
                {state.contact.socialLinks.map((soc) => (
                  <div key={soc.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={soc.label}
                      placeholder="Instagram"
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          contact: {
                            ...prev.contact,
                            socialLinks: prev.contact.socialLinks.map((item) =>
                              item.id === soc.id ? { ...item, label: e.target.value } : item
                            ),
                          },
                        }))
                      }
                      className={`${inputCls} sm:col-span-3`}
                    />
                    <input
                      type="url"
                      value={soc.url}
                      placeholder="https://instagram.com/yourhandle"
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          contact: {
                            ...prev.contact,
                            socialLinks: prev.contact.socialLinks.map((item) =>
                              item.id === soc.id ? { ...item, url: e.target.value } : item
                            ),
                          },
                        }))
                      }
                      className={`${inputCls} sm:col-span-8`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          contact: {
                            ...prev.contact,
                            socialLinks: prev.contact.socialLinks.filter(
                              (item) => item.id !== soc.id
                            ),
                          },
                        }))
                      }
                      className="p-2 text-red-400 hover:text-red-300 cursor-pointer justify-self-end"
                      title="Remove social link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.08]">
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Privacy Policy Text</label>
              <textarea
                rows={4}
                value={state.contact.privacyPolicy}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, privacyPolicy: e.target.value },
                  }))
                }
                className={`${inputCls} resize-y`}
              />
            </div>
          </div>
        )}

        {/* 9. ENQUIRIES */}
        {activeTab === 'enquiries' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                disabled={state.enquiries.length === 0}
                onClick={() =>
                  exportEnquiriesToCsv(
                    state.enquiries.map((en) => ({
                      Date: en.createdAt.slice(0, 10),
                      Name: en.name,
                      Email: en.email,
                      Phone: en.phone,
                      Company: en.company,
                      Type: en.projectType,
                      Budget: en.budget,
                      Deadline: en.deadline,
                      Status: en.status,
                      Description: en.description,
                    }))
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded border border-white/20 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {state.enquiries.length === 0 ? (
              <div className="p-16 text-center rounded-lg bg-[#151515] border border-dashed border-white/15 text-sm text-[#A0A0A0]">
                No client enquiries yet. Submissions from the Contact form appear here immediately.
              </div>
            ) : (
              <div className="space-y-4">
                {state.enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="p-5 rounded-lg bg-[#151515] border border-white/[0.08] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-base font-semibold">
                          {enq.name}{' '}
                          {enq.company && <span className="text-[#A0A0A0] font-normal">· {enq.company}</span>}
                        </h3>
                        <p className="text-xs text-[#A0A0A0] mt-0.5">
                          {enq.email} {enq.phone ? `· ${enq.phone}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={enq.status}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              enquiries: prev.enquiries.map((x) =>
                                x.id === enq.id
                                  ? { ...x, status: e.target.value as 'new' | 'read' | 'replied' }
                                  : x
                              ),
                            }))
                          }
                          className="px-2.5 py-1 text-xs bg-[#090909] border border-white/15 rounded"
                        >
                          <option value="new">New</option>
                          <option value="read">Read</option>
                          <option value="replied">Replied</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              enquiries: prev.enquiries.filter((x) => x.id !== enq.id),
                            }))
                          }
                          className="p-1.5 text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--accent)]">
                      {enq.projectType} · {enq.budget}
                      {enq.deadline ? ` · Deadline: ${enq.deadline}` : ''}
                    </p>
                    <p className="text-sm text-[#F5F5F5]/90 leading-relaxed">{enq.description}</p>
                    {enq.referenceLink && (
                      <a
                        href={enq.referenceLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[var(--accent)] hover:underline inline-block"
                      >
                        Reference: {enq.referenceLink}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 10. THEME SETTINGS */}
        {activeTab === 'theme' && (
          <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {(
                [
                  { key: 'bgPrimary', label: 'Primary BG' },
                  { key: 'bgSecondary', label: 'Secondary BG' },
                  { key: 'textPrimary', label: 'Primary Text' },
                  { key: 'textSecondary', label: 'Secondary Text' },
                  { key: 'accent', label: 'Accent Color' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] text-[#A0A0A0] mb-1.5">{field.label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={state.theme[field.key]}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, [field.key]: e.target.value },
                        }))
                      }
                      className="w-9 h-9 rounded border border-white/15 bg-transparent cursor-pointer"
                    />
                    <span className="text-[11px] text-[#A0A0A0] tabular-nums">
                      {state.theme[field.key]}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-white/[0.08]">
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1.5">Heading Font</label>
                <select
                  value={state.theme.headingFont}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, headingFont: e.target.value },
                    }))
                  }
                  className={inputCls}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1.5">Body Font</label>
                <select
                  value={state.theme.bodyFont}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, bodyFont: e.target.value },
                    }))
                  }
                  className={inputCls}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#A0A0A0] mb-1.5 tabular-nums">
                  Film Grain Intensity: {Math.round(state.theme.grainOpacity * 100)}%
                </label>
                <input
                  type="range"
                  min={0}
                  max={0.14}
                  step={0.005}
                  value={state.theme.grainOpacity}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, grainOpacity: parseFloat(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#D4FF3F] mt-2 cursor-pointer"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                updateState((prev) => ({ ...prev, theme: DEFAULT_THEME }));
                notify('Default theme palette restored', 'info');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded border border-white/15 hover:border-white/40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default Palette</span>
            </button>
          </div>
        )}

        {/* 11. SEO SETTINGS */}
        {activeTab === 'seo' && (
          <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-5">
            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Meta Title</label>
              <input
                type="text"
                value={state.seo.metaTitle}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    seo: { ...prev.seo, metaTitle: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Meta Description</label>
              <textarea
                rows={3}
                value={state.seo.metaDescription}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    seo: { ...prev.seo, metaDescription: e.target.value },
                  }))
                }
                className={`${inputCls} resize-y`}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A0A0A0] mb-1">Keywords</label>
              <input
                type="text"
                value={state.seo.keywords}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    seo: { ...prev.seo, keywords: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="p-5 rounded-md bg-[#090909] border border-white/10">
              <p className="text-[11px] text-[#A0A0A0] mb-2">Search Snippet Preview</p>
              <p className="text-base font-medium text-[#93c5fd]">{state.seo.metaTitle}</p>
              <p className="text-xs text-[#A0A0A0] mt-1 leading-relaxed">
                {state.seo.metaDescription}
              </p>
            </div>
          </div>
        )}

        {/* 12. STORAGE, SECURITY & OPTIONAL FIREBASE */}
        {activeTab === 'storage' && (
          <div className="space-y-6">
            <div className="p-6 rounded-lg bg-[#151515] border border-[var(--accent)]/35 space-y-4">
              <h2 className="font-heading text-base font-semibold">
                Export Standalone HTML & Share Link
              </h2>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">
                Download a single self-contained <span className="text-[#F5F5F5]">.html</span> file containing all your edited text, colors, fonts, images, and videos (videos up to 25 MB are embedded directly; YouTube/Vimeo/direct URLs stay linked). Host it anywhere to share a public HTML link.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={exportingHtml}
                  onClick={handleExportStandaloneHtml}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer disabled:opacity-50"
                >
                  <FileCode2 className="w-4 h-4" />
                  <span>{exportingHtml ? 'Building HTML...' : 'Export Standalone HTML'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLiveLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded border border-white/20 text-[#F5F5F5] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Live Link</span>
                </button>
              </div>
            </div>

            <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-4">
              <h2 className="font-heading text-base font-semibold">IndexedDB Permanent Media Store</h2>
              <p className="text-xs text-[#A0A0A0]">
                {storageStats.count} binary files stored locally ({formatBytes(storageStats.totalBytes)}). Uploaded videos and images remain permanently saved across refreshes until deleted.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={exportBackup}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-[#F5F5F5] text-[#090909] hover:bg-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON Backup</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded border border-white/20 text-[#F5F5F5] hover:border-[var(--accent)] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON Backup</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={resetAllData}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded border border-red-400/30 text-red-400 hover:bg-red-500 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
              </div>
            </div>

            <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-3">
              <h2 className="font-heading text-base font-semibold">Change Owner Passcode</h2>
              <div className="flex flex-col sm:flex-row gap-3 max-w-md">
                <input
                  type="password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  placeholder="Enter new passcode (min 4 chars)"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newPasscode.trim().length < 4) {
                      notify('Passcode must be at least 4 characters', 'error');
                      return;
                    }
                    updateState((prev) => ({ ...prev, adminPasscode: newPasscode.trim() }));
                    setNewPasscode('');
                    notify('Admin passcode updated', 'success');
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer whitespace-nowrap"
                >
                  Update Passcode
                </button>
              </div>
            </div>

            <div className="p-6 rounded-lg bg-[#151515] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading text-base font-semibold">
                    Optional Firebase Cloud Sync
                  </h2>
                  <p className="text-xs text-[#A0A0A0] mt-0.5">
                    IndexedDB works offline out of the box. Add your own Firebase project details below if you later want cross-device cloud sync.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={state.firebaseConfig.enabled}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        firebaseConfig: { ...prev.firebaseConfig, enabled: e.target.checked },
                      }))
                    }
                    className="accent-[#D4FF3F]"
                  />
                  <span>Enable</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(['projectId', 'authDomain', 'storageBucket', 'apiKey', 'appId'] as const).map(
                  (key) => (
                    <div key={key}>
                      <label className="block text-[11px] text-[#A0A0A0] mb-1">{key}</label>
                      <input
                        type={key === 'apiKey' ? 'password' : 'text'}
                        value={state.firebaseConfig[key]}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            firebaseConfig: { ...prev.firebaseConfig, [key]: e.target.value },
                          }))
                        }
                        placeholder={`Your Firebase ${key}`}
                        className={inputCls}
                      />
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

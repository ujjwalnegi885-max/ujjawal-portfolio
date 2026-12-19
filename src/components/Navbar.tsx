import React, { useEffect, useState } from 'react';
import { Download, Lock, Menu, Pencil, Upload, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { downloadStandaloneHtml } from '../lib/exportHtml';
import { EditableText } from './EditableText';

interface NavbarProps {
  onOpenAdmin: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'Selected Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ onOpenAdmin }) => {
  const { state, updateState, editMode, setEditMode, setUploadModalOpen, setEditingProject, notify } =
    usePortfolio();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleToggleEdit = () => {
    const next = !editMode;
    setEditMode(next);
    notify(
      next
        ? 'Edit Mode enabled — click any text or media to edit inline'
        : 'Edit Mode disabled',
      next ? 'success' : 'info'
    );
  };

  const handleOpenUpload = () => {
    setEditingProject(null);
    setUploadModalOpen(true);
    setMobileOpen(false);
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#090909]/88 backdrop-blur-xl border-b border-white/[0.08] py-3.5'
            : 'bg-gradient-to-b from-[#090909]/80 via-[#090909]/35 to-transparent py-5'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 flex items-center justify-between gap-6">
          {/* Brand Wordmark */}
          <a
            href="#home"
            className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 font-heading"
          >
            <EditableText
              id="hero.brandName"
              label="Brand Name"
              value={state.hero.brandName}
              onChange={(val) =>
                updateState((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, brandName: val },
                }))
              }
              allowDelete={false}
            />
          </a>

          {/* Primary Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[var(--text-secondary)]">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-[var(--accent)] hover:after:w-full after:transition-all after:duration-200"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleEdit}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                editMode
                  ? 'bg-[var(--accent)] text-[#090909] border-[var(--accent)]'
                  : 'bg-transparent text-[var(--text-secondary)] border-white/15 hover:text-[var(--text-primary)] hover:border-white/35'
              }`}
              title="Toggle Live Inline Edit Mode"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{editMode ? 'Done Editing' : 'Edit Mode'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenUpload}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded bg-[var(--text-primary)] text-[#090909] hover:bg-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>+ Upload Video</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="p-2 rounded border border-white/15 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-white/35 transition-colors shrink-0 cursor-pointer"
              title="Open Private Admin Studio"
              aria-label="Admin Studio"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors shrink-0 cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Edit Mode Active Floating Toolbar */}
      {editMode && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[800] flex items-center gap-2 px-3 py-2 rounded-lg bg-[#141414]/96 border border-[var(--accent)]/60 shadow-2xl backdrop-blur-xl max-w-[calc(100vw-24px)]">
          <span className="hidden md:inline text-[11px] font-medium text-[var(--text-primary)] px-1.5 whitespace-nowrap">
            Click any text or media to edit / delete
          </span>
          <button
            type="button"
            onClick={handleOpenUpload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Video</span>
          </button>
          <button
            type="button"
            disabled={exportingHtml}
            onClick={async () => {
              setExportingHtml(true);
              try {
                const { skippedLargeVideos } = await downloadStandaloneHtml(state);
                if (skippedLargeVideos.length > 0) {
                  notify(
                    `HTML exported! Skipped >25MB video(s): ${skippedLargeVideos.join(', ')}`,
                    'info'
                  );
                } else {
                  notify('Standalone HTML exported with your latest text & media', 'success');
                }
              } catch {
                notify('Could not export HTML', 'error');
              } finally {
                setExportingHtml(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[var(--accent)]/50 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#090909] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingHtml ? 'Exporting...' : 'Export HTML'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleEdit}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-white/20 text-[#F5F5F5] hover:border-white/40 cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>
      )}

      {/* Animated Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className="absolute inset-0 bg-black/80 backdrop-blur-md"
          onClick={() => setMobileOpen(false)}
        />
        <nav
          className={`absolute top-0 right-0 h-full w-[min(84vw,320px)] bg-[#111111] border-l border-white/10 pt-24 px-7 pb-8 flex flex-col justify-between transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex flex-col gap-5">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-2xl font-heading font-semibold tracking-tight text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex flex-col gap-3 pt-6 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                handleToggleEdit();
                setMobileOpen(false);
              }}
              className="flex items-center justify-center gap-2 py-3 text-xs font-medium rounded border border-white/15 text-[var(--text-primary)] cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>{editMode ? 'Exit Edit Mode' : 'Edit Mode'}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenUpload}
              className="flex items-center justify-center gap-2 py-3 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>+ Upload Video</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="flex items-center justify-center gap-2 py-3 text-xs font-medium rounded border border-white/15 text-[var(--text-secondary)] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Admin Studio</span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};

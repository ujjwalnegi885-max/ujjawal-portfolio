import React, { useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

const WEIGHT_OPTIONS = [
  { label: 'Regular', value: '400' },
  { label: 'Medium', value: '500' },
  { label: 'SemiBold', value: '600' },
  { label: 'Bold', value: '700' },
];

const COLOR_SWATCHES = ['#F5F5F5', '#A0A0A0', '#D4FF3F', '#FFFFFF', '#737373', '#F59E0B', '#38BDF8'];

export const FloatingTextEditor: React.FC = () => {
  const { activeTextTarget, closeTextEditor, notify } = usePortfolio();
  const [text, setText] = useState('');
  const [fontWeight, setFontWeight] = useState('');
  const [color, setColor] = useState('');

  useEffect(() => {
    if (!activeTextTarget) return;
    setText(activeTextTarget.value);
    setFontWeight(activeTextTarget.style?.fontWeight || '');
    setColor(activeTextTarget.style?.color || '');
  }, [activeTextTarget]);

  if (!activeTextTarget) return null;

  // Smart clamped viewport position
  const panelWidth = 340;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const left = Math.max(16, Math.min(vw - panelWidth - 16, activeTextTarget.rect.left));
  const preferBelow = activeTextTarget.rect.bottom + 260 < vh;
  const top = preferBelow
    ? Math.max(76, activeTextTarget.rect.bottom + 10)
    : Math.max(76, activeTextTarget.rect.top - 250);

  const handleSave = () => {
    activeTextTarget.onSave(text, {
      fontWeight: fontWeight || undefined,
      color: color || undefined,
      deleted: false,
    });
    notify(`Updated ${activeTextTarget.label}`, 'success');
    closeTextEditor();
  };

  const handleDelete = () => {
    if (!activeTextTarget.onDelete) return;
    activeTextTarget.onDelete();
    notify(`Cleared ${activeTextTarget.label}`, 'info');
    closeTextEditor();
  };

  return (
    <div
      className="fixed inset-0 z-[1050]"
      onClick={closeTextEditor}
    >
      <div
        className="fixed bg-[#141414]/98 border border-white/15 rounded-lg p-4 shadow-2xl backdrop-blur-xl w-[340px] max-w-[calc(100vw-32px)]"
        style={{ top, left }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
          <span className="text-xs font-semibold text-[#F5F5F5] tracking-wide">
            Edit · {activeTextTarget.label}
          </span>
          <button
            type="button"
            onClick={closeTextEditor}
            className="text-[#A0A0A0] hover:text-white cursor-pointer"
            aria-label="Close editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="block text-[11px] text-[#A0A0A0] mb-1.5">Content</label>
        {activeTextTarget.multiline ? (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            rows={4}
            className="w-full px-3 py-2 text-sm bg-[#090909] border border-white/15 rounded text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)] mb-3 resize-y"
            autoFocus
          />
        ) : (
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') closeTextEditor();
            }}
            className="w-full px-3 py-2 text-sm bg-[#090909] border border-white/15 rounded text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)] mb-3"
            autoFocus
          />
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-[11px] text-[#A0A0A0] mb-1.5">Font Weight</label>
            <select
              value={fontWeight}
              onChange={(e) => setFontWeight(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-[#090909] border border-white/15 rounded text-[#F5F5F5] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">Default</option>
              {WEIGHT_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label} ({w.value})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#A0A0A0] mb-1.5">Text Color</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={color || '#F5F5F5'}
                onChange={(e) => setColor(e.target.value)}
                className="w-7 h-7 rounded border border-white/15 bg-transparent cursor-pointer shrink-0"
              />
              <button
                type="button"
                onClick={() => setColor('')}
                className="text-[11px] text-[#A0A0A0] hover:text-white cursor-pointer underline"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 mb-4">
          {COLOR_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              className="w-5 h-5 rounded-full border border-white/25 cursor-pointer transition-transform hover:scale-110"
              style={{
                backgroundColor: swatch,
                outline: color === swatch ? '2px solid var(--accent)' : 'none',
                outlineOffset: '2px',
              }}
              aria-label={`Set color ${swatch}`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          {activeTextTarget.onDelete ? (
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/15 rounded transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeTextEditor}
              className="px-3 py-1.5 text-xs text-[#A0A0A0] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded bg-[var(--accent)] text-[#090909] hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { InlineTextStyle } from '../types/portfolio';

interface EditableTextProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div' | 'a';
  className?: string;
  multiline?: boolean;
  placeholder?: string;
  allowDelete?: boolean;
  href?: string;
  style?: React.CSSProperties;
}

export const EditableText: React.FC<EditableTextProps> = ({
  id,
  label,
  value,
  onChange,
  as = 'span',
  className = '',
  multiline = false,
  placeholder = 'Click to add text',
  allowDelete = true,
  href,
  style,
}) => {
  const { editMode, state, updateState, openTextEditor } = usePortfolio();
  const savedStyle: InlineTextStyle = state.inlineStyles[id] || {};

  if (savedStyle.deleted && !editMode) {
    return null;
  }

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    openTextEditor({
      id,
      label,
      value: savedStyle.deleted ? '' : value,
      multiline,
      style: savedStyle,
      rect,
      onSave: (nextVal, nextStyle) => {
        onChange(nextVal);
        updateState((prev) => ({
          ...prev,
          inlineStyles: {
            ...prev.inlineStyles,
            [id]: { ...nextStyle, deleted: false },
          },
        }));
      },
      onDelete: allowDelete
        ? () => {
            onChange('');
            updateState((prev) => ({
              ...prev,
              inlineStyles: {
                ...prev.inlineStyles,
                [id]: { ...savedStyle, deleted: true },
              },
            }));
          }
        : undefined,
    });
  };

  const mergedStyle: React.CSSProperties = {
    ...style,
    ...(savedStyle.fontWeight ? { fontWeight: savedStyle.fontWeight } : {}),
    ...(savedStyle.color ? { color: savedStyle.color } : {}),
  };

  const Tag = as as React.ElementType;

  if (!value && !editMode) return null;

  return (
    <Tag
      href={as === 'a' && !editMode ? href : undefined}
      onClick={editMode ? handleClick : undefined}
      className={`${className} ${editMode ? 'edit-mode-target' : ''} ${
        savedStyle.deleted && editMode ? 'opacity-45 italic text-xs' : ''
      }`}
      style={mergedStyle}
      title={editMode ? `Edit ${label}` : undefined}
    >
      {savedStyle.deleted && editMode
        ? `[Deleted: ${label} — click to restore]`
        : value || (editMode ? `[${placeholder}]` : '')}
    </Tag>
  );
};

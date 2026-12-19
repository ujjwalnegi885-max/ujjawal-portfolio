import type { AspectRatio } from '../types/portfolio';

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function detectClosestAspectRatio(width: number, height: number): AspectRatio {
  if (!width || !height) return '16:9';
  const ratio = width / height;
  const targets: Array<{ label: AspectRatio; value: number }> = [
    { label: '9:16', value: 9 / 16 },
    { label: '4:5', value: 4 / 5 },
    { label: '1:1', value: 1 },
    { label: '16:9', value: 16 / 9 },
    { label: '21:9', value: 21 / 9 },
  ];
  let closest = targets[3];
  let minDiff = Math.abs(ratio - closest.value);
  for (const t of targets) {
    const diff = Math.abs(ratio - t.value);
    if (diff < minDiff) {
      minDiff = diff;
      closest = t;
    }
  }
  return closest.label;
}

export function getAspectClass(ratio: AspectRatio): string {
  switch (ratio) {
    case '9:16':
      return 'aspect-[9/16]';
    case '4:5':
      return 'aspect-[4/5]';
    case '1:1':
      return 'aspect-square';
    case '21:9':
      return 'aspect-[21/9]';
    case '16:9':
    default:
      return 'aspect-video';
  }
}

export function parseVideoSource(url: string): {
  type: 'youtube' | 'vimeo' | 'direct' | 'none';
  embedUrl: string | null;
} {
  if (!url) return { type: 'none', embedUrl: null };
  const trimmed = url.trim();

  // YouTube
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`,
    };
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1&title=0&byline=0&portrait=0`,
    };
  }

  return { type: 'direct', embedUrl: trimmed };
}

export function extractVideoMetadata(
  file: File
): Promise<{ durationSeconds: number; durationLabel: string; aspectRatio: AspectRatio; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    };

    video.onloadedmetadata = () => {
      const durationSeconds = video.duration || 0;
      const width = video.videoWidth || 1920;
      const height = video.videoHeight || 1080;
      const aspectRatio = detectClosestAspectRatio(width, height);
      cleanup();
      resolve({
        durationSeconds,
        durationLabel: formatDuration(durationSeconds),
        aspectRatio,
        width,
        height,
      });
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Could not read video metadata'));
    };

    video.src = url;
  });
}

export function captureFrameThumbnail(videoEl: HTMLVideoElement): string | null {
  try {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return null;
    const canvas = document.createElement('canvas');
    const maxW = 1280;
    const scale = Math.min(1, maxW / videoEl.videoWidth);
    canvas.width = Math.round(videoEl.videoWidth * scale);
    canvas.height = Math.round(videoEl.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

export function exportEnquiriesToCsv(
  rows: Array<Record<string, string>>
): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `enquiries_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

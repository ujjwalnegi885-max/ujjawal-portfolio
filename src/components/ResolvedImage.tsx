import React, { useState } from 'react';
import { useResolvedMediaUrl } from '../context/PortfolioContext';

interface ResolvedImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const ResolvedImage: React.FC<ResolvedImageProps> = ({ src, alt, className = '' }) => {
  const resolved = useResolvedMediaUrl(src);
  const [failed, setFailed] = useState(false);

  if (!resolved || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#1d1d1d] to-[#0a0a0a] text-white/40 text-xs p-2 text-center ${className}`}
      >
        {alt}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

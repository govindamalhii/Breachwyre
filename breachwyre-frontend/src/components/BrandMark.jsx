import React from 'react';

export default function BrandMark({ className = 'w-7 h-7', variant = 'mark' }) {
  const src = variant === 'full' ? '/logo.png' : '/brand-mark.png';

  return (
    <img
      src={src}
      alt="Breachwyre"
      className={`object-contain select-none ${className}`}
      draggable={false}
    />
  );
}

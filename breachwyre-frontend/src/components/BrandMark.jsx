import React from 'react';

/**
 * Single-weight geometric wire-join mark.
 * Designed on a 32x32 grid so stroke geometry remains crisp from 16px favicons up to 1024px icons.
 * Supports `tone="dark" | "light"` and optional wordmark lockup.
 */
export default function BrandMark({
  className = 'w-7 h-7',
  tone = 'dark',
  showWordmark = false,
  wordmarkClassName = '',
}) {
  const isDark = tone === 'dark';
  const boxFill = isDark ? '#111315' : '#F6F6F4';
  const boxStroke = isDark ? '#111315' : '#DCDCD4';
  const wireStroke = isDark ? '#F6F6F4' : '#111315';

  const mark = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="0.5" y="0.5" width="31" height="31" rx="5.5" fill={boxFill} stroke={boxStroke} />
      <path
        d="M6.5 11.5H12.5L15 14M25.5 20.5H19.5L17 18M6.5 20.5H12.5L19.5 11.5H25.5"
        stroke={wireStroke}
        strokeWidth="1.85"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="14.75" y="14.75" width="2.5" height="2.5" fill="#B45309" />
    </svg>
  );

  if (!showWordmark) {
    return mark;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${wordmarkClassName}`}>
      {mark}
      <span
        className={`text-[15px] font-semibold tracking-[-0.02em] ${
          isDark ? 'text-[#111315]' : 'text-[#F6F6F4]'
        }`}
      >
        Breach<span className={isDark ? 'text-[#555B66]' : 'text-[#9DA3AE]'}>Wyre</span>
      </span>
    </span>
  );
}

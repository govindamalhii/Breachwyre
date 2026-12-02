import React from 'react';

export default function BrandMark({ className = 'w-7 h-7' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#09090B" />
      <path
        d="M16 6.5L8.5 9.8V15.6C8.5 20.6 11.7 24.7 16 26.2C20.3 24.7 23.5 20.6 23.5 15.6V9.8L16 6.5Z"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M12.2 16H17.5" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
      <circle cx="19.5" cy="16" r="1.75" fill="#10B981" />
    </svg>
  );
}

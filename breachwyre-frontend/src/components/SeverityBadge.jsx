import React from 'react';

export default function SeverityBadge({ severity }) {
  const num = Number(severity ?? 5);
  let style = 'bg-[#F6F6F4] text-[#555B66] border-[#DCDCD4]';
  let label = 'LOW';

  if (num >= 8) {
    style = 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
    label = 'CRITICAL';
  } else if (num >= 5) {
    style = 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    label = 'ELEVATED';
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-xs font-mono text-[11px] font-medium border ${style}`}>
      {label} · {num}/10
    </span>
  );
}

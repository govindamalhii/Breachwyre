import React from 'react';
import { Lock, WifiOff, Inbox, Loader2 } from 'lucide-react';

/**
 * Reusable Swiss/editorial system state block for loading, empty, offline-KEV, and 403 permission-denied states.
 */
export default function StateNotice({
  variant = 'empty', // 'loading' | 'empty' | 'offline-kev' | 'forbidden'
  code,
  title,
  description,
  actionLabel,
  onAction,
}) {
  if (variant === 'loading') {
    return (
      <div className="bg-white border border-[#DCDCD4] rounded-sm p-8 flex items-center gap-3 text-sm text-[#555B66]">
        <Loader2 className="w-4 h-4 animate-spin text-[#111315] shrink-0" />
        <span className="font-mono text-xs uppercase tracking-wider">{title || 'Loading telemetry...'}</span>
      </div>
    );
  }

  const config = {
    empty: {
      icon: Inbox,
      tag: code || 'STATE · EMPTY',
      border: 'border-[#DCDCD4]',
      bg: 'bg-white',
      tagColor: 'text-[#555B66] border-[#DCDCD4] bg-[#F6F6F4]',
    },
    'offline-kev': {
      icon: WifiOff,
      tag: code || 'OFFLINE / FALLBACK CACHE',
      border: 'border-[#FDE68A]',
      bg: 'bg-[#FFFBEB]',
      tagColor: 'text-[#B45309] border-[#FDE68A] bg-white',
    },
    forbidden: {
      icon: Lock,
      tag: code || 'HTTP 403 · ACCESS DENIED',
      border: 'border-[#FECACA]',
      bg: 'bg-[#FEF2F2]',
      tagColor: 'text-[#B91C1C] border-[#FECACA] bg-white',
    },
  }[variant] || {
    icon: Inbox,
    tag: 'STATE',
    border: 'border-[#DCDCD4]',
    bg: 'bg-white',
    tagColor: 'text-[#555B66] border-[#DCDCD4] bg-[#F6F6F4]',
  };

  const Icon = config.icon;

  return (
    <div className={`border ${config.border} ${config.bg} rounded-sm p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5`}>
      <div className="space-y-2 max-w-xl">
        <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium px-2 py-0.5 border rounded-xs ${config.tagColor}`}>
          <Icon className="w-3.5 h-3.5 shrink-0" />
          {config.tag}
        </span>
        <h3 className="text-base font-semibold text-[#111315] tracking-[-0.01em]">{title}</h3>
        {description && <p className="text-xs sm:text-sm text-[#555B66] leading-relaxed">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-4 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm transition-colors shrink-0 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

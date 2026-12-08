import React from 'react';

export function ActionButton({
  children,
  onClick,
  active = false,
  className = '',
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`px-4 h-8 rounded-full border text-[11px] font-semibold tracking-wider uppercase transition-colors duration-150 active:scale-[0.98] cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-surface-container-high ${
        active
          ? 'border-primary bg-primary text-on-primary font-bold'
          : 'border-outline-variant hover:border-primary hover:text-primary text-text-muted bg-surface-container-high'
      } ${className}`}
    >
      {children}
    </button>
  );
}

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';

export function Toast() {
  const toast = useToolStore((state) => state.toast);
  const dismissToast = useToolStore((state) => state.dismissToast);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast || paused) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 6000);
    return () => clearTimeout(timer);
  }, [toast, paused, dismissToast]);

  if (!toast) return null;

  const handleAction = () => {
    if (toast.onAction) toast.onAction();
    dismissToast();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="fixed bottom-12 right-4 z-[90] flex items-center gap-3 px-3.5 py-2.5 rounded-md bg-surface-container-highest border border-outline-variant text-text-base shadow-xl text-xs font-sans animate-scale-up"
    >
      <span>{toast.message}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={handleAction}
          className="px-2 py-1 rounded bg-primary text-on-primary font-bold text-[11px] uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-surface-container-highest"
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="p-1 text-text-muted hover:text-text-base rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <X size={13} />
      </button>
    </div>
  );
}

import React, { useEffect } from 'react';
import { useToolStore } from '../../store/useToolStore';
import { X, CornerDownLeft, Clipboard } from 'lucide-react';

export function HistoryDrawer() {
  const isOpen = useToolStore((state) => state.historyDrawerOpen);
  const setOpen = useToolStore((state) => state.setHistoryDrawerOpen);
  const activeTool = useToolStore((state) => state.activeTool);
  const toolData = useToolStore((state) => state.tools[activeTool]);
  const updateToolInput = useToolStore((state) => state.updateToolInput);

  const history = toolData?.history || [];

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setOpen]);

  if (!isOpen) return null;

  const handleRestore = (text) => {
    updateToolInput(activeTool, text, { fromHistory: true });
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Input history"
      className="fixed inset-0 z-50 flex justify-end modal-backdrop select-none"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full sm:w-[360px] md:w-[320px] max-w-[92vw] h-full bg-surface-container border-l border-outline-variant/60 flex flex-col justify-between shadow-2xl relative animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-12 px-4 border-b border-outline-variant/60 flex items-center justify-between bg-surface-container-low">
          <span className="text-[11px] font-bold tracking-widest text-primary uppercase font-sans">
            Input History
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close history drawer"
            className="p-2 text-text-muted hover:text-primary transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 p-4 overflow-y-auto bg-surface-container flex flex-col gap-3">
          {history.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-text-muted text-center gap-1.5 py-12">
              <Clipboard size={24} className="opacity-50" aria-hidden="true" />
              <span className="text-[12px] font-medium">No recent inputs saved.</span>
              <span className="text-[11px] text-text-faint leading-relaxed max-w-[220px]">
                Inputs are cached automatically after 1 second of inactivity.
              </span>
            </div>
          ) : (
            history.map((text, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => handleRestore(text)}
                title="Click to restore to Input pane"
                className="group text-left border border-outline-variant/30 hover:border-primary/50 p-3 rounded bg-surface-container-low/40 hover:bg-primary/5 transition-colors cursor-pointer flex flex-col justify-between min-h-[72px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="font-mono text-[11px] text-text-muted group-hover:text-text-base leading-relaxed line-clamp-3 break-all whitespace-pre-wrap">
                  {text}
                </div>
                <div className="flex items-center justify-between w-full mt-2 pt-2 border-t border-outline-variant/10">
                  <span className="text-[9px] font-mono text-text-faint font-semibold tabular-nums">
                    ENTRY #{idx + 1}
                  </span>
                  <span className="text-[9px] font-mono text-primary opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex items-center gap-1 leading-none uppercase">
                    Restore
                    <CornerDownLeft size={10} aria-hidden="true" />
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="h-8 px-4 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-center">
          <span className="text-[9px] font-mono text-text-faint uppercase tracking-wider">
            Saves up to 10 entries per tool
          </span>
        </div>
      </div>
    </div>
  );
}

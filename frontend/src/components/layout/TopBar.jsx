import React from 'react';
import { useToolStore } from '../../store/useToolStore';
import { TOOL_BY_ID } from '../../lib/toolsRegistry';
import { Search, Keyboard, Contrast, History, Terminal } from 'lucide-react';

export function TopBar() {
  const activeTool = useToolStore((state) => state.activeTool);
  const toggleTheme = useToolStore((state) => state.toggleTheme);
  const setCommandPaletteOpen = useToolStore((state) => state.setCommandPaletteOpen);
  const setShortcutsModalOpen = useToolStore((state) => state.setShortcutsModalOpen);
  const setHistoryDrawerOpen = useToolStore((state) => state.setHistoryDrawerOpen);
  const toggleMobileSidebarOpen = useToolStore((state) => state.toggleMobileSidebarOpen);

  const activeToolName = TOOL_BY_ID[activeTool]?.name || activeTool;

  return (
    <header className="h-12 w-full fixed top-0 left-0 bg-surface-container border-b border-outline-variant/60 flex items-center justify-between px-3 sm:px-4 z-50 gap-2">
      <div className="flex items-center gap-2 sm:gap-4 select-none min-w-0">
        <button
          type="button"
          onClick={() => toggleMobileSidebarOpen()}
          className="md:hidden min-w-10 min-h-10 flex flex-col items-center justify-center text-text-muted hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Open tools menu"
        >
          <span className="block h-0.5 w-4 bg-current rounded mb-1" />
          <span className="block h-0.5 w-4 bg-current rounded mb-1" />
          <span className="block h-0.5 w-4 bg-current rounded" />
        </button>
        <div className="flex items-center gap-2 shrink-0">
          <Terminal size={18} className="text-primary" aria-hidden="true" />
          <span className="font-bold text-[15px] sm:text-[16px] tracking-wide text-primary font-sans">Textura</span>
        </div>
        <div className="h-4 w-[1px] bg-outline-variant/50 hidden sm:block" />
        <div className="hidden sm:flex items-center gap-2 text-text-muted text-[11px] font-semibold tracking-widest uppercase min-w-0 truncate">
          <span className="truncate">{activeToolName}</span>
        </div>
      </div>

      <div className="flex items-center flex-1 justify-center min-w-0 px-1 sm:px-0">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search tools (Ctrl+K)"
          className="relative bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 text-text-muted hover:text-text-base p-2 sm:px-4 sm:py-1.5 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer group w-10 h-10 sm:h-8 sm:w-auto sm:max-w-[24rem] md:w-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Search
            size={13}
            className="text-text-faint group-hover:text-primary transition-colors shrink-0 sm:absolute sm:left-3 sm:top-1/2 sm:-translate-y-1/2"
            aria-hidden="true"
          />
          <span className="hidden sm:block w-full text-center truncate text-[11px] leading-none">
            Search tools...
          </span>
          <kbd className="hidden md:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-mono text-text-faint border border-outline-variant/40 rounded px-1 py-0.5 leading-none">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setHistoryDrawerOpen(true)}
          title="Input History (Alt+Z / Alt+Y)"
          aria-label="Open input history"
          className="min-w-9 min-h-9 sm:min-w-8 sm:min-h-8 flex items-center justify-center text-text-muted hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <History size={16} />
        </button>
        <button
          type="button"
          onClick={() => setShortcutsModalOpen(true)}
          title="Keyboard Shortcuts (?)"
          aria-label="Open keyboard shortcuts"
          className="hidden sm:inline-flex min-w-8 min-h-8 items-center justify-center text-text-muted hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Keyboard size={16} />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          title="Toggle Dark/Light Mode"
          aria-label="Toggle color theme"
          className="min-w-9 min-h-9 sm:min-w-8 sm:min-h-8 flex items-center justify-center text-text-muted hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Contrast size={16} />
        </button>

        <div className="h-4 w-[1px] bg-outline-variant/50 mx-1 hidden sm:block" />

        <span className="hidden sm:inline text-[10px] font-mono text-text-faint select-none">
          v1.0.0
        </span>
      </div>
    </header>
  );
}

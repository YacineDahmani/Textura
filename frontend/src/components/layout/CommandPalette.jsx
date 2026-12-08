import React, { useState, useEffect, useRef } from 'react';
import { useToolStore } from '../../store/useToolStore';
import { TOOLS } from '../../lib/toolsRegistry';
import { Search, CornerDownLeft, Terminal } from 'lucide-react';

export function CommandPalette() {
  const isOpen = useToolStore((state) => state.commandPaletteOpen);
  const setOpen = useToolStore((state) => state.setCommandPaletteOpen);
  const setActiveTool = useToolStore((state) => state.setActiveTool);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  const filtered = TOOLS.filter((t) =>
    t.name.toLowerCase().includes(query.toLowerCase()) ||
    t.desc.toLowerCase().includes(query.toLowerCase()) ||
    t.group.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          setActiveTool(filtered[selectedIndex].id);
          setOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filtered, selectedIndex, setOpen, setActiveTool]);

  if (!isOpen) return null;

  const handleSelect = (toolId) => {
    setActiveTool(toolId);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search tools"
      className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4 modal-backdrop select-none"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[480px] bg-surface-container border border-outline-variant/60 rounded shadow-2xl overflow-hidden animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-3 py-3 gap-2.5 bg-surface-container-low border-b border-outline-variant/60">
          <Search size={16} className="text-text-faint shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search tools or categories..."
            aria-label="Filter tools"
            className="flex-1 bg-transparent border-none outline-none text-[13px] font-sans text-text-base placeholder:text-text-faint"
          />
          <span className="text-[10px] font-mono text-text-faint select-none">
            ESC to close
          </span>
        </div>

        <div role="listbox" className="max-h-[300px] overflow-y-auto p-2 flex flex-col gap-0.5 bg-surface-container">
          {filtered.length === 0 ? (
            <div className="text-center py-6 text-text-muted text-[12px] flex flex-col items-center gap-2">
              <span>No matching tools found for "{query}".</span>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            filtered.map((tool, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  key={tool.id}
                  onClick={() => handleSelect(tool.id)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full text-left px-3 py-2.5 rounded transition-colors cursor-pointer flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? 'bg-primary/10 text-primary border border-primary/25'
                      : 'border border-transparent text-text-muted hover:text-text-base hover:bg-surface-container-high/40'
                  }`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <Terminal size={12} className={isSelected ? 'text-primary' : 'text-text-faint'} aria-hidden="true" />
                      <span className="text-[12px] font-semibold">{tool.name}</span>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-surface-container-low rounded border border-outline-variant/20 uppercase tracking-widest text-text-faint">
                        {tool.group}
                      </span>
                    </div>
                    <span className="text-[10px] text-text-faint leading-relaxed line-clamp-1">
                      {tool.desc}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="text-[9px] font-mono text-primary flex items-center gap-1 opacity-80 leading-none uppercase shrink-0 ml-2">
                      Select
                      <CornerDownLeft size={10} aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="h-8 px-3 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-between">
          <span className="text-[9px] font-mono text-text-faint">
            Use ↑ ↓ keys to navigate
          </span>
          <span className="text-[9px] font-mono text-text-faint">
            Press Enter to open
          </span>
        </div>
      </div>
    </div>
  );
}

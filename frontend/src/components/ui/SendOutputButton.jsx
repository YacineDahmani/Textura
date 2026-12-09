import React, { useState, useRef, useEffect } from 'react';
import { Send, ChevronDown } from 'lucide-react';
import { TOOL_GROUPS } from '../../lib/toolsRegistry';
import { useToolStore } from '../../store/useToolStore';

const NON_INPUT_TOOLS = new Set(['id-generator']);

export function SendOutputButton({ text, currentToolId, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const sendOutputToTool = useToolStore((state) => state.sendOutputToTool);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!text || text.trim() === '' || text.startsWith('Error: ') || text.startsWith('Remote Error: ')) {
    return null;
  }

  const handleSend = (targetToolId, slot = 'input') => {
    sendOutputToTool(targetToolId, text, { slot });
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className="relative inline-block text-left select-none">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors text-[11px] font-semibold uppercase cursor-pointer border border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isOpen
            ? 'text-primary bg-primary/10 border-primary/20'
            : 'text-text-muted hover:text-primary hover:bg-surface-container-high'
        } ${className}`}
        title="Send output directly into another tool's input"
      >
        <Send size={12} className="shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Send To</span>
        <ChevronDown
          size={11}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-60 max-h-80 overflow-y-auto origin-top-right rounded bg-surface-container-high border border-outline-variant shadow-xl z-50 animate-scale-up"
        >
          <div className="px-3 py-1.5 border-b border-outline-variant/60 bg-surface-container-lowest/50 sticky top-0 z-10">
            <span className="text-[9px] font-bold tracking-widest text-text-faint uppercase font-mono">
              Send Output To
            </span>
          </div>

          <div className="py-1 flex flex-col">
            {TOOL_GROUPS.map((group) => {
              const targets = group.tools.filter(
                (t) => t.id !== currentToolId && !NON_INPUT_TOOLS.has(t.id)
              );
              if (targets.length === 0) return null;

              return (
                <div key={group.title} className="py-0.5">
                  <div className="px-3 py-1 text-[9px] font-bold tracking-widest text-text-faint uppercase font-mono">
                    {group.title}
                  </div>
                  {targets.map((tool) => {
                    const Icon = tool.icon;
                    if (tool.id === 'diff-viewer') {
                      return (
                        <div
                          key={tool.id}
                          className="px-3 py-1.5 flex items-center justify-between gap-2 text-[12px] font-sans text-text-muted hover:bg-primary/5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon size={13} className="shrink-0 text-text-faint" aria-hidden="true" />
                            <span className="truncate">{tool.name}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleSend('diff-viewer', 'input')}
                              className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded border border-outline-variant/50 bg-surface-container hover:border-primary hover:text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              Text A
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleSend('diff-viewer', 'inputB')}
                              className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded border border-outline-variant/50 bg-surface-container hover:border-primary hover:text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              Text B
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        type="button"
                        role="menuitem"
                        key={tool.id}
                        onClick={() => handleSend(tool.id)}
                        className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[12px] font-sans text-text-muted hover:text-text-base hover:bg-primary/5 hover:border-l-2 hover:border-primary border-l-2 border-transparent transition-colors cursor-pointer group focus-visible:outline-none focus-visible:bg-primary/10"
                      >
                        <Icon
                          size={13}
                          className="shrink-0 text-text-faint group-hover:text-primary transition-colors"
                          aria-hidden="true"
                        />
                        <span className="truncate">{tool.name}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { TOOL_GROUPS } from '../../lib/toolsRegistry';

export function Sidebar() {
  const activeTool = useToolStore((state) => state.activeTool);
  const setActiveTool = useToolStore((state) => state.setActiveTool);
  const sidebarExpanded = useToolStore((state) => state.sidebarExpanded);
  const toggleSidebarExpanded = useToolStore((state) => state.toggleSidebarExpanded);
  const mobileSidebarOpen = useToolStore((state) => state.mobileSidebarOpen);
  const setMobileSidebarOpen = useToolStore((state) => state.setMobileSidebarOpen);

  const showLabels = sidebarExpanded || mobileSidebarOpen;

  return (
    <>
      <div
        className={`fixed inset-0 top-12 z-30 bg-black/50 transition-opacity duration-200 md:hidden ${
          mobileSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileSidebarOpen(false)}
      />
      <aside
        aria-label="Tools navigation"
        className={`fixed left-0 top-12 z-40 flex h-[calc(100dvh-48px)] flex-col overflow-x-hidden select-none border-r border-outline-variant/60 bg-surface-container-low py-3 transition-transform duration-200 ease-out md:translate-x-0 ${
          mobileSidebarOpen
            ? 'w-[min(19rem,85vw)] translate-x-0 shadow-[8px_0_24px_rgba(0,0,0,0.3)]'
            : '-translate-x-full w-[min(19rem,85vw)]'
        } ${sidebarExpanded ? 'md:w-[220px] md:shadow-[8px_0_24px_rgba(0,0,0,0.3)]' : 'md:w-14'}`}
      >
        <div className="flex items-center justify-between px-4 pb-3 md:hidden">
          <span className="text-[11px] font-bold tracking-widest text-primary uppercase font-sans">Tools</span>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded p-2 text-text-muted transition-colors hover:bg-surface-container-high hover:text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Close tools menu"
          >
            <span className="block h-0.5 w-3.5 translate-y-[3px] rotate-45 rounded bg-current" />
            <span className="block h-0.5 w-3.5 -translate-y-[1px] -rotate-45 rounded bg-current" />
          </button>
        </div>

        <div className="hidden md:flex items-center justify-end px-2 pb-2">
          <button
            type="button"
            onClick={toggleSidebarExpanded}
            aria-label={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className="flex h-8 w-full items-center justify-center rounded text-text-muted hover:bg-surface-container-high hover:text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {sidebarExpanded ? (
              <span className="flex w-full items-center justify-between px-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-text-faint">Tools</span>
                <PanelLeftClose size={15} />
              </span>
            ) : (
              <PanelLeftOpen size={15} />
            )}
          </button>
        </div>

        <nav className="flex h-full w-full flex-col gap-3 overflow-y-auto scrollbar-hide">
          {TOOL_GROUPS.map((group, groupIdx) => (
            <React.Fragment key={group.title}>
              {groupIdx > 0 && (
                <div className="mx-3 my-0.5 border-t border-outline-variant/30" />
              )}
              <div className="flex w-full flex-col gap-1 px-2">
                {showLabels && (
                  <span className="px-3 py-1 text-[9px] font-bold tracking-widest text-text-faint uppercase font-mono">
                    {group.title}
                  </span>
                )}

                {group.tools.map((tool) => {
                  const Icon = tool.icon;
                  const isActive = activeTool === tool.id;

                  return (
                    <button
                      type="button"
                      key={tool.id}
                      onClick={() => {
                        setActiveTool(tool.id);
                        setMobileSidebarOpen(false);
                      }}
                      title={!showLabels ? tool.name : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative flex h-9 w-full items-center gap-3 rounded px-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isActive
                          ? 'border-l-2 border-primary bg-primary/10 text-primary'
                          : 'text-text-muted hover:bg-surface-container-high hover:text-text-base'
                      }`}
                    >
                      <Icon
                        size={16}
                        className={`shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-text-muted'}`}
                        aria-hidden="true"
                      />
                      {showLabels && (
                        <span className="text-[12px] font-medium leading-none whitespace-nowrap">
                          {tool.name}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </nav>
      </aside>
    </>
  );
}

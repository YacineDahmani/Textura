import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { computeTextMetrics } from '../../lib/textMetrics';

export function WorkspaceLayout({
  children,
  actionChips = null,
  customLayout = false,
  showSwap = false,
}) {
  const activeTool = useToolStore((state) => state.activeTool);
  const toolData = useToolStore((state) => state.tools[activeTool]);
  const backendOnline = useToolStore((state) => state.backendOnline);
  const swapToolInputOutput = useToolStore((state) => state.swapToolInputOutput);

  const [splitRatio, setSplitRatio] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);
  const isDraggingRef = useRef(false);

  const [activeMobileTab, setActiveMobileTab] = useState('input');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    setActiveMobileTab('input');
  }, [activeTool]);

  const inputText = toolData?.input || '';
  const metrics = useMemo(() => computeTextMetrics(inputText), [inputText]);

  const handleMouseMove = useCallback((e) => {
    if (!isDraggingRef.current || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const relativeX = e.clientX - containerRect.left;
    const percentage = (relativeX / containerRect.width) * 100;
    setSplitRatio(Math.max(20, Math.min(80, percentage)));
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    setIsDragging(false);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    isDraggingRef.current = true;
    setIsDragging(true);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const canSwap = showSwap && Boolean(toolData?.output) && !String(toolData.output).startsWith('Error: ');

  const renderStandardSplit = () => {
    if (!Array.isArray(children) || children.length < 2) return children;
    const [leftPane, rightPane] = children;

    return (
      <div
        ref={containerRef}
        className="flex-1 flex w-full relative overflow-hidden select-none min-h-0 flex-col md:flex-row"
      >
        <div
          style={isMobile ? undefined : { width: `${splitRatio}%` }}
          className={`h-full flex-col shrink-0 min-h-0 min-w-0 overflow-hidden w-full md:w-auto md:flex-1 ${
            isDragging ? 'pointer-events-none select-none' : ''
          } ${isMobile ? (activeMobileTab === 'input' ? 'flex' : 'hidden') : 'flex'}`}
        >
          {leftPane}
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize input and output panes"
          onMouseDown={handleMouseDown}
          className={`hidden md:flex w-[4px] h-full cursor-col-resize bg-outline-variant/20 hover:bg-primary/60 transition-colors shrink-0 z-10 items-center justify-center ${
            isDragging ? 'bg-primary/60' : ''
          }`}
        />

        <div
          style={isMobile ? undefined : { width: `${100 - splitRatio}%` }}
          className={`h-full flex-col shrink-0 min-h-0 min-w-0 overflow-hidden w-full md:w-auto md:flex-1 ${
            isDragging ? 'pointer-events-none select-none' : ''
          } ${isMobile ? (activeMobileTab === 'output' ? 'flex' : 'hidden') : 'flex'}`}
        >
          {rightPane}
        </div>

        {isDragging && (
          <div className="fixed inset-0 z-[9999] cursor-col-resize select-none pointer-events-auto bg-transparent" />
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden select-text relative">
      {isMobile && !customLayout && (
        <div className="flex md:hidden w-full h-11 border-b border-outline-variant/30 bg-surface-container-lowest items-center justify-center shrink-0 px-4 select-none">
          <div className="flex bg-surface-container-high p-0.5 rounded-lg border border-outline-variant/20 w-full max-w-[280px]">
            <button
              type="button"
              onClick={() => setActiveMobileTab('input')}
              className={`flex-1 py-1.5 text-[11px] font-bold tracking-wider uppercase rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeMobileTab === 'input'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-muted hover:text-text-base'
              }`}
            >
              Input
            </button>
            <button
              type="button"
              onClick={() => setActiveMobileTab('output')}
              className={`flex-1 py-1.5 text-[11px] font-bold tracking-wider uppercase rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeMobileTab === 'output'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-muted hover:text-text-base'
              }`}
            >
              Output
            </button>
          </div>
        </div>
      )}

      {customLayout ? children : renderStandardSplit()}

      {(actionChips || showSwap) && (
        <div className="h-12 w-full bg-surface-container-high border-t border-outline-variant/60 flex items-center justify-between px-4 gap-3 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-hide min-w-0">
            {actionChips && (
              <>
                <span className="text-[10px] font-bold tracking-widest text-text-faint uppercase font-mono mr-1 select-none">
                  Options:
                </span>
                <div className="flex items-center gap-2 select-none">
                  {actionChips}
                </div>
              </>
            )}
          </div>

          {showSwap && (
            <button
              type="button"
              disabled={!canSwap}
              onClick={() => swapToolInputOutput(activeTool)}
              title="Swap Input and Output (Ctrl+Shift+S)"
              className="flex items-center gap-1.5 px-3 h-8 rounded-full border border-outline-variant bg-surface-container text-[11px] font-semibold uppercase tracking-wider text-text-muted hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeftRight size={12} aria-hidden="true" />
              <span className="hidden sm:inline">Swap</span>
            </button>
          )}
        </div>
      )}

      <footer className="h-8 w-full bg-surface-container-lowest/80 border-t border-outline-variant/60 flex items-center justify-between px-3 sm:px-4 z-10 select-none shrink-0 font-mono text-[10px] sm:text-[11px] overflow-hidden tabular-nums">
        <div className="flex-1 flex items-center gap-3 text-primary overflow-x-auto whitespace-nowrap scrollbar-hide mr-4">
          <span className="font-semibold">
            Chars: <span className="text-text-base">{metrics.charCount}</span>{' '}
            <span className="text-[9px] text-text-muted">({metrics.noSpaceCharCount} no spaces)</span>
          </span>
          <span className="text-text-faint">·</span>
          <span className="font-semibold">Words: <span className="text-text-base">{metrics.wordCount}</span></span>
          <span className="text-text-faint">·</span>
          <span className="font-semibold">Lines: <span className="text-text-base">{metrics.lineCount}</span></span>
          <span className="text-text-faint">·</span>
          <span className="font-semibold">Bytes: <span className="text-text-base">{metrics.byteStr}</span></span>
          <span className="text-text-faint">·</span>
          <span className="font-semibold text-text-muted">Read: <span className="text-text-base">~{metrics.readTime}m</span></span>
        </div>
        <div className="flex items-center gap-2 text-text-faint text-[9px] uppercase tracking-wider shrink-0 select-none">
          <span className="flex items-center gap-1.5 font-bold" title={backendOnline ? 'Backend API connected' : 'Backend API offline (local tools still work)'}>
            <span
              className={`w-1.5 h-1.5 rounded-full ${backendOnline ? 'bg-success-green' : 'bg-error-red'}`}
              aria-hidden="true"
            />
            {backendOnline ? 'API Online' : 'API Offline'}
          </span>
          <span className="text-outline-variant">|</span>
          <span className="font-bold">UTF-8</span>
        </div>
      </footer>
    </div>
  );
}

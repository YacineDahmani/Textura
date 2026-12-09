import React, { useEffect } from 'react';
import { useToolStore } from './store/useToolStore';
import { useHistory } from './hooks/useHistory';
import { api } from './lib/api';
import { TOOL_INDEX_MAP } from './lib/toolsRegistry';

import { TopBar } from './components/layout/TopBar';
import { Sidebar } from './components/layout/Sidebar';
import { ShortcutsModal } from './components/layout/ShortcutsModal';
import { HistoryDrawer } from './components/layout/HistoryDrawer';
import { CommandPalette } from './components/layout/CommandPalette';
import { Toast } from './components/ui/Toast';

import CaseConverter from './components/tools/CaseConverter';
import TextCleaner from './components/tools/TextCleaner';
import TextStats from './components/tools/TextStats';
import JSONFormatter from './components/tools/JSONFormatter';
import DiffViewer from './components/tools/DiffViewer';
import RegexTester from './components/tools/RegexTester';
import Base64Tool from './components/tools/Base64Tool';
import URLEncoder from './components/tools/URLEncoder';
import HashGenerator from './components/tools/HashGenerator';
import Minifier from './components/tools/Minifier';
import MarkdownTool from './components/tools/MarkdownTool';
import XmlYamlFormatter from './components/tools/XmlYamlFormatter';
import PasswordGenerator from './components/tools/PasswordGenerator';
import FormatConverter from './components/tools/FormatConverter';
import TimestampCronTool from './components/tools/TimestampCronTool';
import JwtInspector from './components/tools/JwtInspector';
import IdGenerator from './components/tools/IdGenerator';

export default function App() {
  const theme = useToolStore((state) => state.theme);
  const activeTool = useToolStore((state) => state.activeTool);
  const setActiveTool = useToolStore((state) => state.setActiveTool);
  const toolData = useToolStore((state) => state.tools[activeTool]);
  const clearToolInput = useToolStore((state) => state.clearToolInput);
  const swapToolInputOutput = useToolStore((state) => state.swapToolInputOutput);
  const triggerTransform = useToolStore((state) => state.triggerTransform);
  const suppressNextHistoryRecord = useToolStore((state) => state.suppressNextHistoryRecord);
  const setSuppressNextHistoryRecord = useToolStore((state) => state.setSuppressNextHistoryRecord);
  const showToast = useToolStore((state) => state.showToast);

  const setCommandPaletteOpen = useToolStore((state) => state.setCommandPaletteOpen);
  const setShortcutsModalOpen = useToolStore((state) => state.setShortcutsModalOpen);
  const shortcutsModalOpen = useToolStore((state) => state.shortcutsModalOpen);
  const setBackendOnline = useToolStore((state) => state.setBackendOnline);

  const { recordHistory } = useHistory();

  useEffect(() => {
    const checkStatus = async () => {
      const isOnline = await api.checkHealth();
      setBackendOnline(isOnline);
    };

    checkStatus();
    const interval = setInterval(checkStatus, 8000);
    return () => clearInterval(interval);
  }, [setBackendOnline]);

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    if (activeTool === 'password-generator' || activeTool === 'jwt-inspector' || activeTool === 'id-generator') return;
    if (suppressNextHistoryRecord) {
      setSuppressNextHistoryRecord(false);
      return;
    }
    if (toolData?.input && toolData.input.trim() !== '') {
      const timer = setTimeout(() => {
        recordHistory(toolData.input);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [activeTool, toolData?.input, suppressNextHistoryRecord, setSuppressNextHistoryRecord, recordHistory]);

  useEffect(() => {
    const handleGlobalShortcuts = (e) => {
      const isTyping =
        document.activeElement.tagName === 'INPUT' ||
        document.activeElement.tagName === 'TEXTAREA';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        triggerTransform();
        return;
      }

      if (e.key === '?' && !isTyping) {
        e.preventDefault();
        setShortcutsModalOpen(!shortcutsModalOpen);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        clearToolInput(activeTool);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        swapToolInputOutput(activeTool);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        if (toolData?.output) {
          navigator.clipboard.writeText(toolData.output)
            .then(() => showToast({ message: 'Output copied to clipboard.' }))
            .catch(() => showToast({ message: 'Clipboard copy failed.' }));
        }
        return;
      }

      if (!isTyping && /^[1-9]$/.test(e.key)) {
        const index = parseInt(e.key, 10) - 1;
        if (TOOL_INDEX_MAP[index]) {
          e.preventDefault();
          setActiveTool(TOOL_INDEX_MAP[index]);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [
    activeTool,
    toolData,
    clearToolInput,
    swapToolInputOutput,
    triggerTransform,
    setCommandPaletteOpen,
    setShortcutsModalOpen,
    shortcutsModalOpen,
    setActiveTool,
    showToast,
  ]);

  const renderActiveTool = () => {
    switch (activeTool) {
      case 'case-converter': return <CaseConverter />;
      case 'text-cleaner': return <TextCleaner />;
      case 'text-stats': return <TextStats />;
      case 'json-formatter': return <JSONFormatter />;
      case 'diff-viewer': return <DiffViewer />;
      case 'regex-tester': return <RegexTester />;
      case 'base64': return <Base64Tool />;
      case 'url-encoder': return <URLEncoder />;
      case 'hash-generator': return <HashGenerator />;
      case 'minifier': return <Minifier />;
      case 'markdown-tool': return <MarkdownTool />;
      case 'xml-yaml-formatter': return <XmlYamlFormatter />;
      case 'password-generator': return <PasswordGenerator />;
      case 'format-converter': return <FormatConverter />;
      case 'timestamp-cron': return <TimestampCronTool />;
      case 'jwt-inspector': return <JwtInspector />;
      case 'id-generator': return <IdGenerator />;
      default: return <CaseConverter />;
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col overflow-hidden bg-bg-base text-text-base select-text">
      <TopBar />

      <div className="flex-1 flex w-full h-[calc(100dvh-48px)] mt-12 relative overflow-hidden">
        <Sidebar />

        <main className="ml-0 md:ml-14 flex-1 flex flex-col relative overflow-hidden bg-bg-base min-w-0 min-h-0">
          {renderActiveTool()}
        </main>
      </div>

      <ShortcutsModal />
      <HistoryDrawer />
      <CommandPalette />
      <Toast />
    </div>
  );
}

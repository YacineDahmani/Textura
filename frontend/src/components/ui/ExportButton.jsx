import React, { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown, Check, FileText, FileCode } from 'lucide-react';

const DIRECT_EXPORT_CONFIG = {
  'json-formatter': () => ({ filename: 'formatted.json', ext: 'json', mime: 'application/json' }),
  'minifier': (mode) => {
    const mimeMap = { html: 'text/html', css: 'text/css', js: 'application/javascript' };
    const ext = mimeMap[mode] ? mode : 'txt';
    return { filename: `minified.${ext}`, ext, mime: mimeMap[ext] || 'text/plain' };
  },
  'xml-yaml-formatter': (mode) => {
    if (mode === 'yaml') return { filename: 'formatted.yaml', ext: 'yaml', mime: 'text/yaml' };
    return { filename: 'formatted.xml', ext: 'xml', mime: 'application/xml' };
  },
  'format-converter': (mode) => {
    const config = {
      json: { filename: 'converted.json', ext: 'json', mime: 'application/json' },
      yaml: { filename: 'converted.yaml', ext: 'yaml', mime: 'text/yaml' },
      toml: { filename: 'converted.toml', ext: 'toml', mime: 'application/toml' },
      csv: { filename: 'converted.csv', ext: 'csv', mime: 'text/csv' },
    };
    return config[mode] || config.json;
  },
  'jwt-inspector': () => ({ filename: 'jwt-decoded.json', ext: 'json', mime: 'application/json' }),
  'id-generator': (mode) => {
    if (mode === 'json') return { filename: 'ids.json', ext: 'json', mime: 'application/json' };
    if (mode === 'csv') return { filename: 'ids.csv', ext: 'csv', mime: 'text/csv' };
    return { filename: 'ids.txt', ext: 'txt', mime: 'text/plain' };
  },
};

export function ExportButton({ text, toolId, mode = '', className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [downloadedFormat, setDownloadedFormat] = useState(null);
  const dropdownRef = useRef(null);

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

  const triggerDownload = (filename, content, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadedFormat(filename.split('.').pop());
    setTimeout(() => setDownloadedFormat(null), 2000);
    setIsOpen(false);
  };

  const handleWordDocExport = () => {
    const escapedParagraphs = text
      .split('\n')
      .map((line) => `<p>${line ? line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '&nbsp;'}</p>`)
      .join('');
    const htmlContent = `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;}p{margin:0 0 10px 0;}</style></head>
<body>${escapedParagraphs}</body>
</html>`;
    triggerDownload('document.doc', htmlContent, 'application/msword');
  };

  const directConfigFn = DIRECT_EXPORT_CONFIG[toolId];
  if (directConfigFn) {
    const { filename, ext, mime } = directConfigFn(mode);
    const isSaved = downloadedFormat === ext;

    return (
      <button
        type="button"
        onClick={() => triggerDownload(filename, text, mime)}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors text-[11px] font-semibold uppercase cursor-pointer border border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isSaved
            ? 'text-success-green bg-success-green/10'
            : 'text-text-muted hover:text-primary hover:bg-surface-container-high'
        } ${className}`}
        title={`Download .${ext} file`}
      >
        {isSaved ? (
          <>
            <Check size={13} className="shrink-0 animate-scale-up" aria-hidden="true" />
            <span>Saved</span>
          </>
        ) : (
          <>
            <Download size={13} className="shrink-0" aria-hidden="true" />
            <span>Export .{ext}</span>
          </>
        )}
      </button>
    );
  }

  const dropdownOptions = toolId === 'markdown-tool'
    ? [
        {
          id: 'html',
          label: 'HTML (.html)',
          icon: <FileCode size={13} />,
          handler: () => triggerDownload('rendered.html', text, 'text/html'),
        },
        {
          id: 'txt',
          label: 'Plain Text (.txt)',
          icon: <FileText size={13} />,
          handler: () => triggerDownload('result.txt', text, 'text/plain'),
        },
      ]
    : [
        {
          id: 'txt',
          label: 'Plain Text (.txt)',
          icon: <FileText size={13} />,
          handler: () => triggerDownload('result.txt', text, 'text/plain'),
        },
        {
          id: 'doc',
          label: 'Word Document (.doc)',
          icon: <FileCode size={13} />,
          handler: handleWordDocExport,
        },
      ];

  return (
    <div ref={dropdownRef} className="relative inline-block text-left select-none">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors text-[11px] font-semibold uppercase cursor-pointer border border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isOpen
            ? 'text-primary bg-primary/10 border-primary/20'
            : 'text-text-muted hover:text-primary hover:bg-surface-container-high'
        } ${className}`}
      >
        <Download size={13} className="shrink-0" aria-hidden="true" />
        <span>Export</span>
        <ChevronDown
          size={11}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-48 origin-top-right rounded bg-surface-container-high border border-outline-variant shadow-xl z-50 overflow-hidden animate-scale-up"
        >
          <div className="px-3 py-1.5 border-b border-outline-variant/60 bg-surface-container-lowest/50">
            <span className="text-[9px] font-bold tracking-widest text-text-faint uppercase font-mono">
              Export Formats
            </span>
          </div>

          <div className="py-1 flex flex-col">
            {dropdownOptions.map((opt) => {
              const isDownloaded = downloadedFormat === opt.id;
              return (
                <button
                  type="button"
                  role="menuitem"
                  key={opt.id}
                  onClick={opt.handler}
                  className="w-full px-3 py-2 flex items-center justify-between text-left text-[12px] font-sans text-text-muted hover:text-text-base hover:bg-primary/5 hover:border-l-2 hover:border-primary border-l-2 border-transparent transition-colors cursor-pointer group focus-visible:outline-none focus-visible:bg-primary/10"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-text-faint group-hover:text-primary transition-colors" aria-hidden="true">
                      {opt.icon}
                    </span>
                    <span>{opt.label}</span>
                  </div>
                  {isDownloaded && (
                    <span className="text-success-green flex items-center gap-0.5 text-[10px] font-semibold animate-scale-up uppercase font-mono">
                      <Check size={11} aria-hidden="true" />
                      Saved
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

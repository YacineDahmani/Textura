import React from 'react';
import { Loader2 } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { useTransform } from '../../hooks/useTransform';
import { api } from '../../lib/api';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { TextArea } from '../ui/TextArea';
import { CopyButton } from '../ui/CopyButton';
import { Badge } from '../ui/Badge';
import { ExportButton } from '../ui/ExportButton';
import { SendOutputButton } from '../ui/SendOutputButton';

export default function HashGenerator() {
  useTransform();

  const toolData = useToolStore((state) => state.tools['hash-generator']);
  const updateToolInput = useToolStore((state) => state.updateToolInput);
  const clearToolInput = useToolStore((state) => state.clearToolInput);
  const backendOnline = useToolStore((state) => state.backendOnline);
  const setBackendOnline = useToolStore((state) => state.setBackendOnline);
  const remoteStatus = useToolStore((state) => state.remoteStatus);
  const triggerTransform = useToolStore((state) => state.triggerTransform);

  const handleRetry = async () => {
    const online = await api.checkHealth();
    setBackendOnline(online);
    if (online) triggerTransform();
  };

  let hashes = { md5: '', sha1: '', sha256: '', sha512: '' };

  if (toolData?.output && !toolData.output.startsWith('Remote Error')) {
    try {
      hashes = JSON.parse(toolData.output);
    } catch {
      // safe fallback
    }
  }

  const hashList = [
    { label: 'MD5', value: hashes.md5 },
    { label: 'SHA-1', value: hashes.sha1 },
    { label: 'SHA-256', value: hashes.sha256 },
    { label: 'SHA-512', value: hashes.sha512 },
  ];

  return (
    <WorkspaceLayout showSwap={false}>
      {/* Left Input Pane */}
      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase">Input</span>
          <button 
            onClick={() => clearToolInput('hash-generator')}
            className="text-[10px] font-bold text-text-faint hover:text-error-red uppercase tracking-wider transition-colors cursor-pointer"
          >
            Clear
          </button>
        </div>
        <div className="flex-1 h-full min-h-0 overflow-hidden flex flex-col">
          {!backendOnline && (
            <div role="alert" className="bg-error-red/10 border-b border-error-red/20 text-error-red text-[11px] font-medium px-4 py-2 flex items-center justify-between gap-2 select-none shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-error-red" aria-hidden="true" />
                <span>Backend API offline. Hash generation is unavailable.</span>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="px-2 py-0.5 rounded border border-error-red/40 hover:bg-error-red/15 text-[10px] font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-red"
              >
                Retry
              </button>
            </div>
          )}
          <TextArea
            value={toolData?.input || ''}
            onChange={(e) => updateToolInput('hash-generator', e.target.value)}
            placeholder="Type or paste plain text to generate digests..."
          />
        </div>
      </div>

      {/* Right Output Pane: Custom List */}
      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase">Digests</span>
            {remoteStatus === 'loading' && (
              <span className="flex items-center gap-1 text-[10px] font-mono text-primary">
                <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                Hashing...
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <SendOutputButton text={toolData?.output || ''} currentToolId="hash-generator" />
            <ExportButton text={toolData?.output || ''} toolId="hash-generator" />
          </div>
        </div>
        
        <div className="flex-1 min-h-0 p-4 bg-surface-container-low/20 overflow-y-auto flex flex-col gap-4 select-text">
          {hashList.map((hash) => (
            <div key={hash.label} className="flex flex-col gap-1.5 bg-surface-container-low/40 border border-outline-variant/20 p-3 rounded">
              <div className="flex items-center justify-between">
                <Badge variant="primary">{hash.label}</Badge>
                {hash.value && <CopyButton text={hash.value} />}
              </div>
              <div className="font-mono text-[12px] break-all leading-relaxed text-primary/95 min-h-[20px]">
                {hash.value || <span className="text-text-faint italic">Awaiting input...</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </WorkspaceLayout>
  );
}

import React from 'react';
import { Loader2 } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { useTransform } from '../../hooks/useTransform';
import { api } from '../../lib/api';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { TextArea } from '../ui/TextArea';
import { ActionButton } from '../ui/ActionButton';
import { CopyButton } from '../ui/CopyButton';
import { ExportButton } from '../ui/ExportButton';
import { SendOutputButton } from '../ui/SendOutputButton';

export default function Base64Tool() {
  useTransform();

  const toolData = useToolStore((state) => state.tools['base64']);
  const updateToolInput = useToolStore((state) => state.updateToolInput);
  const setToolOption = useToolStore((state) => state.setToolOption);
  const toggleToolOption = useToolStore((state) => state.toggleToolOption);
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
  const mode = toolData?.options?.mode || 'encode';
  const urlSafe = !!toolData?.options?.urlSafe;

  const actionChips = [
    <ActionButton
      key="encode"
      active={mode === 'encode'}
      onClick={() => setToolOption('base64', 'mode', 'encode')}
    >
      Encode
    </ActionButton>,
    <ActionButton
      key="decode"
      active={mode === 'decode'}
      onClick={() => setToolOption('base64', 'mode', 'decode')}
    >
      Decode
    </ActionButton>,
    <ActionButton
      key="url-safe"
      active={urlSafe}
      onClick={() => toggleToolOption('base64', 'urlSafe')}
    >
      URL-Safe
    </ActionButton>,
  ];

  return (
    <WorkspaceLayout actionChips={actionChips} showSwap={true}>
      {/* Left Input Pane */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase">Input</span>
          <button 
            onClick={() => clearToolInput('base64')}
            className="text-[10px] font-bold text-text-faint hover:text-error-red uppercase tracking-wider transition-colors cursor-pointer"
          >
            Clear
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          {!backendOnline && (
            <div role="alert" className="bg-error-red/10 border-b border-error-red/20 text-error-red text-[11px] font-medium px-4 py-2 flex items-center justify-between gap-2 select-none shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-error-red" aria-hidden="true" />
                <span>Backend API offline. Base64 transforms are unavailable.</span>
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
            onChange={(e) => updateToolInput('base64', e.target.value)}
            placeholder={mode === 'encode' ? 'Type or paste plain text to encode...' : 'SGVsbG8gd29ybGQ='}
          />
        </div>
      </div>

      {/* Right Output Pane */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase">Output</span>
            {remoteStatus === 'loading' && (
              <span className="flex items-center gap-1 text-[10px] font-mono text-primary">
                <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                Processing...
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <SendOutputButton text={toolData?.output || ''} currentToolId="base64" />
            <ExportButton text={toolData?.output || ''} toolId="base64" />
            <CopyButton text={toolData?.output || ''} />
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <TextArea
            value={toolData?.output || ''}
            readOnly={true}
            isOutput={true}
            placeholder="Base64 result will render here"
          />
        </div>
      </div>
    </WorkspaceLayout>
  );
}

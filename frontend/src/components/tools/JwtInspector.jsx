import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck, Clock, AlertCircle } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { inspectJwt } from '../../lib/jwtInspector';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { TextArea } from '../ui/TextArea';
import { ActionButton } from '../ui/ActionButton';
import { CopyButton } from '../ui/CopyButton';
import { ExportButton } from '../ui/ExportButton';
import { SendOutputButton } from '../ui/SendOutputButton';

const STATUS_STYLES = {
  VALID: {
    label: 'Valid',
    badgeClass: 'bg-success-green/15 text-success-green border-success-green/40',
    Icon: ShieldCheck,
  },
  EXPIRED: {
    label: 'Expired',
    badgeClass: 'bg-error-red/15 text-error-red border-error-red/40',
    Icon: ShieldAlert,
  },
  NOT_YET_VALID: {
    label: 'Not Yet Valid',
    badgeClass: 'bg-yellow-500/15 text-yellow-500 border-yellow-500/40',
    Icon: Clock,
  },
  NO_EXPIRY: {
    label: 'No Expiry',
    badgeClass: 'bg-surface-container-high text-text-muted border-outline-variant/50',
    Icon: Clock,
  },
};

export default function JwtInspector() {
  const toolData = useToolStore((state) => state.tools['jwt-inspector']);
  const updateToolInput = useToolStore((state) => state.updateToolInput);
  const updateToolOutput = useToolStore((state) => state.updateToolOutput);
  const setToolOption = useToolStore((state) => state.setToolOption);
  const clearToolInput = useToolStore((state) => state.clearToolInput);

  const input = toolData?.input || '';
  const outputScope = toolData?.options?.outputScope || 'payload';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const { decoded, parseError } = useMemo(() => {
    if (!input.trim()) return { decoded: null, parseError: null };
    try {
      return { decoded: inspectJwt(input, nowMs), parseError: null };
    } catch (err) {
      return { decoded: null, parseError: err.message };
    }
  }, [input, nowMs]);

  const serializedOutput = useMemo(() => {
    if (!decoded) return '';
    if (outputScope === 'full') {
      return JSON.stringify({ header: decoded.header, payload: decoded.payload }, null, 2);
    }
    if (outputScope === 'header') {
      return JSON.stringify(decoded.header, null, 2);
    }
    return JSON.stringify(decoded.payload, null, 2);
  }, [decoded, outputScope]);

  useEffect(() => {
    updateToolOutput('jwt-inspector', parseError ? `Error: ${parseError}` : serializedOutput);
  }, [parseError, serializedOutput, updateToolOutput]);

  const headerJson = useMemo(() => (decoded ? JSON.stringify(decoded.header, null, 2) : ''), [decoded]);
  const payloadJson = useMemo(() => (decoded ? JSON.stringify(decoded.payload, null, 2) : ''), [decoded]);

  const actionChips = [
    <ActionButton
      key="payload"
      active={outputScope === 'payload'}
      onClick={() => setToolOption('jwt-inspector', 'outputScope', 'payload')}
    >
      Output: Payload
    </ActionButton>,
    <ActionButton
      key="header"
      active={outputScope === 'header'}
      onClick={() => setToolOption('jwt-inspector', 'outputScope', 'header')}
    >
      Output: Header
    </ActionButton>,
    <ActionButton
      key="full"
      active={outputScope === 'full'}
      onClick={() => setToolOption('jwt-inspector', 'outputScope', 'full')}
    >
      Output: Full JSON
    </ActionButton>,
  ];

  const statusMeta = decoded ? STATUS_STYLES[decoded.status] : null;
  const StatusIcon = statusMeta?.Icon;

  return (
    <WorkspaceLayout actionChips={actionChips} showSwap={false}>
      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            Encoded JWT (Local Only)
          </span>
          <button
            type="button"
            onClick={() => clearToolInput('jwt-inspector')}
            className="text-[10px] font-bold text-text-faint hover:text-error-red uppercase tracking-wider transition-colors cursor-pointer"
          >
            Clear
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <TextArea
            value={input}
            onChange={(e) => updateToolInput('jwt-inspector', e.target.value)}
            placeholder="Paste a JWT (header.payload.signature) or Bearer token..."
            error={parseError ? { message: parseError } : null}
          />
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            Decoded Claims
          </span>
          <div className="flex items-center gap-1.5">
            <SendOutputButton text={serializedOutput} currentToolId="jwt-inspector" />
            <ExportButton text={serializedOutput} toolId="jwt-inspector" />
            <CopyButton text={serializedOutput} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-surface-container-low/20 flex flex-col gap-4">
          {!decoded && !parseError && (
            <div className="text-xs font-mono text-text-faint text-center mt-10 select-none">
              Paste a JWT on the left to decode header, payload, and timestamps locally. Zero network requests are made.
            </div>
          )}

          {parseError && (
            <div role="alert" className="bg-error-red/10 border border-error-red/30 rounded p-3 text-xs font-mono text-error-red flex items-start gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{parseError}</span>
            </div>
          )}

          {decoded && statusMeta && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-container-low/60 border border-outline-variant/30 rounded p-3">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[11px] font-mono font-bold uppercase ${statusMeta.badgeClass}`}>
                    <StatusIcon size={12} aria-hidden="true" />
                    {statusMeta.label}
                  </span>
                  <span className="text-xs font-mono text-text-muted">{decoded.statusDetail}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-text-muted">
                  <span className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant/30 uppercase">
                    alg: <strong className="text-text-base">{decoded.algorithm}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant/30">
                    Signature not verified
                  </span>
                </div>
              </div>

              {decoded.timestamps.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono select-none">
                    Time Claims
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {decoded.timestamps.map((ts) => (
                      <div
                        key={ts.key}
                        className="bg-surface-container-low/50 border border-outline-variant/25 rounded p-2.5 flex flex-col gap-1 font-mono text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-text-base">{ts.label}</span>
                          <span className="text-[11px] text-primary">{ts.relative}</span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-text-muted">
                          <span>UTC: {ts.iso}</span>
                          <span>Local: {ts.local}</span>
                          <span>Raw: {ts.raw}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono select-none">
                    Header
                  </span>
                  <CopyButton text={headerJson} label="Copy" size={11} />
                </div>
                <pre className="p-3 rounded bg-surface-container-lowest border border-outline-variant/25 font-mono text-xs text-primary/95 overflow-x-auto select-text m-0 leading-relaxed">
                  {headerJson}
                </pre>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono select-none">
                    Payload
                  </span>
                  <CopyButton text={payloadJson} label="Copy" size={11} />
                </div>
                <pre className="p-3 rounded bg-surface-container-lowest border border-outline-variant/25 font-mono text-xs text-text-base overflow-x-auto select-text m-0 leading-relaxed">
                  {payloadJson}
                </pre>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono select-none">
                  Signature (Base64URL)
                </span>
                <div className="p-2.5 rounded bg-surface-container-lowest border border-outline-variant/25 font-mono text-[11px] text-text-muted break-all select-text">
                  {decoded.hasSignature ? decoded.signature : '(empty signature)'}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
}

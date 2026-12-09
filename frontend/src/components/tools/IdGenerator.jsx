import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Hash, AlertCircle } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { generateIdBatch, NANOID_ALPHABETS } from '../../lib/idGenerator';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { TextArea } from '../ui/TextArea';
import { CopyButton } from '../ui/CopyButton';
import { ExportButton } from '../ui/ExportButton';
import { SendOutputButton } from '../ui/SendOutputButton';

const ID_TYPES = [
  { id: 'uuid-v4', label: 'UUID v4', desc: '128-bit random (RFC 4122)' },
  { id: 'uuid-v7', label: 'UUID v7', desc: 'Time-ordered sortable (RFC 9562)' },
  { id: 'ulid', label: 'ULID', desc: '26-char Crockford Base32 sortable' },
  { id: 'nanoid', label: 'NanoID', desc: 'Compact URL-safe custom length' },
];

const QUANTITY_PRESETS = [1, 5, 10, 25, 50];

export default function IdGenerator() {
  const toolData = useToolStore((state) => state.tools['id-generator']);
  const updateToolOutput = useToolStore((state) => state.updateToolOutput);
  const setToolOption = useToolStore((state) => state.setToolOption);
  const toggleToolOption = useToolStore((state) => state.toggleToolOption);

  const options = toolData?.options || {};
  const type = options.type || 'uuid-v4';
  const quantity = options.quantity || 10;
  const outputFormat = options.outputFormat || 'lines';
  const nanoPreset = options.nanoPreset || 'urlSafe';
  const nanoLength = options.nanoLength || 21;
  const customAlphabet = options.customAlphabet || '';

  const [error, setError] = useState(null);

  const handleGenerate = useCallback(() => {
    try {
      const alphabet = nanoPreset === 'custom'
        ? customAlphabet
        : (NANOID_ALPHABETS[nanoPreset] || NANOID_ALPHABETS.urlSafe);

      const { formatted } = generateIdBatch({
        type,
        quantity,
        uppercase: !!options.uppercase,
        noHyphens: !!options.noHyphens,
        lowercase: !!options.lowercase,
        nanoLength,
        nanoAlphabet: alphabet,
        outputFormat,
      });
      setError(null);
      updateToolOutput('id-generator', formatted);
    } catch (err) {
      setError(err.message);
      updateToolOutput('id-generator', '');
    }
  }, [
    type,
    quantity,
    options.uppercase,
    options.noHyphens,
    options.lowercase,
    nanoLength,
    nanoPreset,
    customAlphabet,
    outputFormat,
    updateToolOutput,
  ]);

  useEffect(() => {
    handleGenerate();
  }, [handleGenerate]);

  const outputText = toolData?.output || '';

  return (
    <WorkspaceLayout showSwap={false}>
      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface border-r border-outline-variant/20">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            ID Generator Settings
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-5 text-sm">
          <div className="bg-surface-container-high/40 p-4 rounded-xl border border-outline-variant/30 flex flex-col gap-4">
            <h3 className="font-bold flex items-center gap-2 text-primary text-xs uppercase tracking-wider select-none">
              <Hash size={14} aria-hidden="true" /> Identifier Format
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {ID_TYPES.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setToolOption('id-generator', 'type', item.id)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex flex-col gap-0.5 ${
                    type === item.id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-outline-variant/30 bg-surface-container hover:border-primary/50 text-text-base'
                  }`}
                >
                  <span className="text-xs font-mono font-bold">{item.label}</span>
                  <span className="text-[10px] text-text-muted">{item.desc}</span>
                </button>
              ))}
            </div>

            {(type === 'uuid-v4' || type === 'uuid-v7') && (
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-text-base select-none">
                  <input
                    type="checkbox"
                    checked={!!options.uppercase}
                    onChange={() => toggleToolOption('id-generator', 'uppercase')}
                    className="rounded border-outline-variant text-primary w-4 h-4 bg-surface-container"
                  />
                  <span>Uppercase</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-text-base select-none">
                  <input
                    type="checkbox"
                    checked={!!options.noHyphens}
                    onChange={() => toggleToolOption('id-generator', 'noHyphens')}
                    className="rounded border-outline-variant text-primary w-4 h-4 bg-surface-container"
                  />
                  <span>Strip Hyphens</span>
                </label>
              </div>
            )}

            {type === 'ulid' && (
              <label className="flex items-center gap-2 cursor-pointer text-xs text-text-base select-none pt-1">
                <input
                  type="checkbox"
                  checked={!!options.lowercase}
                  onChange={() => toggleToolOption('id-generator', 'lowercase')}
                  className="rounded border-outline-variant text-primary w-4 h-4 bg-surface-container"
                />
                <span>Lowercase output</span>
              </label>
            )}

            {type === 'nanoid' && (
              <div className="flex flex-col gap-3 pt-1">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-mono text-xs select-none">
                    <span className="text-text-muted">Length:</span>
                    <span className="font-bold text-text-base">{nanoLength} chars</span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="128"
                    value={nanoLength}
                    onChange={(e) => setToolOption('id-generator', 'nanoLength', Number.parseInt(e.target.value, 10))}
                    className="w-full accent-primary h-1 bg-surface-container rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="nanoid-alphabet" className="text-xs font-mono text-text-muted">
                    Alphabet:
                  </label>
                  <select
                    id="nanoid-alphabet"
                    value={nanoPreset}
                    onChange={(e) => setToolOption('id-generator', 'nanoPreset', e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-outline-variant/40 rounded bg-surface-container text-text-base outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="urlSafe">URL-Safe (A-Za-z0-9_-)</option>
                    <option value="alphanumeric">Alphanumeric (A-Za-z0-9)</option>
                    <option value="hex">Hexadecimal (0-9a-f)</option>
                    <option value="lowercase">Lowercase (a-z0-9)</option>
                    <option value="custom">Custom Alphabet</option>
                  </select>
                </div>

                {nanoPreset === 'custom' && (
                  <input
                    type="text"
                    value={customAlphabet}
                    onChange={(e) => setToolOption('id-generator', 'customAlphabet', e.target.value)}
                    placeholder="Enter at least 2 unique characters..."
                    className="px-2.5 py-1.5 text-xs font-mono border border-outline-variant/40 rounded bg-surface-container-lowest text-text-base outline-none focus:border-primary"
                  />
                )}
              </div>
            )}

            <div className="flex justify-between items-center border-t border-outline-variant/20 pt-3 select-none gap-2 flex-wrap">
              <span className="text-xs text-text-muted font-mono">Batch Quantity:</span>
              <div className="flex items-center gap-1.5">
                {QUANTITY_PRESETS.map((q) => (
                  <button
                    type="button"
                    key={q}
                    onClick={() => setToolOption('id-generator', 'quantity', q)}
                    className={`px-2 py-1 text-[11px] font-mono font-bold rounded border transition-colors cursor-pointer ${
                      quantity === q
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container hover:bg-surface-container-high border-outline-variant/30 text-text-muted'
                    }`}
                  >
                    {q}
                  </button>
                ))}
                <input
                  type="number"
                  min="1"
                  max="1000"
                  aria-label="Custom batch quantity"
                  value={quantity}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10);
                    setToolOption('id-generator', 'quantity', Number.isNaN(val) ? 1 : Math.max(1, Math.min(1000, val)));
                  }}
                  className="w-16 px-2 py-1 text-xs text-center border border-outline-variant/30 rounded bg-surface-container font-mono text-text-base focus:border-primary outline-none"
                />
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-outline-variant/20 pt-3 select-none">
              <span className="text-xs text-text-muted font-mono">Output Format:</span>
              <div className="flex items-center gap-1">
                {[
                  { id: 'lines', label: 'Lines' },
                  { id: 'json', label: 'JSON' },
                  { id: 'csv', label: 'CSV' },
                ].map((fmt) => (
                  <button
                    type="button"
                    key={fmt.id}
                    onClick={() => setToolOption('id-generator', 'outputFormat', fmt.id)}
                    className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded border transition-colors cursor-pointer ${
                      outputFormat === fmt.id
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container hover:bg-surface-container-high border-outline-variant/30 text-text-muted'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div role="alert" className="bg-error-red/10 border border-error-red/30 rounded p-2.5 text-xs font-mono text-error-red flex items-center gap-2">
                <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerate}
              className="mt-1 w-full py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RefreshCw size={13} aria-hidden="true" />
              Regenerate Batch
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            Generated IDs ({quantity})
          </span>
          <div className="flex items-center gap-1.5">
            <SendOutputButton text={outputText} currentToolId="id-generator" />
            <ExportButton text={outputText} toolId="id-generator" mode={outputFormat} />
            <CopyButton text={outputText} />
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <TextArea
            value={outputText}
            readOnly={true}
            isOutput={true}
            placeholder="Generated identifiers will appear here"
          />
        </div>
      </div>
    </WorkspaceLayout>
  );
}

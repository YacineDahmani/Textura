import React from 'react';
import { ArrowRight, ArrowLeftRight } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import { useTransform } from '../../hooks/useTransform';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { TextArea } from '../ui/TextArea';
import { ActionButton } from '../ui/ActionButton';
import { CopyButton } from '../ui/CopyButton';
import { ExportButton } from '../ui/ExportButton';
import { SendOutputButton } from '../ui/SendOutputButton';

const FORMATS = [
  { id: 'json', label: 'JSON', exts: ['.json'], placeholder: '[\n  { "name": "api", "port": 8080, "tls": true }\n]' },
  { id: 'yaml', label: 'YAML', exts: ['.yaml', '.yml'], placeholder: 'name: api\nport: 8080\ntls: true' },
  { id: 'toml', label: 'TOML', exts: ['.toml'], placeholder: 'name = "api"\nport = 8080\ntls = true' },
  { id: 'csv', label: 'CSV', exts: ['.csv'], placeholder: 'name,port,tls\napi,8080,true' },
];

const FORMAT_MAP = Object.fromEntries(FORMATS.map((f) => [f.id, f]));

export default function FormatConverter() {
  useTransform();

  const toolData = useToolStore((state) => state.tools['format-converter']);
  const updateToolInput = useToolStore((state) => state.updateToolInput);
  const setToolOption = useToolStore((state) => state.setToolOption);
  const clearToolInput = useToolStore((state) => state.clearToolInput);
  const swapToolInputOutput = useToolStore((state) => state.swapToolInputOutput);

  const fromFormat = toolData?.options?.fromFormat || 'json';
  const toFormat = toolData?.options?.toFormat || 'yaml';
  const indent = toolData?.options?.indent || 2;

  const outputText = toolData?.output || '';
  const hasError = outputText.startsWith('Error: ');
  const validationError = hasError ? { message: outputText.replace('Error: ', '') } : null;
  const cleanOutput = hasError ? '' : outputText;

  const handleSwapDirection = () => {
    setToolOption('format-converter', 'fromFormat', toFormat);
    setToolOption('format-converter', 'toFormat', fromFormat);
    if (cleanOutput) {
      swapToolInputOutput('format-converter');
    }
  };

  const actionChips = [
    <span key="from-label" className="text-[10px] font-mono uppercase text-text-faint mr-0.5">From</span>,
    ...FORMATS.map((f) => (
      <ActionButton
        key={`from-${f.id}`}
        active={fromFormat === f.id}
        onClick={() => setToolOption('format-converter', 'fromFormat', f.id)}
      >
        {f.label}
      </ActionButton>
    )),
    <button
      key="swap-fmt"
      type="button"
      onClick={handleSwapDirection}
      title="Swap source and target formats"
      aria-label="Swap source and target formats"
      className="px-2 h-7 rounded border border-outline-variant/50 bg-surface-container hover:border-primary hover:text-primary text-text-muted transition-colors cursor-pointer flex items-center gap-1"
    >
      <ArrowLeftRight size={12} aria-hidden="true" />
    </button>,
    <span key="to-label" className="text-[10px] font-mono uppercase text-text-faint mr-0.5 flex items-center gap-1">
      <ArrowRight size={10} aria-hidden="true" />
      To
    </span>,
    ...FORMATS.map((f) => (
      <ActionButton
        key={`to-${f.id}`}
        active={toFormat === f.id}
        onClick={() => setToolOption('format-converter', 'toFormat', f.id)}
      >
        {f.label}
      </ActionButton>
    )),
    ...(toFormat === 'json' || toFormat === 'yaml'
      ? [
          <span key="sep" className="w-[1px] h-4 bg-outline-variant/40 mx-1 shrink-0" />,
          <ActionButton
            key="indent-2"
            active={indent === 2}
            onClick={() => setToolOption('format-converter', 'indent', 2)}
          >
            2 Spaces
          </ActionButton>,
          <ActionButton
            key="indent-4"
            active={indent === 4}
            onClick={() => setToolOption('format-converter', 'indent', 4)}
          >
            4 Spaces
          </ActionButton>,
        ]
      : []),
  ];

  const sourceMeta = FORMAT_MAP[fromFormat] || FORMATS[0];
  const targetMeta = FORMAT_MAP[toFormat] || FORMATS[1];

  return (
    <WorkspaceLayout actionChips={actionChips} showSwap={false}>
      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            {sourceMeta.label} Input
          </span>
          <button
            type="button"
            onClick={() => clearToolInput('format-converter')}
            className="text-[10px] font-bold text-text-faint hover:text-error-red uppercase tracking-wider transition-colors cursor-pointer"
          >
            Clear
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <TextArea
            value={toolData?.input || ''}
            onChange={(e) => updateToolInput('format-converter', e.target.value)}
            placeholder={sourceMeta.placeholder}
            error={validationError}
            allowedExtensions={[...sourceMeta.exts, '.txt']}
          />
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            {targetMeta.label} Output
          </span>
          <div className="flex items-center gap-1.5">
            <SendOutputButton text={cleanOutput} currentToolId="format-converter" />
            <ExportButton text={cleanOutput} toolId="format-converter" mode={toFormat} />
            <CopyButton text={cleanOutput} />
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <TextArea
            value={cleanOutput}
            readOnly={true}
            isOutput={true}
            placeholder={`Converted ${targetMeta.label} will render here`}
          />
        </div>
      </div>
    </WorkspaceLayout>
  );
}

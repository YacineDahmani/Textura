import React, { useEffect, useMemo, useState } from 'react';
import { Clock, AlertCircle, Calendar } from 'lucide-react';
import { useToolStore } from '../../store/useToolStore';
import {
  convertTimestamp,
  formatTimestampReport,
  parseCronExpression,
  formatCronReport,
} from '../../lib/timestampCron';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { ActionButton } from '../ui/ActionButton';
import { CopyButton } from '../ui/CopyButton';
import { ExportButton } from '../ui/ExportButton';
import { SendOutputButton } from '../ui/SendOutputButton';

const CRON_PRESETS = [
  { label: 'Every 5 min', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily 00:00', expr: '0 0 * * *' },
  { label: 'Weekdays 09:00', expr: '0 9 * * 1-5' },
  { label: 'Weekly Sun', expr: '0 0 * * 0' },
  { label: 'Monthly 1st', expr: '0 0 1 * *' },
];

export default function TimestampCronTool() {
  const toolData = useToolStore((state) => state.tools['timestamp-cron']);
  const updateToolInput = useToolStore((state) => state.updateToolInput);
  const updateToolOutput = useToolStore((state) => state.updateToolOutput);
  const setToolOption = useToolStore((state) => state.setToolOption);
  const clearToolInput = useToolStore((state) => state.clearToolInput);

  const mode = toolData?.options?.mode || 'timestamp';
  const unit = toolData?.options?.unit || 'auto';
  const input = toolData?.input || '';

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const { tsResult, cronResult, error } = useMemo(() => {
    if (!input.trim()) return { tsResult: null, cronResult: null, error: null };
    try {
      if (mode === 'cron') {
        return {
          tsResult: null,
          cronResult: parseCronExpression(input, { count: 10, fromDate: new Date(nowMs) }),
          error: null,
        };
      }
      return {
        tsResult: convertTimestamp(input, unit, nowMs),
        cronResult: null,
        error: null,
      };
    } catch (err) {
      return { tsResult: null, cronResult: null, error: err.message };
    }
  }, [input, mode, unit, nowMs]);

  const reportText = useMemo(() => {
    if (error) return '';
    if (mode === 'cron') return formatCronReport(cronResult);
    return formatTimestampReport(tsResult);
  }, [mode, tsResult, cronResult, error]);

  useEffect(() => {
    updateToolOutput('timestamp-cron', error ? `Error: ${error}` : reportText);
  }, [error, reportText, updateToolOutput]);

  const setNow = (asMs = false) => {
    const now = Date.now();
    updateToolInput('timestamp-cron', String(asMs ? now : Math.floor(now / 1000)));
  };

  const actionChips = [
    <ActionButton
      key="mode-ts"
      active={mode === 'timestamp'}
      onClick={() => setToolOption('timestamp-cron', 'mode', 'timestamp')}
    >
      Timestamp
    </ActionButton>,
    <ActionButton
      key="mode-cron"
      active={mode === 'cron'}
      onClick={() => setToolOption('timestamp-cron', 'mode', 'cron')}
    >
      Cron
    </ActionButton>,
    ...(mode === 'timestamp'
      ? [
          <span key="sep" className="w-[1px] h-4 bg-outline-variant/40 mx-1 shrink-0" />,
          <ActionButton
            key="unit-auto"
            active={unit === 'auto'}
            onClick={() => setToolOption('timestamp-cron', 'unit', 'auto')}
          >
            Auto
          </ActionButton>,
          <ActionButton
            key="unit-sec"
            active={unit === 'seconds'}
            onClick={() => setToolOption('timestamp-cron', 'unit', 'seconds')}
          >
            Seconds
          </ActionButton>,
          <ActionButton
            key="unit-ms"
            active={unit === 'milliseconds'}
            onClick={() => setToolOption('timestamp-cron', 'unit', 'milliseconds')}
          >
            Milliseconds
          </ActionButton>,
          <ActionButton
            key="unit-iso"
            active={unit === 'iso'}
            onClick={() => setToolOption('timestamp-cron', 'unit', 'iso')}
          >
            Date / ISO
          </ActionButton>,
        ]
      : []),
  ];

  const timestampRows = tsResult
    ? [
        { label: 'Unix (seconds)', value: String(tsResult.unixSeconds) },
        { label: 'Unix (milliseconds)', value: String(tsResult.unixMs) },
        { label: 'ISO 8601 (UTC)', value: tsResult.iso },
        { label: 'Local Time', value: tsResult.local },
        { label: 'RFC 2822 (UTC)', value: tsResult.utc },
        { label: 'Relative', value: tsResult.relative },
        { label: 'Day of Week', value: tsResult.dayOfWeek },
      ]
    : [];

  return (
    <WorkspaceLayout actionChips={actionChips} showSwap={false}>
      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            {mode === 'cron' ? 'Cron Expression (5-Field)' : 'Timestamp or Date Input'}
          </span>
          <button
            type="button"
            onClick={() => clearToolInput('timestamp-cron')}
            className="text-[10px] font-bold text-text-faint hover:text-error-red uppercase tracking-wider transition-colors cursor-pointer"
          >
            Clear
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="ts-cron-input" className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
              {mode === 'cron' ? 'Expression (min hour dom month dow)' : 'Unix Timestamp or ISO 8601 String'}
            </label>
            <input
              id="ts-cron-input"
              type="text"
              value={input}
              onChange={(e) => updateToolInput('timestamp-cron', e.target.value)}
              placeholder={mode === 'cron' ? '*/15 9-17 * * 1-5' : '1735689600 or 2026-01-01T00:00:00Z'}
              spellCheck="false"
              className="w-full px-3.5 py-2.5 rounded border border-outline-variant/50 bg-surface-container-lowest font-mono text-sm text-text-base outline-none focus:border-primary"
            />
          </div>

          {mode === 'timestamp' ? (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold tracking-widest text-text-faint uppercase font-mono select-none">
                Quick Fill
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setNow(false)}
                  className="px-3 py-1.5 rounded border border-outline-variant/40 bg-surface-container hover:border-primary hover:text-primary text-xs font-mono transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Clock size={12} aria-hidden="true" />
                  Now (seconds)
                </button>
                <button
                  type="button"
                  onClick={() => setNow(true)}
                  className="px-3 py-1.5 rounded border border-outline-variant/40 bg-surface-container hover:border-primary hover:text-primary text-xs font-mono transition-colors cursor-pointer"
                >
                  Now (ms)
                </button>
                <button
                  type="button"
                  onClick={() => updateToolInput('timestamp-cron', new Date().toISOString())}
                  className="px-3 py-1.5 rounded border border-outline-variant/40 bg-surface-container hover:border-primary hover:text-primary text-xs font-mono transition-colors cursor-pointer"
                >
                  Now (ISO 8601)
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold tracking-widest text-text-faint uppercase font-mono select-none">
                Common Schedules
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CRON_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.expr}
                    onClick={() => updateToolInput('timestamp-cron', preset.expr)}
                    className="p-2 rounded border border-outline-variant/35 bg-surface-container hover:border-primary text-left transition-colors cursor-pointer flex flex-col gap-0.5"
                  >
                    <span className="text-[11px] font-semibold text-text-base">{preset.label}</span>
                    <span className="text-[11px] font-mono text-primary">{preset.expr}</span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-mono text-text-faint mt-1">
                Supports ranges (1-5), steps (*/15), lists (1,15), names (MON-FRI, JAN-DEC), and aliases (@hourly, @daily, @weekly, @monthly, @yearly).
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden bg-surface">
        <div className="h-8 border-b border-outline-variant/30 flex items-center px-4 justify-between bg-surface-container-lowest/30 select-none">
          <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
            {mode === 'cron' ? 'Schedule Breakdown' : 'Converted Formats'}
          </span>
          <div className="flex items-center gap-1.5">
            <SendOutputButton text={reportText} currentToolId="timestamp-cron" />
            <ExportButton text={reportText} toolId="timestamp-cron" />
            <CopyButton text={reportText} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-surface-container-low/20 flex flex-col gap-4">
          {!input.trim() && (
            <div className="text-xs font-mono text-text-faint text-center mt-10 select-none">
              {mode === 'cron'
                ? 'Enter a 5-field cron expression or pick a schedule preset to inspect it.'
                : 'Enter a Unix timestamp or ISO date string to convert across formats.'}
            </div>
          )}

          {error && (
            <div role="alert" className="bg-error-red/10 border border-error-red/30 rounded p-3 text-xs font-mono text-error-red flex items-start gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'timestamp' && tsResult && (
            <div className="flex flex-col gap-2">
              {timestampRows.map((row) => (
                <div
                  key={row.label}
                  className="bg-surface-container-low/50 border border-outline-variant/25 rounded px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted font-mono">
                      {row.label}
                    </span>
                    <span className="font-mono text-xs text-text-base break-all select-text">
                      {row.value}
                    </span>
                  </div>
                  <CopyButton text={row.value} label="Copy" size={11} className="shrink-0" />
                </div>
              ))}
            </div>
          )}

          {mode === 'cron' && cronResult && (
            <>
              <div className="bg-surface-container-low/60 border border-outline-variant/30 rounded p-3.5 flex flex-col gap-1">
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
                  Human Summary
                </span>
                <span className="text-sm font-semibold text-primary">{cronResult.summary}</span>
                <span className="text-[11px] font-mono text-text-faint">Normalized: {cronResult.expression}</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono">
                  Field Breakdown
                </span>
                <div className="border border-outline-variant/25 rounded overflow-hidden divide-y divide-outline-variant/20">
                  {cronResult.fields.map((field) => (
                    <div key={field.name} className="px-3 py-2 bg-surface-container-lowest/60 flex items-center justify-between gap-3 text-xs font-mono">
                      <span className="text-text-muted shrink-0">{field.name}</span>
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-surface-container text-primary font-bold">{field.raw}</span>
                        <span className="text-text-base truncate">{field.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase font-mono flex items-center gap-1.5">
                  <Calendar size={12} aria-hidden="true" />
                  Next {cronResult.nextRuns.length} Scheduled Runs
                </span>
                {cronResult.nextRuns.length === 0 ? (
                  <div className="p-3 rounded border border-outline-variant/25 text-xs font-mono text-text-muted">
                    No matching dates found within the next 8 years.
                  </div>
                ) : (
                  <div className="border border-outline-variant/25 rounded overflow-hidden divide-y divide-outline-variant/20">
                    {cronResult.nextRuns.map((run, idx) => (
                      <div key={run.iso} className="px-3 py-2 bg-surface-container-lowest/50 flex items-center justify-between gap-3 text-xs font-mono">
                        <span className="text-text-base">
                          <span className="text-text-faint mr-2">{String(idx + 1).padStart(2, '0')}.</span>
                          {run.local}
                        </span>
                        <span className="text-[11px] text-primary shrink-0">{run.relative}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
}

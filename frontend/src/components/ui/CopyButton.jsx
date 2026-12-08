import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export function CopyButton({ text, label = 'Copy', size = 13, className = '' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text || text.trim() === '') return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error('Failed to copy to clipboard', err);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      aria-label={copied ? 'Copied' : label}
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors text-[11px] font-semibold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        copied
          ? 'text-success-green bg-success-green/10'
          : 'text-primary hover:text-primary/80 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check size={size} className="shrink-0 animate-scale-up" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy size={size} className="shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

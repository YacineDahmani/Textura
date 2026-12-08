import React, { useRef, useEffect, useMemo, useState } from 'react';
import { Upload, Loader2, AlertCircle, X } from 'lucide-react';
import { api } from '../../lib/api';

const CODE_EXTENSIONS = new Set(['html', 'css', 'js', 'json', 'ts', 'tsx', 'jsx']);
const TEXT_EXTENSIONS = new Set([
  'txt', 'html', 'css', 'js', 'json', 'xml', 'csv', 'md', 'yaml', 'yml', 'ts', 'tsx', 'jsx',
]);
const DOC_EXTENSIONS = new Set(['docx', 'pdf']);

function getFileExtension(filename) {
  return filename.slice(((filename.lastIndexOf('.') - 1) >>> 0) + 2).toLowerCase();
}

export function TextArea({
  value,
  onChange,
  placeholder,
  readOnly = false,
  isOutput = false,
  error = null,
  allowedExtensions = null,
  directionMode = 'auto',
}) {
  const textareaRef = useRef(null);
  const gutterRef = useRef(null);
  const fileInputRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [localError, setLocalError] = useState(null);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const lineCount = useMemo(() => {
    if (!value) return 1;
    let count = 1;
    for (let i = 0; i < value.length; i += 1) {
      if (value.charCodeAt(i) === 10) count += 1;
    }
    return count;
  }, [value]);

  const lineNumbersText = useMemo(() => {
    const numbers = [];
    for (let i = 1; i <= lineCount; i += 1) {
      numbers.push(i);
    }
    return numbers.join('\n');
  }, [lineCount]);

  useEffect(() => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, [value]);

  const readFileAsText = (file, message, fallbackError) => {
    setIsProcessing(true);
    setProcessingMessage(message);
    const reader = new FileReader();
    reader.onload = (e) => {
      onChange({ target: { value: typeof e.target?.result === 'string' ? e.target.result : '' } });
      setIsProcessing(false);
    };
    reader.onerror = () => {
      setLocalError({ message: fallbackError });
      setIsProcessing(false);
    };
    reader.readAsText(file);
  };

  const handleFile = async (file) => {
    if (!file) return;
    setLocalError(null);

    const ext = getFileExtension(file.name);
    const maxBytes = 5 * 1024 * 1024;
    const maxCodeBytes = 1 * 1024 * 1024;

    if (allowedExtensions && allowedExtensions.length > 0) {
      const dottedExt = `.${ext}`;
      if (!allowedExtensions.includes(dottedExt)) {
        setLocalError({
          message: `Invalid format. This input only accepts: ${allowedExtensions.join(', ')} files.`,
        });
        return;
      }
    }

    if (file.size > maxBytes) {
      setLocalError({
        message: `File size exceeds the 5MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB).`,
      });
      return;
    }

    if (CODE_EXTENSIONS.has(ext) && file.size > maxCodeBytes) {
      setLocalError({
        message: 'Code files are limited to 1MB to prevent browser lag.',
      });
      return;
    }

    if (TEXT_EXTENSIONS.has(ext)) {
      readFileAsText(file, `Reading ${file.name}...`, 'Failed to read plain text file.');
      return;
    }

    if (DOC_EXTENSIONS.has(ext)) {
      setIsProcessing(true);
      setProcessingMessage(`Extracting text from ${file.name}...`);
      try {
        const res = await api.parseFile(file);
        onChange({ target: { value: res.text } });
      } catch (err) {
        setLocalError({
          message: err.message || 'Failed to extract text. Make sure the backend parser is online.',
        });
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    readFileAsText(
      file,
      `Reading ${file.name} as text...`,
      'Unsupported file type. Upload a .txt, .pdf, .docx, or text-based file.'
    );
  };

  const handleDragEnter = (e) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX >= rect.right ||
      e.clientY < rect.top ||
      e.clientY >= rect.bottom
    ) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex-1 flex min-h-0 min-w-0 relative border border-transparent overflow-hidden ${
        isOutput ? 'bg-surface-container-low/20' : 'bg-surface-container-low/40'
      }`}
    >
      {!readOnly && (
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
          accept={allowedExtensions ? allowedExtensions.join(',') : '.txt,.html,.css,.js,.json,.pdf,.docx,.doc,text/*'}
        />
      )}

      {!readOnly && !isProcessing && (
        <button
          onClick={() => fileInputRef.current?.click()}
          type="button"
          title={allowedExtensions ? `Upload ${allowedExtensions.join('/')} file` : 'Upload text, docx, pdf or code files'}
          className="absolute top-2.5 right-4 px-2.5 py-1.5 rounded bg-primary/10 border border-primary/30 hover:border-primary text-primary hover:bg-primary/20 transition-colors cursor-pointer flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider group z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Upload size={12} className="group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
          <span>Upload File</span>
        </button>
      )}

      <pre
        ref={gutterRef}
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-10 select-none pointer-events-none bg-surface-container-lowest/30 border-r border-outline-variant/10 py-4 text-right pr-2 overflow-y-auto overflow-x-hidden scrollbar-hide text-text-faint font-mono text-[11px] leading-6 whitespace-pre m-0 tabular-nums"
      >
        {lineNumbersText}
      </pre>

      <textarea
        ref={textareaRef}
        value={value}
        onChange={onChange}
        onScroll={handleScroll}
        placeholder={placeholder}
        readOnly={readOnly}
        dir={directionMode}
        spellCheck="false"
        className={`flex-1 min-h-0 min-w-0 py-4 pl-12 font-mono text-[13px] leading-6 outline-none h-full overflow-y-auto whitespace-pre overflow-x-auto ${
          readOnly ? 'pr-4' : 'pr-32'
        } ${
          isOutput
            ? 'text-primary/95 placeholder:text-text-faint'
            : 'text-text-base placeholder:text-text-faint'
        }`}
      />

      {isDragging && !readOnly && (
        <div className="absolute inset-0 bg-bg-base/85 border-2 border-dashed border-primary/60 flex flex-col items-center justify-center p-6 z-20 pointer-events-none select-none">
          <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-3">
            <Upload size={20} aria-hidden="true" />
          </div>
          <span className="text-xs font-bold text-text-base mb-1">
            {allowedExtensions ? `Drop ${allowedExtensions.join('/')} file here` : 'Drop file here to upload'}
          </span>
          <span className="text-[11px] text-text-muted text-center max-w-[260px]">
            {allowedExtensions
              ? `Accepts ${allowedExtensions.join(', ')} files`
              : 'Supports TXT, DOCX, PDF, HTML, CSS, JS (Max 5MB)'}
          </span>
        </div>
      )}

      {isProcessing && (
        <div className="absolute inset-0 bg-bg-base/75 flex flex-col items-center justify-center p-6 z-20 select-none">
          <Loader2 className="w-7 h-7 text-primary animate-spin mb-3" aria-hidden="true" />
          <span className="text-xs font-mono text-text-base">{processingMessage}</span>
        </div>
      )}

      {localError && (
        <div
          role="alert"
          className="absolute top-11 right-4 left-14 bg-error-red/10 border border-error-red/30 px-3 py-2 text-[11px] font-mono text-error-red rounded flex items-start gap-2 justify-between z-30 shadow-lg"
        >
          <div className="flex gap-2 items-start mt-0.5">
            <AlertCircle size={13} className="shrink-0 mt-0.5 text-error-red" aria-hidden="true" />
            <span>{localError.message}</span>
          </div>
          <button
            onClick={() => setLocalError(null)}
            type="button"
            aria-label="Dismiss error"
            className="text-text-muted hover:text-error-red transition-colors p-0.5 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-red"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="absolute bottom-4 left-14 right-4 bg-error-red/10 border border-error-red/30 px-3 py-2 text-[12px] font-mono text-error-red rounded flex items-center justify-between gap-2"
        >
          <span className="truncate">{error.message}</span>
          {error.line && <span className="opacity-80 shrink-0 tabular-nums">Line {error.line}</span>}
        </div>
      )}
    </div>
  );
}

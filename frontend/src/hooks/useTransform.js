import { useEffect, useRef } from 'react';
import { useToolStore } from '../store/useToolStore';
import { api } from '../lib/api';
import { minifyHTML, minifyCSS, minifyJS } from '../lib/minifier';
import { convertToTraditional, convertToSimplified } from '../lib/chineseConverter';
import { analyzePasswordStrength } from '../lib/passwordStrength';
import { computeTextMetrics } from '../lib/textMetrics';
import { convertFormat } from '../lib/formatConverter';

function toTitleCase(str) {
  return str.toLowerCase().split(' ').map((s) => s.charAt(0).toUpperCase() + s.substring(1)).join(' ');
}

function toSentenceCase(str) {
  return str.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase());
}

function toCamelCase(str) {
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => (index === 0 ? word.toLowerCase() : word.toUpperCase()))
    .replace(/\s+/g, '');
}

function toSnakeCase(str) {
  const matches = str.match(/[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]|[0-9]+/g);
  return matches ? matches.map((x) => x.toLowerCase()).join('_') : '';
}

function toKebabCase(str) {
  const matches = str.match(/[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]|[0-9]+/g);
  return matches ? matches.map((x) => x.toLowerCase()).join('-') : '';
}

function toPascalCase(str) {
  const matches = str.match(/[a-z0-9]+/gi);
  return matches ? matches.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join('') : '';
}

// Immune to __proto__ prototype pollution via null-prototype map
function sortJSONKeys(obj) {
  if (Array.isArray(obj)) {
    return obj.map(sortJSONKeys);
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj)
      .sort()
      .reduce((result, key) => {
        result[key] = sortJSONKeys(obj[key]);
        return result;
      }, Object.create(null));
  }
  return obj;
}

export function sanitizeMarkdownUrl(rawUrl, { allowMailto = false } = {}) {
  if (typeof rawUrl !== 'string') return '#';
  const decoded = rawUrl
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();

  if (!decoded) return '#';

  if (
    decoded.startsWith('#') ||
    (decoded.startsWith('/') && !decoded.startsWith('//')) ||
    decoded.startsWith('./') ||
    decoded.startsWith('../')
  ) {
    return decoded.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  const schemeMatch = decoded.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (!schemeMatch) return '#';

  const scheme = schemeMatch[1].toLowerCase();
  const allowedSchemes = allowMailto ? ['http', 'https', 'mailto'] : ['http', 'https'];
  if (!allowedSchemes.includes(scheme)) return '#';

  return decoded
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function markdownToHtml(md) {
  if (!md) return '';

  let html = escapeHtml(md);

  // Extract fenced code blocks before inline formatting so code contents are never mangled
  const codeBlocks = [];
  html = html.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_, _lang, code) => {
    const token = `@@TEXTURA_CODEBLOCK_${codeBlocks.length}@@`;
    codeBlocks.push(
      `<pre class="bg-surface-container-highest font-mono p-3 rounded my-2 text-[12px] block overflow-x-auto max-w-full select-text"><code>${code.replace(/\n$/, '')}</code></pre>`
    );
    return token;
  });

  // Extract inline code before bold/italic rules
  const inlineCodes = [];
  html = html.replace(/`([^`\n]+)`/g, (_, code) => {
    const token = `@@TEXTURA_INLINECODE_${inlineCodes.length}@@`;
    inlineCodes.push(
      `<code class="bg-surface-container-highest px-1.5 py-0.5 rounded font-mono text-primary text-[11px]">${code}</code>`
    );
    return token;
  });

  html = html.replace(/^######\s+(.*)$/gm, '<h6>$1</h6>');
  html = html.replace(/^#####\s+(.*)$/gm, '<h5>$1</h5>');
  html = html.replace(/^####\s+(.*)$/gm, '<h4>$1</h4>');
  html = html.replace(/^###\s+(.*)$/gm, '<h3>$1</h3>');
  html = html.replace(/^##\s+(.*)$/gm, '<h2>$1</h2>');
  html = html.replace(/^#\s+(.*)$/gm, '<h1>$1</h1>');
  html = html.replace(/^---\s*$/gm, '<hr />');
  html = html.replace(/^&gt;\s+(.*)$/gm, '<blockquote>$1</blockquote>');

  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/(^|[^a-zA-Z0-9])_([^_]+)_(?=[^a-zA-Z0-9]|$)/g, '$1<em>$2</em>');

  // Tag ordered vs unordered list items distinctly before grouping
  html = html.replace(/^\s*[-*+]\s+(.*)$/gm, '<li data-l="ul">$1</li>');
  html = html.replace(/^\s*\d+\.\s+(.*)$/gm, '<li data-l="ol">$1</li>');
  html = html.replace(/(?:<li data-l="ol">.*<\/li>\n?)+/g, (match) => {
    const items = match.replace(/ data-l="ol"/g, '').trim();
    return `<ol class="list-decimal pl-6 my-2 flex flex-col gap-1">${items}</ol>\n`;
  });
  html = html.replace(/(?:<li data-l="ul">.*<\/li>\n?)+/g, (match) => {
    const items = match.replace(/ data-l="ul"/g, '').trim();
    return `<ul class="list-disc pl-6 my-2 flex flex-col gap-1">${items}</ul>\n`;
  });

  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
    const safeSrc = sanitizeMarkdownUrl(url, { allowMailto: false });
    if (safeSrc === '#') {
      return '<span class="text-text-faint italic">[blocked image]</span>';
    }
    return `<img src="${safeSrc}" alt="${alt}" class="max-w-full h-auto rounded border border-outline-variant/30 my-2" />`;
  });
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const safeHref = sanitizeMarkdownUrl(url, { allowMailto: true });
    return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-medium">${label}</a>`;
  });

  const lines = html.split('\n');
  let inTable = false;
  let tableRows = [];
  const finalLines = [];

  for (const line of lines) {
    const isRow = line.trim().startsWith('|') && line.trim().endsWith('|');
    if (isRow) {
      if (!inTable) {
        inTable = true;
        tableRows = [];
      }
      tableRows.push(line);
    } else {
      if (inTable) {
        inTable = false;
        finalLines.push(compileTable(tableRows));
      }
      finalLines.push(line);
    }
  }
  if (inTable) {
    finalLines.push(compileTable(tableRows));
  }
  html = finalLines.join('\n');

  function compileTable(rows) {
    let htmlTable = '<div class="overflow-x-auto my-3"><table class="w-full text-left border-collapse border border-outline-variant/30 text-[12px] font-sans">';
    let hasHeader = false;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const cells = row.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);

      if (row.includes('---') && i === 1) continue;

      if (i === 0 && rows.length > 1 && rows[1].includes('---')) {
        htmlTable += '<thead><tr class="bg-surface-container-high border-b border-outline-variant/40">';
        cells.forEach((cell) => {
          htmlTable += `<th class="p-2.5 font-bold border border-outline-variant/20">${cell}</th>`;
        });
        htmlTable += '</tr></thead><tbody>';
        hasHeader = true;
      } else {
        htmlTable += '<tr class="border-b border-outline-variant/10 hover:bg-surface-container-low/40">';
        cells.forEach((cell) => {
          htmlTable += `<td class="p-2.5 border border-outline-variant/10">${cell}</td>`;
        });
        htmlTable += '</tr>';
      }
    }

    if (hasHeader) htmlTable += '</tbody>';
    htmlTable += '</table></div>';
    return htmlTable;
  }

  const paragraphLines = html.split('\n');
  for (let i = 0; i < paragraphLines.length; i++) {
    const line = paragraphLines[i].trim();
    if (
      line &&
      !line.startsWith('<h') &&
      !line.startsWith('<ul') &&
      !line.startsWith('<ol') &&
      !line.startsWith('<li') &&
      !line.startsWith('<blo') &&
      !line.startsWith('<pre') &&
      !line.startsWith('<hr') &&
      !line.startsWith('<div') &&
      !line.startsWith('<table') &&
      !line.startsWith('</') &&
      !line.startsWith('@@TEXTURA_CODEBLOCK_')
    ) {
      paragraphLines[i] = `<p class="my-2 leading-relaxed text-text-base/90">${paragraphLines[i]}</p>`;
    }
  }
  html = paragraphLines.join('\n');

  html = html.replace(/@@TEXTURA_INLINECODE_(\d+)@@/g, (_, idx) => inlineCodes[Number(idx)]);
  html = html.replace(/@@TEXTURA_CODEBLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)]);

  return html;
}

function formatXML(xmlString, indentString = '  ') {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error(parserError.textContent);
  }

  const escapeXmlText = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escapeXmlAttr = (str) => escapeXmlText(str).replace(/"/g, '&quot;');

  function serializeNode(node, level = 0) {
    const indent = indentString.repeat(level);
    if (node.nodeType === Node.ELEMENT_NODE) {
      let childContent = '';
      let hasElementChildren = false;
      for (let i = 0; i < node.childNodes.length; i++) {
        const child = node.childNodes[i];
        if (child.nodeType === Node.ELEMENT_NODE) hasElementChildren = true;
        childContent += serializeNode(child, level + 1);
      }
      let attrs = '';
      for (let i = 0; i < node.attributes.length; i++) {
        const attr = node.attributes[i];
        attrs += ` ${attr.name}="${escapeXmlAttr(attr.value)}"`;
      }
      if (node.childNodes.length === 0) {
        return `${indent}<${node.nodeName}${attrs}/>\n`;
      }
      if (hasElementChildren) {
        return `${indent}<${node.nodeName}${attrs}>\n${childContent}${indent}</${node.nodeName}>\n`;
      }
      return `${indent}<${node.nodeName}${attrs}>${escapeXmlText(node.textContent)}</${node.nodeName}>\n`;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue.trim();
      return text ? escapeXmlText(text) : '';
    }
    if (node.nodeType === Node.COMMENT_NODE) {
      return `${indent}<!--${node.nodeValue}-->\n`;
    }
    return '';
  }
  return serializeNode(xmlDoc.documentElement).trim();
}

function minifyXML(xmlString) {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error(parserError.textContent);
  }
  const raw = new XMLSerializer().serializeToString(xmlDoc);
  return raw.replace(/>\s+</g, '><').trim();
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

// Finds key-value separator outside quotes while ignoring URLs like https://
function splitYamlKeyValue(str) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === ':' && !inSingle && !inDouble) {
      const next = str[i + 1];
      if (next === undefined || next === ' ' || next === '\t') {
        return [str.slice(0, i).trim(), str.slice(i + 1).trim()];
      }
    }
  }
  return null;
}

export function formatYaml(yamlStr, indentSpaces = 2) {
  const lines = yamlStr.replace(/\r\n/g, '\n').split('\n');

  // Infer source indent unit via GCD of leading space widths so 4-space YAML isn't doubled
  let sourceUnit = 0;
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const spaces = line.match(/^(\s*)/)[1].replace(/\t/g, '  ').length;
    if (spaces > 0) {
      sourceUnit = sourceUnit === 0 ? spaces : gcd(sourceUnit, spaces);
    }
  }
  if (sourceUnit === 0) sourceUnit = 2;

  const formattedLines = [];
  let blockScalarIndent = null;

  for (const rawLine of lines) {
    const normalized = rawLine.replace(/\t/g, ' '.repeat(sourceUnit));
    const trimmed = normalized.trim();
    const leadingSpaces = normalized.match(/^(\s*)/)[1].length;

    if (!trimmed) {
      formattedLines.push('');
      continue;
    }

    // Preserve literal/folded block scalar lines verbatim
    if (blockScalarIndent !== null) {
      if (leadingSpaces > blockScalarIndent) {
        const extra = leadingSpaces - blockScalarIndent;
        const baseLevel = Math.round(blockScalarIndent / sourceUnit);
        formattedLines.push(' '.repeat(baseLevel * indentSpaces + Math.max(indentSpaces, extra)) + trimmed);
        continue;
      }
      blockScalarIndent = null;
    }

    const level = Math.round(leadingSpaces / sourceUnit);
    const indent = ' '.repeat(level * indentSpaces);

    if (trimmed.startsWith('#')) {
      formattedLines.push(`${indent}${trimmed}`);
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed === '-') {
      const itemContent = trimmed.slice(1).trim();
      const kv = splitYamlKeyValue(itemContent);
      if (kv) {
        const [key, val] = kv;
        formattedLines.push(val ? `${indent}- ${key}: ${val}` : `${indent}- ${key}:`);
        if (val === '|' || val === '>' || val === '|-' || val === '>-') {
          blockScalarIndent = leadingSpaces;
        }
      } else {
        formattedLines.push(itemContent ? `${indent}- ${itemContent}` : `${indent}-`);
      }
      continue;
    }

    const kv = splitYamlKeyValue(trimmed);
    if (kv) {
      const [key, val] = kv;
      formattedLines.push(val ? `${indent}${key}: ${val}` : `${indent}${key}:`);
      if (val === '|' || val === '>' || val === '|-' || val === '>-') {
        blockScalarIndent = leadingSpaces;
      }
    } else {
      formattedLines.push(`${indent}${trimmed}`);
    }
  }

  return formattedLines.join('\n').trim();
}

const LOCAL_TOOLS = new Set([
  'case-converter',
  'text-cleaner',
  'text-stats',
  'json-formatter',
  'url-encoder',
  'minifier',
  'markdown-tool',
  'xml-yaml-formatter',
  'password-generator',
  'format-converter',
]);

export function useTransform() {
  const activeTool = useToolStore((state) => state.activeTool);
  const toolData = useToolStore((state) => state.tools[activeTool]);
  const updateToolOutput = useToolStore((state) => state.updateToolOutput);
  const setRemoteStatus = useToolStore((state) => state.setRemoteStatus);
  const transformNonce = useToolStore((state) => state.transformNonce);

  const toolDataRef = useRef(toolData);
  toolDataRef.current = toolData;

  useEffect(() => {
    const data = toolDataRef.current;
    if (!data) return;
    const { input, options, flags, pattern, replacePattern } = data;

    if (!input || input.trim() === '') {
      setRemoteStatus('idle');
      updateToolOutput(activeTool, '');
      return;
    }

    let isSubscribed = true;
    let debounceTimer;

    const performLocalTransform = () => {
      let result = '';
      try {
        switch (activeTool) {
          case 'case-converter': {
            const activeCase = options.activeCase || 'uppercase';
            switch (activeCase) {
              case 'uppercase': result = input.toUpperCase(); break;
              case 'lowercase': result = input.toLowerCase(); break;
              case 'title': result = toTitleCase(input); break;
              case 'sentence': result = toSentenceCase(input); break;
              case 'camel': result = toCamelCase(input); break;
              case 'snake': result = toSnakeCase(input); break;
              case 'kebab': result = toKebabCase(input); break;
              case 'pascal': result = toPascalCase(input); break;
              default: result = input;
            }
            break;
          }

          case 'text-cleaner': {
            let temp = input;
            if (options.trim) temp = temp.trim();
            if (options.collapseSpaces) temp = temp.replace(/[ \t]+/g, ' ');
            if (options.removeBlankLines) temp = temp.split('\n').filter((line) => line.trim() !== '').join('\n');
            if (options.deduplicateLines) temp = Array.from(new Set(temp.split('\n'))).join('\n');
            if (options.stripHtml) temp = temp.replace(/<[^>]*>/g, '');
            if (options.normalizeUnicode) temp = temp.normalize('NFC');
            if (options.removeArabicDiacritics) temp = temp.replace(/[\u064B-\u0652\u0670]/g, '');
            if (options.removeArabicTatweel) temp = temp.replace(/\u0640/g, '');
            if (options.removeAccents) temp = temp.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            if (options.simplifiedToTraditional) temp = convertToTraditional(temp);
            if (options.traditionalToSimplified) temp = convertToSimplified(temp);
            result = temp;
            break;
          }

          case 'text-stats': {
            const m = computeTextMetrics(input);
            result = `--- Text Diagnostics ---
Detected Primary Script  : ${m.dominantScript}
Characters (with spaces) : ${m.charCount}
Characters (no spaces)   : ${m.noSpaceCharCount}
Words (script-aware)     : ${m.wordCount}
Lines                    : ${m.lineCount}
Paragraphs               : ${m.paragraphs}
Sentences                : ${m.sentences}
UTF-8 Size               : ${m.byteStr}
Estimated Reading Time   : ~${m.readTime} min (at 200 WPM)
Average Word Length      : ${m.wordCount > 0 ? (m.noSpaceCharCount / m.wordCount).toFixed(2) : 0} chars`;
            break;
          }

          case 'json-formatter': {
            let parsed = JSON.parse(input);
            if (options.sortKeys) parsed = sortJSONKeys(parsed);
            const mode = options.formatType || 'pretty-2';
            if (mode === 'minify') {
              result = JSON.stringify(parsed);
            } else {
              result = JSON.stringify(parsed, null, mode === 'pretty-4' ? 4 : 2);
            }
            break;
          }

          case 'url-encoder': {
            const encodeMode = options.mode || 'encode';
            const fullUrl = options.fullUrl;
            result = encodeMode === 'encode'
              ? (fullUrl ? encodeURI(input) : encodeURIComponent(input))
              : (fullUrl ? decodeURI(input) : decodeURIComponent(input));
            break;
          }

          case 'minifier': {
            const mode = options.mode || 'html';
            if (mode === 'html') {
              result = minifyHTML(input, {
                stripComments: options.stripComments,
                collapseWhitespace: options.collapseWhitespace,
                minifyEmbedded: options.minifyEmbedded,
              });
            } else if (mode === 'css') {
              result = minifyCSS(input, {
                stripComments: options.stripComments,
                removeLastSemicolon: options.removeLastSemicolon,
              });
            } else if (mode === 'js') {
              result = minifyJS(input, {
                stripComments: options.stripComments,
                collapseSpaces: options.collapseSpaces,
              });
            }
            break;
          }

          case 'markdown-tool': {
            result = markdownToHtml(input);
            break;
          }

          case 'xml-yaml-formatter': {
            const mode = options.mode || 'xml';
            if (mode === 'xml') {
              result = options.formatType === 'minify'
                ? minifyXML(input)
                : formatXML(input, options.formatType === 'pretty-4' ? '    ' : '  ');
            } else if (mode === 'yaml') {
              result = formatYaml(input, options.formatType === 'pretty-4' ? 4 : 2);
            }
            break;
          }

          case 'password-generator': {
            const lines = input.split('\n').map((p) => p.trim()).filter((p) => p.length > 0);
            if (lines.length > 1) {
              const analyses = lines.map((pwd) => ({ pwd, ...analyzePasswordStrength(pwd) }));
              const total = analyses.length;
              const extremelySecure = analyses.filter((a) => a.label === 'Extremely Secure').length;
              const strong = analyses.filter((a) => a.label === 'Strong').length;
              const weakMedium = analyses.filter((a) => a.label === 'Weak / Medium').length;
              const veryWeak = analyses.filter((a) => a.label === 'Very Weak').length;
              const averageEntropy = analyses.reduce((sum, a) => sum + a.entropy, 0) / total;

              let bulkReport = `--- Bulk Password Strength Diagnostics ---
Total Passwords Scanned: ${total}
Average Entropy        : ${averageEntropy.toFixed(1)} bits

Strength Breakdown:
- Extremely Secure : ${extremelySecure} (${((extremelySecure / total) * 100).toFixed(1)}%)
- Strong           : ${strong} (${((strong / total) * 100).toFixed(1)}%)
- Weak / Medium    : ${weakMedium} (${((weakMedium / total) * 100).toFixed(1)}%)
- Very Weak        : ${veryWeak} (${((veryWeak / total) * 100).toFixed(1)}%)

Individual Passwords Scan Details:
`;
              analyses.forEach((a, idx) => {
                bulkReport += `\n${idx + 1}. [${a.label}] "${a.pwd}" (${a.entropy.toFixed(1)} bits) - Pool: ${a.poolSize} chars: l=${a.hasLower ? 'y' : 'n'} u=${a.hasUpper ? 'y' : 'n'} n=${a.hasNumber ? 'y' : 'n'} s=${a.hasSymbol ? 'y' : 'n'} repeat=${a.hasRepetitive ? 'y' : 'n'}`;
              });
              result = bulkReport;
            } else {
              const analysis = analyzePasswordStrength(input);
              result = `--- Password Strength Diagnostics ---
Score: ${analysis.score}/4 (${analysis.label})
Entropy: ${analysis.entropy.toFixed(1)} bits
Character Pool Size: ${analysis.poolSize}

Requirements Checklist:
[${analysis.hasLower ? 'x' : ' '}] Contains lowercase letters
[${analysis.hasUpper ? 'x' : ' '}] Contains uppercase letters
[${analysis.hasNumber ? 'x' : ' '}] Contains numbers
[${analysis.hasSymbol ? 'x' : ' '}] Contains special symbols
[${analysis.isLongEnough ? 'x' : ' '}] Length is >= 12 characters (${input.length} chars)
[${!analysis.hasRepetitive ? 'x' : ' '}] No continuous repeating patterns (e.g. 'aaa', '123')`;
            }
            break;
          }

          case 'format-converter': {
            result = convertFormat(
              input,
              options.fromFormat || 'json',
              options.toFormat || 'yaml',
              {
                indent: options.indent || 2,
                csvDelimiter: options.csvDelimiter || ',',
              }
            );
            break;
          }

          default:
            return;
        }
        if (isSubscribed) updateToolOutput(activeTool, result);
      } catch (err) {
        if (isSubscribed) updateToolOutput(activeTool, `Error: ${err.message}`);
      }
    };

    const performRemoteTransform = () => {
      if (activeTool === 'regex-tester' && (!pattern || pattern.trim() === '')) {
        setRemoteStatus('idle');
        updateToolOutput(activeTool, 'Waiting for regex pattern input...');
        return;
      }

      setRemoteStatus('loading');
      debounceTimer = setTimeout(async () => {
        try {
          let apiResult = '';
          switch (activeTool) {
            case 'base64': {
              const res = await api.base64(input, options.mode || 'encode', options.urlSafe);
              apiResult = res.output;
              break;
            }
            case 'hash-generator': {
              const res = await api.generateHashes(input);
              apiResult = JSON.stringify(res.output, null, 2);
              break;
            }
            case 'regex-tester': {
              const res = await api.testRegex(
                input,
                pattern,
                replacePattern,
                flags || {},
                options.mode || 'test'
              );
              apiResult = res.output;
              break;
            }
            default:
              return;
          }
          if (isSubscribed) {
            setRemoteStatus('idle');
            updateToolOutput(activeTool, apiResult);
          }
        } catch (err) {
          if (isSubscribed) {
            setRemoteStatus('error');
            updateToolOutput(activeTool, `Remote Error: ${err.message}`);
          }
        }
      }, 300);
    };

    if (LOCAL_TOOLS.has(activeTool)) {
      setRemoteStatus('idle');
      if (input.length > 2000) {
        debounceTimer = setTimeout(performLocalTransform, 150);
      } else {
        performLocalTransform();
      }
    } else {
      performRemoteTransform();
    }

    return () => {
      isSubscribed = false;
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [
    activeTool,
    toolData?.input,
    toolData?.options,
    toolData?.flags,
    toolData?.pattern,
    toolData?.replacePattern,
    transformNonce,
    updateToolOutput,
    setRemoteStatus,
  ]);
}

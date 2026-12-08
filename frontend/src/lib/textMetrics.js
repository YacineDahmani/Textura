const CJK_REGEX = /[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]/g;
const UTF8_ENCODER = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

export function getUtf8ByteLength(str) {
  if (!str) return 0;
  if (UTF8_ENCODER) return UTF8_ENCODER.encode(str).length;
  return new Blob([str]).size;
}

export function formatByteSize(byteCount) {
  if (byteCount < 1024) return `${byteCount} B`;
  if (byteCount < 1024 * 1024) return `${(byteCount / 1024).toFixed(1)} KB`;
  return `${(byteCount / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeTextMetrics(input) {
  if (!input) {
    return {
      charCount: 0,
      noSpaceCharCount: 0,
      wordCount: 0,
      lineCount: 0,
      paragraphs: 0,
      sentences: 0,
      byteCount: 0,
      byteStr: '0 B',
      readTime: 0,
      dominantScript: 'Mixed / Other',
    };
  }

  const charCount = input.length;
  const noSpaceCharCount = input.replace(/\s/g, '').length;

  const cjkCharCount = (input.match(CJK_REGEX) || []).length;
  const nonCjkText = input.replace(CJK_REGEX, ' ').trim();
  const nonCjkWords = nonCjkText === '' ? 0 : nonCjkText.split(/\s+/).length;
  const wordCount = nonCjkWords + cjkCharCount;

  const lineCount = input.split('\n').length;
  const paragraphs = input.split(/\n\s*\n/).filter((p) => p.trim() !== '').length;

  const sentenceMatches = input.match(/[^.!?。！？؟\s][^.!?。！？؟]*[.!?。！？؟]+/g) || [];
  let sentences = sentenceMatches.length;
  if (sentences === 0 && input.trim() !== '') {
    sentences = 1;
  }

  const byteCount = getUtf8ByteLength(input);
  const byteStr = formatByteSize(byteCount);
  const readTime = wordCount === 0 ? 0 : Math.ceil(wordCount / 200);

  const counts = {
    Latin: (input.match(/[a-zA-Z]/g) || []).length,
    Arabic: (input.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) || []).length,
    Chinese: (input.match(/[\u4E00-\u9FFF]/g) || []).length,
    Japanese: (input.match(/[\u3040-\u309F\u30A0-\u30FF]/g) || []).length,
    Korean: (input.match(/[\uAC00-\uD7AF]/g) || []).length,
    Cyrillic: (input.match(/[\u0400-\u04FF]/g) || []).length,
  };

  let dominantKey = 'Mixed';
  let maxCount = 0;
  for (const [script, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxCount = count;
      dominantKey = script;
    }
  }

  const scriptLabels = {
    Chinese: 'Chinese (Han / Mandarin)',
    Japanese: 'Japanese (Kana / Kanji)',
    Korean: 'Korean (Hangul)',
    Arabic: 'Arabic / Persian (RTL)',
    Cyrillic: 'Cyrillic (Russian / Slavic)',
    Latin: 'Latin (Western)',
    Mixed: 'Mixed / Other',
  };

  return {
    charCount,
    noSpaceCharCount,
    wordCount,
    lineCount,
    paragraphs,
    sentences,
    byteCount,
    byteStr,
    readTime,
    dominantScript: maxCount > 0 ? scriptLabels[dominantKey] : 'Mixed / Other',
  };
}

import { load as parseYaml, dump as dumpYaml } from 'js-yaml';
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';

function coerceCsvCell(value, wasQuoted) {
  if (wasQuoted) return value;
  const trimmed = value.trim();
  if (trimmed === '') return '';
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  return value;
}

export function parseCsv(text, delimiter = ',') {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  let cellWasQuoted = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
        } else {
          inQuotes = false;
          i += 1;
        }
      } else {
        cell += ch;
        i += 1;
      }
      continue;
    }

    if (ch === '"' && cell.length === 0) {
      inQuotes = true;
      cellWasQuoted = true;
      i += 1;
    } else if (ch === delimiter) {
      row.push({ value: cell, quoted: cellWasQuoted });
      cell = '';
      cellWasQuoted = false;
      i += 1;
    } else if (ch === '\r' || ch === '\n') {
      row.push({ value: cell, quoted: cellWasQuoted });
      rows.push(row);
      row = [];
      cell = '';
      cellWasQuoted = false;
      if (ch === '\r' && text[i + 1] === '\n') i += 2;
      else i += 1;
    } else {
      cell += ch;
      i += 1;
    }
  }

  if (inQuotes) {
    throw new Error('Unterminated quoted field in CSV input.');
  }

  if (cell.length > 0 || row.length > 0 || cellWasQuoted) {
    row.push({ value: cell, quoted: cellWasQuoted });
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0].value === '' && !r[0].quoted));
  if (nonEmptyRows.length === 0) return [];

  const headers = nonEmptyRows[0].map((c, idx) => c.value.trim() || `column_${idx + 1}`);
  return nonEmptyRows.slice(1).map((r) => {
    const record = {};
    for (let col = 0; col < headers.length; col += 1) {
      const entry = r[col];
      record[headers[col]] = entry ? coerceCsvCell(entry.value, entry.quoted) : '';
    }
    return record;
  });
}

function escapeCsvCell(raw, delimiter) {
  if (raw === null || raw === undefined) return '';
  const str = typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
  if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function stringifyCsv(data, delimiter = ',') {
  if (data === null || data === undefined) return '';

  let records;
  if (Array.isArray(data)) {
    if (data.length === 0) return '';
    if (data.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item))) {
      records = data;
    } else {
      records = data.map((value) => ({ value }));
    }
  } else if (typeof data === 'object') {
    records = [data];
  } else {
    throw new Error('CSV output requires an array of objects or a flat object.');
  }

  const headers = [];
  const seen = new Set();
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    }
  }

  const lines = [headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter)];
  for (const record of records) {
    lines.push(headers.map((h) => escapeCsvCell(record[h], delimiter)).join(delimiter));
  }
  return lines.join('\n');
}

export function convertFormat(input, fromFormat, toFormat, { indent = 2, csvDelimiter = ',' } = {}) {
  if (typeof input !== 'string' || input.trim() === '') return '';

  let data;
  switch (fromFormat) {
    case 'json':
      data = JSON.parse(input);
      break;
    case 'yaml':
      data = parseYaml(input);
      break;
    case 'toml':
      data = parseToml(input);
      break;
    case 'csv':
      data = parseCsv(input, csvDelimiter);
      break;
    default:
      throw new Error(`Unsupported source format: ${fromFormat}`);
  }

  if (data === undefined) {
    return '';
  }

  switch (toFormat) {
    case 'json':
      return JSON.stringify(data, null, indent);
    case 'yaml':
      return dumpYaml(data, { indent, lineWidth: 120, noRefs: true }).trimEnd();
    case 'toml':
      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('TOML requires a top-level object/table (cannot serialize a root array or primitive).');
      }
      return stringifyToml(data).trimEnd();
    case 'csv':
      return stringifyCsv(data, csvDelimiter);
    default:
      throw new Error(`Unsupported target format: ${toFormat}`);
  }
}

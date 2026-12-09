import { formatRelativeDuration } from './jwtInspector.js';

const MAX_DATE_MS = 8.64e15;

function formatUtcOffset(date) {
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `UTC${sign}${hh}:${mm}`;
}

export function convertTimestamp(rawInput, unit = 'auto', nowMs = Date.now()) {
  if (typeof rawInput !== 'string' || rawInput.trim() === '') {
    return null;
  }

  const trimmed = rawInput.trim();
  let ms;
  let detectedUnit = unit;

  const isNumeric = /^-?\d+(\.\d+)?$/.test(trimmed);
  if (isNumeric && unit !== 'iso') {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      throw new Error('Timestamp number is out of finite range.');
    }
    if (unit === 'seconds') {
      ms = Math.round(num * 1000);
      detectedUnit = 'seconds';
    } else if (unit === 'milliseconds') {
      ms = Math.round(num);
      detectedUnit = 'milliseconds';
    } else if (Math.abs(num) >= 1e11) {
      ms = Math.round(num);
      detectedUnit = 'milliseconds';
    } else {
      ms = Math.round(num * 1000);
      detectedUnit = 'seconds';
    }
  } else {
    ms = Date.parse(trimmed);
    if (Number.isNaN(ms)) {
      throw new Error('Unrecognized timestamp or date string. Use Unix seconds/ms or ISO 8601.');
    }
    detectedUnit = 'iso';
  }

  if (Math.abs(ms) > MAX_DATE_MS) {
    throw new Error('Timestamp exceeds valid JavaScript Date bounds.');
  }

  const date = new Date(ms);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  const localFormatted = new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);

  return {
    detectedUnit,
    unixSeconds: Math.floor(ms / 1000),
    unixMs: ms,
    iso: date.toISOString(),
    utc: date.toUTCString(),
    local: `${localFormatted} (${timeZone}, ${formatUtcOffset(date)})`,
    relative: formatRelativeDuration(ms - nowMs),
    dayOfWeek: date.toLocaleDateString(undefined, { weekday: 'long' }),
  };
}

export function formatTimestampReport(result) {
  if (!result) return '';
  return [
    `Unix (seconds) : ${result.unixSeconds}`,
    `Unix (ms)      : ${result.unixMs}`,
    `ISO 8601 (UTC) : ${result.iso}`,
    `Local Time     : ${result.local}`,
    `RFC 2822 (UTC) : ${result.utc}`,
    `Relative       : ${result.relative}`,
  ].join('\n');
}

const CRON_ALIASES = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

const MONTH_NAMES = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};

const DOW_NAMES = {
  SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6,
};

const MONTH_LABELS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function parseAtom(token, min, max, nameMap, normalizeSevenToZero) {
  const upper = token.toUpperCase();
  if (nameMap && Object.prototype.hasOwnProperty.call(nameMap, upper)) {
    return nameMap[upper];
  }
  if (!/^\d+$/.test(token)) {
    throw new Error(`Invalid token "${token}".`);
  }
  let val = Number.parseInt(token, 10);
  if (normalizeSevenToZero && val === 7) val = 0;
  if (val < min || val > max) {
    throw new Error(`Value ${val} out of range (${min}-${max}).`);
  }
  return val;
}

function parseCronField(raw, { name, min, max, nameMap = null, normalizeSevenToZero = false }) {
  const values = new Set();
  const isWildcard = raw === '*';
  const parts = raw.split(',');

  for (const part of parts) {
    if (!part) throw new Error(`${name}: empty list item.`);
    const stepSplit = part.split('/');
    if (stepSplit.length > 2) throw new Error(`${name}: invalid step syntax "${part}".`);

    const [rangeExpr, stepStr] = stepSplit;
    let step = 1;
    if (stepStr !== undefined) {
      if (!/^\d+$/.test(stepStr)) throw new Error(`${name}: invalid step "${stepStr}".`);
      step = Number.parseInt(stepStr, 10);
      if (step <= 0) throw new Error(`${name}: step must be >= 1.`);
    }

    let start;
    let end;
    if (rangeExpr === '*') {
      start = min;
      end = max;
    } else if (rangeExpr.includes('-')) {
      const bounds = rangeExpr.split('-');
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
        throw new Error(`${name}: invalid range "${rangeExpr}".`);
      }
      start = parseAtom(bounds[0], min, max, nameMap, normalizeSevenToZero);
      end = parseAtom(bounds[1], min, max, nameMap, normalizeSevenToZero);
      if (start > end) {
        throw new Error(`${name}: range start ${start} exceeds end ${end}.`);
      }
    } else {
      start = parseAtom(rangeExpr, min, max, nameMap, normalizeSevenToZero);
      end = stepStr !== undefined ? max : start;
    }

    for (let v = start; v <= end; v += step) {
      values.add(normalizeSevenToZero && v === 7 ? 0 : v);
    }
  }

  return {
    name,
    raw,
    isWildcard,
    values,
    sorted: Array.from(values).sort((a, b) => a - b),
  };
}

function describeField(field, labelLookup = null) {
  const { raw, isWildcard, sorted } = field;
  if (isWildcard) return 'Every value';
  if (/^\*\/(\d+)$/.test(raw)) {
    const step = raw.slice(2);
    return `Every ${step}`;
  }
  if (labelLookup) {
    return sorted.map((v) => labelLookup[v] ?? String(v)).join(', ');
  }
  return sorted.join(', ');
}

function buildCronSummary(minute, hour, dom, month, dow) {
  const pad2 = (n) => String(n).padStart(2, '0');
  let timePart;

  if (minute.isWildcard && hour.isWildcard) {
    timePart = 'Every minute';
  } else if (/^\*\/(\d+)$/.test(minute.raw) && hour.isWildcard) {
    timePart = `Every ${minute.raw.slice(2)} minutes`;
  } else if (minute.sorted.length === 1 && hour.isWildcard) {
    timePart = `At minute ${pad2(minute.sorted[0])} past every hour`;
  } else if (minute.sorted.length === 1 && hour.sorted.length === 1) {
    timePart = `At ${pad2(hour.sorted[0])}:${pad2(minute.sorted[0])}`;
  } else if (/^\*\/(\d+)$/.test(minute.raw) && !hour.isWildcard) {
    timePart = `Every ${minute.raw.slice(2)} minutes during hour(s) ${hour.raw}`;
  } else {
    timePart = `At minute(s) ${minute.raw} of hour(s) ${hour.raw}`;
  }

  const qualifiers = [];
  if (!dom.isWildcard) qualifiers.push(`on day ${dom.raw} of the month`);
  if (!month.isWildcard) {
    qualifiers.push(`in ${month.sorted.map((m) => MONTH_LABELS[m]).join(', ')}`);
  }
  if (!dow.isWildcard) {
    qualifiers.push(`on ${dow.sorted.map((d) => DOW_LABELS[d]).join(', ')}`);
  }

  return qualifiers.length > 0 ? `${timePart}, ${qualifiers.join(', ')}` : timePart;
}

function matchesDay(date, dom, dow) {
  const domMatch = dom.values.has(date.getDate());
  const dowMatch = dow.values.has(date.getDay());
  if (!dom.isWildcard && !dow.isWildcard) {
    return domMatch || dowMatch;
  }
  return domMatch && dowMatch;
}

export function parseCronExpression(rawExpr, { count = 8, fromDate = new Date() } = {}) {
  if (typeof rawExpr !== 'string' || rawExpr.trim() === '') {
    return null;
  }

  const trimmed = rawExpr.trim();
  const expanded = CRON_ALIASES[trimmed.toLowerCase()] || trimmed;
  const tokens = expanded.split(/\s+/);

  if (tokens.length !== 5) {
    throw new Error(`Expected 5 cron fields (min hour dom month dow), found ${tokens.length}.`);
  }

  const minute = parseCronField(tokens[0], { name: 'Minute', min: 0, max: 59 });
  const hour = parseCronField(tokens[1], { name: 'Hour', min: 0, max: 23 });
  const dom = parseCronField(tokens[2], { name: 'Day of Month', min: 1, max: 31 });
  const month = parseCronField(tokens[3], { name: 'Month', min: 1, max: 12, nameMap: MONTH_NAMES });
  const dow = parseCronField(tokens[4], {
    name: 'Day of Week',
    min: 0,
    max: 7,
    nameMap: DOW_NAMES,
    normalizeSevenToZero: true,
  });

  const nextRuns = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  // Bounded search up to 8 years to handle leap-day schedules and terminate on impossible dates (e.g. Feb 30)
  const maxYear = cursor.getFullYear() + 8;
  let guard = 0;

  while (nextRuns.length < count && cursor.getFullYear() <= maxYear && guard < 100_000) {
    guard += 1;

    if (!month.values.has(cursor.getMonth() + 1)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    if (!matchesDay(cursor, dom, dow)) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    if (!hour.values.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }

    if (!minute.values.has(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
      continue;
    }

    nextRuns.push({
      iso: cursor.toISOString(),
      local: cursor.toLocaleString(),
      relative: formatRelativeDuration(cursor.getTime() - fromDate.getTime()),
    });
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
  }

  return {
    expression: expanded,
    summary: buildCronSummary(minute, hour, dom, month, dow),
    fields: [
      { name: 'Minute (0-59)', raw: minute.raw, description: describeField(minute) },
      { name: 'Hour (0-23)', raw: hour.raw, description: describeField(hour) },
      { name: 'Day of Month (1-31)', raw: dom.raw, description: describeField(dom) },
      { name: 'Month (1-12)', raw: month.raw, description: describeField(month, MONTH_LABELS) },
      { name: 'Day of Week (0-6)', raw: dow.raw, description: describeField(dow, DOW_LABELS) },
    ],
    nextRuns,
  };
}

export function formatCronReport(result) {
  if (!result) return '';
  const runs = result.nextRuns.length > 0
    ? result.nextRuns.map((r, i) => `${i + 1}. ${r.iso} (${r.relative})`).join('\n')
    : 'No upcoming dates within 8 years (impossible calendar date).';

  return [
    `Expression: ${result.expression}`,
    `Summary   : ${result.summary}`,
    '',
    'Next Runs (UTC):',
    runs,
  ].join('\n');
}

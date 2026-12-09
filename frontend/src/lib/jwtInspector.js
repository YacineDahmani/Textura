const BASE64URL_RE = /^[A-Za-z0-9_-]*$/;

export function decodeBase64Url(segment) {
  if (typeof segment !== 'string' || segment.length === 0) {
    throw new Error('Empty JWT segment.');
  }
  if (!BASE64URL_RE.test(segment)) {
    throw new Error('Invalid Base64URL characters in JWT segment.');
  }
  const mod = segment.length % 4;
  if (mod === 1) {
    throw new Error('Invalid Base64URL length.');
  }
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') + (mod === 0 ? '' : '='.repeat(4 - mod));
  const binary = globalThis.atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new globalThis.TextDecoder('utf-8').decode(bytes);
}

export function formatRelativeDuration(diffMs) {
  const absSec = Math.floor(Math.abs(diffMs) / 1000);
  if (absSec < 5) return 'just now';

  const units = [
    ['y', 365 * 86400],
    ['mo', 30 * 86400],
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
    ['s', 1],
  ];

  const parts = [];
  let rem = absSec;
  for (const [label, size] of units) {
    if (rem >= size) {
      const count = Math.floor(rem / size);
      rem %= size;
      parts.push(`${count}${label}`);
      if (parts.length === 2) break;
    }
  }

  const text = parts.join(' ');
  return diffMs >= 0 ? `in ${text}` : `${text} ago`;
}

function formatClaimTimestamp(claimKey, label, rawSeconds, nowMs) {
  const ms = rawSeconds * 1000;
  const date = new Date(ms);
  const valid = !Number.isNaN(date.getTime());
  return {
    key: claimKey,
    label,
    raw: rawSeconds,
    ms,
    iso: valid ? date.toISOString() : 'Invalid Date',
    local: valid ? date.toLocaleString() : 'Invalid Date',
    relative: valid ? formatRelativeDuration(ms - nowMs) : 'Invalid Date',
  };
}

const TIMESTAMP_CLAIMS = [
  ['iat', 'Issued At (iat)'],
  ['nbf', 'Not Before (nbf)'],
  ['exp', 'Expires At (exp)'],
  ['auth_time', 'Auth Time (auth_time)'],
];

export function inspectJwt(rawToken, nowMs = Date.now()) {
  if (typeof rawToken !== 'string' || rawToken.trim() === '') {
    return null;
  }

  const cleaned = rawToken.trim().replace(/^Bearer\s+/i, '').trim();
  const segments = cleaned.split('.');
  if (segments.length !== 3) {
    throw new Error(`Expected 3 dot-separated JWT segments, found ${segments.length}.`);
  }

  const [rawHeader, rawPayload, signature] = segments;

  let header;
  try {
    header = JSON.parse(decodeBase64Url(rawHeader));
  } catch (err) {
    throw new Error(`Invalid JWT header: ${err.message}`);
  }
  if (!header || typeof header !== 'object' || Array.isArray(header)) {
    throw new Error('JWT header must decode to a JSON object.');
  }

  let payload;
  try {
    payload = JSON.parse(decodeBase64Url(rawPayload));
  } catch (err) {
    throw new Error(`Invalid JWT payload: ${err.message}`);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('JWT payload must decode to a JSON object.');
  }

  if (signature.length > 0 && !BASE64URL_RE.test(signature)) {
    throw new Error('Invalid Base64URL characters in JWT signature.');
  }

  const timestamps = [];
  for (const [key, label] of TIMESTAMP_CLAIMS) {
    if (typeof payload[key] === 'number' && Number.isFinite(payload[key])) {
      timestamps.push(formatClaimTimestamp(key, label, payload[key], nowMs));
    }
  }

  const exp = typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp * 1000 : null;
  const nbf = typeof payload.nbf === 'number' && Number.isFinite(payload.nbf) ? payload.nbf * 1000 : null;

  let status = 'NO_EXPIRY';
  let statusDetail = 'No exp claim present';

  if (exp !== null && exp <= nowMs) {
    status = 'EXPIRED';
    statusDetail = `Expired ${formatRelativeDuration(exp - nowMs)}`;
  } else if (nbf !== null && nbf > nowMs) {
    status = 'NOT_YET_VALID';
    statusDetail = `Active ${formatRelativeDuration(nbf - nowMs)}`;
  } else if (exp !== null) {
    status = 'VALID';
    statusDetail = `Expires ${formatRelativeDuration(exp - nowMs)}`;
  }

  return {
    header,
    payload,
    signature,
    hasSignature: signature.length > 0,
    algorithm: typeof header.alg === 'string' ? header.alg : 'none',
    tokenType: typeof header.typ === 'string' ? header.typ : 'JWT',
    status,
    statusDetail,
    timestamps,
  };
}

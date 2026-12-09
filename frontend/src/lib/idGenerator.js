const CROCKFORD_BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export const NANOID_ALPHABETS = {
  urlSafe: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-',
  alphanumeric: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  hex: '0123456789abcdef',
  lowercase: 'abcdefghijklmnopqrstuvwxyz0123456789',
};

function randomBytes(length) {
  const buf = new Uint8Array(length);
  globalThis.crypto.getRandomValues(buf);
  return buf;
}

function bytesToUuid(bytes, { uppercase = false, noHyphens = false } = {}) {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const formatted = noHyphens
    ? hex
    : `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return uppercase ? formatted.toUpperCase() : formatted;
}

export function generateUuidV4(options = {}) {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytesToUuid(bytes, options);
}

export function createUuidV7Generator(options = {}) {
  let lastMs = -1;
  let seq = 0;

  return () => {
    let now = Date.now();
    if (now <= lastMs) {
      seq += 1;
      if (seq > 0x0fff) {
        now = lastMs + 1;
        seq = 0;
      } else {
        now = lastMs;
      }
    } else {
      const initRand = randomBytes(2);
      // Leave headroom in 12-bit rand_a for monotonic same-ms batches
      seq = ((initRand[0] & 0x03) << 8) | initRand[1];
    }
    lastMs = now;

    const bytes = randomBytes(16);
    bytes[0] = Math.floor(now / 0x10000000000) & 0xff;
    bytes[1] = Math.floor(now / 0x100000000) & 0xff;
    bytes[2] = (now >>> 24) & 0xff;
    bytes[3] = (now >>> 16) & 0xff;
    bytes[4] = (now >>> 8) & 0xff;
    bytes[5] = now & 0xff;

    bytes[6] = 0x70 | ((seq >>> 8) & 0x0f);
    bytes[7] = seq & 0xff;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    return bytesToUuid(bytes, options);
  };
}

function encodeTimeBase32(ms) {
  let rem = ms;
  const chars = new Array(10);
  for (let i = 9; i >= 0; i -= 1) {
    chars[i] = CROCKFORD_BASE32[rem % 32];
    rem = Math.floor(rem / 32);
  }
  return chars.join('');
}

export function createUlidGenerator({ lowercase = false } = {}) {
  let lastMs = -1;
  const lastRand = new Uint8Array(16);

  return () => {
    let now = Date.now();
    if (now <= lastMs) {
      now = lastMs;
      let carry = 1;
      for (let i = 15; i >= 0 && carry > 0; i -= 1) {
        const next = lastRand[i] + carry;
        if (next >= 32) {
          lastRand[i] = 0;
        } else {
          lastRand[i] = next;
          carry = 0;
        }
      }
      if (carry > 0) {
        now = lastMs + 1;
        const fresh = randomBytes(16);
        for (let i = 0; i < 16; i += 1) lastRand[i] = fresh[i] & 31;
      }
    } else {
      const fresh = randomBytes(16);
      for (let i = 0; i < 16; i += 1) lastRand[i] = fresh[i] & 31;
    }
    lastMs = now;

    const randPart = Array.from(lastRand, (idx) => CROCKFORD_BASE32[idx]).join('');
    const ulid = encodeTimeBase32(now) + randPart;
    return lowercase ? ulid.toLowerCase() : ulid;
  };
}

export function generateNanoId({ length = 21, alphabet = NANOID_ALPHABETS.urlSafe } = {}) {
  if (typeof alphabet !== 'string' || alphabet.length < 2 || alphabet.length > 256) {
    throw new Error('NanoID alphabet must contain between 2 and 256 characters.');
  }
  const safeLength = Math.max(1, Math.min(256, Math.floor(length)));
  // Power-of-two bitmask rejection sampling eliminates modulo bias
  const mask = (2 << Math.floor(Math.log2(alphabet.length - 1))) - 1;
  const step = Math.ceil((1.6 * mask * safeLength) / alphabet.length);

  let id = '';
  while (id.length < safeLength) {
    const bytes = randomBytes(step);
    for (let i = 0; i < bytes.length && id.length < safeLength; i += 1) {
      const idx = bytes[i] & mask;
      if (idx < alphabet.length) {
        id += alphabet[idx];
      }
    }
  }
  return id;
}

export function generateIdBatch({
  type = 'uuid-v4',
  quantity = 10,
  uppercase = false,
  noHyphens = false,
  lowercase = false,
  nanoLength = 21,
  nanoAlphabet = NANOID_ALPHABETS.urlSafe,
  outputFormat = 'lines',
} = {}) {
  const count = Math.max(1, Math.min(1000, Number.parseInt(quantity, 10) || 1));
  const ids = [];

  let nextId;
  switch (type) {
    case 'uuid-v4':
      nextId = () => generateUuidV4({ uppercase, noHyphens });
      break;
    case 'uuid-v7':
      nextId = createUuidV7Generator({ uppercase, noHyphens });
      break;
    case 'ulid':
      nextId = createUlidGenerator({ lowercase });
      break;
    case 'nanoid':
      nextId = () => generateNanoId({ length: nanoLength, alphabet: nanoAlphabet });
      break;
    default:
      throw new Error(`Unsupported ID type: ${type}`);
  }

  for (let i = 0; i < count; i += 1) {
    ids.push(nextId());
  }

  let formatted;
  if (outputFormat === 'json') {
    formatted = JSON.stringify(ids, null, 2);
  } else if (outputFormat === 'csv') {
    formatted = ['id', ...ids].join('\n');
  } else {
    formatted = ids.join('\n');
  }

  return { ids, formatted };
}

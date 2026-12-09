import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateUuidV4,
  createUuidV7Generator,
  createUlidGenerator,
  generateNanoId,
  generateIdBatch,
} from '../../frontend/src/lib/idGenerator.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;

test('generates RFC 4122 UUID v4 with formatting options', () => {
  const id = generateUuidV4();
  assert.match(id, UUID_V4_RE);

  const compactUpper = generateUuidV4({ uppercase: true, noHyphens: true });
  assert.equal(compactUpper.length, 32);
  assert.equal(compactUpper, compactUpper.toUpperCase());
});

test('generates monotonically sorted RFC 9562 UUID v7 batch', () => {
  const next = createUuidV7Generator();
  const ids = Array.from({ length: 50 }, () => next());
  for (let i = 0; i < ids.length; i += 1) {
    assert.match(ids[i], UUID_V7_RE);
    if (i > 0) {
      assert.ok(ids[i] > ids[i - 1], `Expected ${ids[i]} > ${ids[i - 1]}`);
    }
  }
});

test('generates monotonically sorted 26-char Crockford Base32 ULIDs', () => {
  const next = createUlidGenerator();
  const ids = Array.from({ length: 50 }, () => next());
  for (let i = 0; i < ids.length; i += 1) {
    assert.match(ids[i], ULID_RE);
    if (i > 0) {
      assert.ok(ids[i] > ids[i - 1], `Expected ${ids[i]} > ${ids[i - 1]}`);
    }
  }
});

test('generates NanoID with custom length and alphabet and validates constraints', () => {
  const id = generateNanoId({ length: 12, alphabet: '0123456789abcdef' });
  assert.equal(id.length, 12);
  assert.match(id, /^[0-9a-f]{12}$/);

  assert.throws(() => generateNanoId({ length: 10, alphabet: 'a' }), /between 2 and 256/);
});

test('formats batch output as lines, JSON, and CSV', () => {
  const jsonBatch = generateIdBatch({ type: 'uuid-v4', quantity: 5, outputFormat: 'json' });
  assert.equal(JSON.parse(jsonBatch.formatted).length, 5);

  const csvBatch = generateIdBatch({ type: 'ulid', quantity: 3, outputFormat: 'csv' });
  const csvLines = csvBatch.formatted.split('\n');
  assert.equal(csvLines[0], 'id');
  assert.equal(csvLines.length, 4);
});

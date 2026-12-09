import test from 'node:test';
import assert from 'node:assert/strict';
import { convertTimestamp, parseCronExpression } from '../../frontend/src/lib/timestampCron.js';

test('converts Unix seconds, milliseconds, negative timestamps, and ISO 8601', () => {
  const now = Date.UTC(2026, 0, 1, 0, 0, 0);

  const fromSec = convertTimestamp('1735689600', 'auto', now);
  assert.equal(fromSec.detectedUnit, 'seconds');
  assert.equal(fromSec.iso, '2025-01-01T00:00:00.000Z');
  assert.equal(fromSec.unixMs, 1735689600000);

  const fromMs = convertTimestamp('1735689600000', 'auto', now);
  assert.equal(fromMs.detectedUnit, 'milliseconds');
  assert.equal(fromMs.unixSeconds, 1735689600);

  const fromIso = convertTimestamp('2025-01-01T00:00:00Z', 'auto', now);
  assert.equal(fromIso.unixSeconds, 1735689600);

  const preEpoch = convertTimestamp('-86400', 'seconds', now);
  assert.equal(preEpoch.iso, '1969-12-31T00:00:00.000Z');
});

test('rejects invalid date inputs', () => {
  assert.throws(() => convertTimestamp('not-a-date'), /Unrecognized timestamp/);
  assert.throws(() => convertTimestamp('999999999999999999', 'milliseconds'), /bounds/);
});

test('parses 5-field cron expressions, aliases, and computes next runs', () => {
  const base = new Date('2026-01-01T08:00:00.000Z');
  const res = parseCronExpression('*/15 9-10 * * 1-5', { count: 4, fromDate: base });
  assert.equal(res.fields.length, 5);
  assert.equal(res.nextRuns.length, 4);

  const daily = parseCronExpression('@daily', { count: 2, fromDate: base });
  assert.equal(daily.expression, '0 0 * * *');
  assert.equal(daily.nextRuns.length, 2);
});

test('terminates deterministically on impossible calendar date (Feb 30)', () => {
  const res = parseCronExpression('0 0 30 2 *', { count: 5, fromDate: new Date('2026-01-01T00:00:00Z') });
  assert.equal(res.nextRuns.length, 0);
});

test('rejects invalid cron syntax and out-of-range fields', () => {
  assert.throws(() => parseCronExpression('* * *'), /Expected 5 cron fields/);
  assert.throws(() => parseCronExpression('*/0 * * * *'), /step must be >= 1/);
  assert.throws(() => parseCronExpression('65 * * * *'), /out of range/);
  assert.throws(() => parseCronExpression('10-5 * * * *'), /exceeds end/);
});

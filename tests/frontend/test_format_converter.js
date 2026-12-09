import test from 'node:test';
import assert from 'node:assert/strict';
import { convertFormat, parseCsv, stringifyCsv } from '../../frontend/src/lib/formatConverter.js';

test('converts JSON <-> YAML <-> TOML round-trip accurately', () => {
  const jsonInput = JSON.stringify({
    service: 'api-gateway',
    port: 8080,
    tls: true,
    tags: ['prod', 'edge'],
  });

  const yamlOut = convertFormat(jsonInput, 'json', 'yaml');
  assert.match(yamlOut, /service: api-gateway/);

  const tomlOut = convertFormat(yamlOut, 'yaml', 'toml');
  assert.match(tomlOut, /service = "api-gateway"/);
  assert.match(tomlOut, /port = 8080/);

  const backToJson = JSON.parse(convertFormat(tomlOut, 'toml', 'json'));
  assert.deepEqual(backToJson, JSON.parse(jsonInput));
});

test('handles RFC 4180 CSV with quoted commas, escaped quotes, and embedded newlines', () => {
  const csv = 'name,note,count\n"Alice, Jr.","He said ""hello""\nnext line",42\nBob,plain,7';
  const rows = parseCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Alice, Jr.');
  assert.equal(rows[0].note, 'He said "hello"\nnext line');
  assert.equal(rows[0].count, 42);
  assert.equal(rows[1].count, 7);

  const reserialized = stringifyCsv(rows);
  assert.deepEqual(parseCsv(reserialized), rows);
});

test('converts CSV -> JSON -> YAML and rejects root arrays for TOML', () => {
  const csv = 'id,active\n1,true\n2,false';
  const json = convertFormat(csv, 'csv', 'json');
  const parsed = JSON.parse(json);
  assert.deepEqual(parsed, [
    { id: 1, active: true },
    { id: 2, active: false },
  ]);

  assert.throws(
    () => convertFormat(json, 'json', 'toml'),
    /top-level object\/table/
  );
});

test('rejects unterminated quoted CSV fields', () => {
  assert.throws(() => parseCsv('a,b\n"unterminated,1'), /Unterminated quoted field/);
});

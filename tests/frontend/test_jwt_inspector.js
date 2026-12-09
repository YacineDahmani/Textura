import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectJwt, decodeBase64Url } from '../../frontend/src/lib/jwtInspector.js';

function makeJwt(header, payload, sig = 'c2lnbmF0dXJl') {
  const encode = (obj) =>
    Buffer.from(JSON.stringify(obj), 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  return `${encode(header)}.${encode(payload)}.${sig}`;
}

test('decodes valid JWT with UTF-8 claims and VALID status', () => {
  const now = 1_700_000_000_000;
  const token = makeJwt(
    { alg: 'HS256', typ: 'JWT' },
    { sub: 'u_42', name: 'Yacine — Café', iat: 1_699_999_000, exp: 1_700_003_600 }
  );

  const res = inspectJwt(`Bearer ${token}`, now);
  assert.equal(res.status, 'VALID');
  assert.equal(res.algorithm, 'HS256');
  assert.equal(res.payload.name, 'Yacine — Café');
  assert.equal(res.timestamps.length, 2);
  assert.equal(res.hasSignature, true);
});

test('marks expired JWT as EXPIRED', () => {
  const now = 1_700_005_000_000;
  const token = makeJwt({ alg: 'RS256' }, { sub: 'u_1', exp: 1_700_000_000 });
  const res = inspectJwt(token, now);
  assert.equal(res.status, 'EXPIRED');
  assert.match(res.statusDetail, /Expired/);
});

test('marks future nbf JWT as NOT_YET_VALID', () => {
  const now = 1_700_000_000_000;
  const token = makeJwt({ alg: 'ES256' }, { nbf: 1_700_001_000, exp: 1_700_010_000 });
  const res = inspectJwt(token, now);
  assert.equal(res.status, 'NOT_YET_VALID');
});

test('marks token without exp as NO_EXPIRY and allows empty signature for alg none', () => {
  const token = makeJwt({ alg: 'none' }, { sub: 'anon' }, '');
  const res = inspectJwt(token, 1_700_000_000_000);
  assert.equal(res.status, 'NO_EXPIRY');
  assert.equal(res.hasSignature, false);
});

test('rejects malformed tokens and invalid Base64URL', () => {
  assert.throws(() => inspectJwt('not.a.valid.jwt.token'), /Expected 3/);
  assert.throws(() => inspectJwt('onlyone'), /Expected 3/);
  assert.throws(() => decodeBase64Url('abc$def'), /Invalid Base64URL/);
  assert.throws(() => decodeBase64Url('a'), /Invalid Base64URL length/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signSession, verifySession, getRole, needsRefresh, SESSION_MAX_AGE_SECONDS } from './session.ts';

process.env.SESSION_SECRET = 'test-secret';

test('valid session round-trips', async () => {
  assert.equal(await verifySession(await signSession('admin')), 'admin');
  assert.equal(await verifySession(await signSession('viewer')), 'viewer');
});

test('unsigned or garbage values are rejected', async () => {
  for (const v of [undefined, '', 'admin', 'viewer', 'x', 'admin.9999999999999.', 'admin.1.2.3', 'admin.9999999999999.!!!']) {
    assert.equal(await verifySession(v), null, String(v));
  }
});

test('tampered role is rejected', async () => {
  const [, exp, sig] = (await signSession('viewer')).split('.');
  assert.equal(await verifySession(`admin.${exp}.${sig}`), null);
});

test('tampered expiry or signature is rejected', async () => {
  const [role, exp, sig] = (await signSession('admin')).split('.');
  assert.equal(await verifySession(`${role}.${Number(exp) + 1}.${sig}`), null);
  assert.equal(await verifySession(`${role}.${exp}.${sig![0] === 'A' ? 'B' : 'A'}${sig!.slice(1)}`), null);
});

test('expired session is rejected', async () => {
  const past = Date.now() - SESSION_MAX_AGE_SECONDS * 1000 - 1;
  assert.equal(await verifySession(await signSession('admin', past)), null);
});

test('signature from a different secret is rejected', async () => {
  const token = await signSession('admin');
  process.env.SESSION_SECRET = 'other-secret';
  try {
    assert.equal(await verifySession(token), null);
  } finally {
    process.env.SESSION_SECRET = 'test-secret';
  }
});

test('getRole reads the cookie header', async () => {
  const token = await signSession('viewer');
  const req = new Request('http://x/', { headers: { cookie: `a=b; session_role=${token}` } });
  assert.equal(await getRole(req), 'viewer');
  assert.equal(await getRole(new Request('http://x/', { headers: { cookie: 'session_role=admin' } })), null);
});

test('needsRefresh is true only in the second half of the lifetime', async () => {
  const now = Date.now();
  const half = (SESSION_MAX_AGE_SECONDS * 1000) / 2;
  assert.equal(needsRefresh(await signSession('admin', now), now), false);
  assert.equal(needsRefresh(await signSession('admin', now), now + half - 1000), false);
  assert.equal(needsRefresh(await signSession('admin', now), now + half + 1000), true);
});

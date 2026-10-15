import { parse } from 'cookie';

// Signed session cookie: "<role>.<expiresAtMs>.<base64url HMAC-SHA256>".
// Web Crypto only, so it runs in both edge middleware and Node route handlers.

export type Role = 'admin' | 'viewer';

export const SESSION_COOKIE = 'session_role';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 1 day

const encoder = new TextEncoder();

function getKey(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

function toBase64Url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
}

export async function signSession(role: Role, now = Date.now()): Promise<string> {
  const payload = `${role}.${now + SESSION_MAX_AGE_SECONDS * 1000}`;
  const sig = await crypto.subtle.sign('HMAC', await getKey(), encoder.encode(payload));
  return `${payload}.${toBase64Url(sig)}`;
}

export async function verifySession(value: string | undefined, now = Date.now()): Promise<Role | null> {
  if (!value) return null;
  const [role, expires, sig, ...rest] = value.split('.');
  if (rest.length || !sig || (role !== 'admin' && role !== 'viewer')) return null;
  if (!(Number(expires) > now)) return null;

  let sigBytes: Uint8Array<ArrayBuffer>;
  try {
    sigBytes = fromBase64Url(sig);
  } catch {
    return null;
  }
  // subtle.verify compares in constant time
  const ok = await crypto.subtle.verify('HMAC', await getKey(), sigBytes, encoder.encode(`${role}.${expires}`));
  return ok ? role : null;
}

export function getRole(request: Request): Promise<Role | null> {
  return verifySession(parse(request.headers.get('cookie') ?? '')[SESSION_COOKIE]);
}

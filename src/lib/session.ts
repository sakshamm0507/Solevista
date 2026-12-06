import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { db, nowIso, queryOne, uid } from './db.ts';

/* HMAC-signed, HTTP-only session cookie. No JWT library, no third-party auth
   service — the payload is a user id and an expiry, and that is all we need. */

const COOKIE = 'sv_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface User {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  size_uk: number | null;
  width: string | null;
  created_at: string;
  last_seen_at: string;
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    throw new Error('SESSION_SECRET is missing or too short. See .env.example.');
  }
  return s;
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

function encode(userId: string): string {
  const body = Buffer.from(
    JSON.stringify({ u: userId, e: Date.now() + MAX_AGE * 1000 }),
  ).toString('base64url');
  return `${body}.${sign(body)}`;
}

function decode(token: string | undefined): string | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const { u, e } = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (typeof u !== 'string' || typeof e !== 'number' || Date.now() > e) return null;
    return u;
  } catch {
    return null;
  }
}

/* A Secure cookie is silently dropped over plain http, which is exactly what
   testing on a phone across the LAN uses. Default to secure in production, but
   let COOKIE_SECURE override it either way. */
function secureCookie(): boolean {
  const override = process.env.COOKIE_SECURE;
  if (override === 'true') return true;
  if (override === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

export async function createSession(userId: string): Promise<void> {
  (await cookies()).set(COOKIE, encode(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie(),
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const id = decode((await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  return queryOne<User>('SELECT * FROM users WHERE id = ?', id) ?? null;
}

export function upsertUserByPhone(phone: string): User {
  const existing = queryOne<User>('SELECT * FROM users WHERE phone = ?', phone);
  if (existing) {
    db.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').run(nowIso(), existing.id);
    return { ...existing, last_seen_at: nowIso() };
  }
  const user: User = {
    id: uid('usr'),
    phone,
    name: null,
    email: null,
    size_uk: null,
    width: null,
    created_at: nowIso(),
    last_seen_at: nowIso(),
  };
  db.prepare(
    `INSERT INTO users (id, phone, name, email, size_uk, width, created_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(user.id, user.phone, null, null, null, null, user.created_at, user.last_seen_at);
  return user;
}

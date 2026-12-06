import crypto from 'node:crypto';
import { db, queryAll, queryOne, uid } from './db.ts';
import { explain, isWhatsAppConfigured, otpTemplateHasButton, sendWhatsAppTemplate } from './whatsapp.ts';

const TTL_MS = 10 * 60 * 1000;      // code valid for 10 minutes
const MAX_ATTEMPTS = 5;             // wrong guesses per code
const MAX_PER_HOUR = 5;             // codes requested per phone per hour
const RESEND_COOLDOWN_MS = 45_000;

function hash(phone: string, code: string): string {
  return crypto
    .createHmac('sha256', process.env.SESSION_SECRET ?? 'dev')
    .update(`${phone}:${code}`)
    .digest('hex');
}

export interface OtpRequestResult {
  ok: boolean;
  error?: string;
  retryAfter?: number;
  /** Only populated in dev when WhatsApp is unconfigured and OTP_DEV_ECHO=true. */
  devCode?: string;
  transport?: string;
}

export async function requestOtp(phone: string): Promise<OtpRequestResult> {
  const now = Date.now();

  const recent = queryAll<{ created_at: number }>(
    'SELECT created_at FROM otp_codes WHERE phone = ? AND created_at > ? ORDER BY created_at DESC',
    phone,
    now - 3_600_000,
  );

  if (recent.length >= MAX_PER_HOUR) {
    return { ok: false, error: 'Too many codes requested. Try again in an hour.' };
  }
  if (recent.length && now - recent[0].created_at < RESEND_COOLDOWN_MS) {
    return {
      ok: false,
      error: 'A code was just sent. Wait a moment before asking for another.',
      retryAfter: Math.ceil((RESEND_COOLDOWN_MS - (now - recent[0].created_at)) / 1000),
    };
  }

  // Invalidate any outstanding codes for this number.
  db.prepare('UPDATE otp_codes SET consumed = 1 WHERE phone = ? AND consumed = 0').run(phone);

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  db.prepare(
    `INSERT INTO otp_codes (id, phone, code_hash, expires_at, attempts, consumed, created_at)
     VALUES (?, ?, ?, ?, 0, 0, ?)`,
  ).run(uid('otp'), phone, hash(phone, code), now + TTL_MS, now);

  const sent = await sendWhatsAppTemplate(
    phone,
    process.env.WHATSAPP_OTP_TEMPLATE || 'login_code',
    process.env.WHATSAPP_OTP_TEMPLATE_LANG || 'en_US',
    [code],
    otpTemplateHasButton() ? code : undefined,
  );

  if (!sent.ok) {
    /* The full Graph error is already on stderr; keep the user-facing copy plain
       but make a misconfiguration obvious to whoever is watching the logs. */
    console.error(`OTP delivery failed for +${phone}: ${explain(sent)}`);
    return { ok: false, error: 'Could not send the code. Check the number and try again.' };
  }

  const echo = process.env.OTP_DEV_ECHO === 'true' && !isWhatsAppConfigured();
  return { ok: true, transport: sent.transport, ...(echo ? { devCode: code } : {}) };
}

export function verifyOtp(phone: string, code: string): { ok: boolean; error?: string } {
  const row = queryOne<{ id: string; code_hash: string; expires_at: number; attempts: number }>(
    `SELECT * FROM otp_codes
     WHERE phone = ? AND consumed = 0
     ORDER BY created_at DESC LIMIT 1`,
    phone,
  );

  if (!row) return { ok: false, error: 'Request a new code.' };
  if (Date.now() > row.expires_at) {
    db.prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?').run(row.id);
    return { ok: false, error: 'That code expired. Request a new one.' };
  }
  if (row.attempts >= MAX_ATTEMPTS) {
    db.prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?').run(row.id);
    return { ok: false, error: 'Too many attempts. Request a new code.' };
  }

  const supplied = Buffer.from(hash(phone, code.replace(/\D/g, '')));
  const stored = Buffer.from(row.code_hash);
  const match = supplied.length === stored.length && crypto.timingSafeEqual(supplied, stored);

  if (!match) {
    db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(row.id);
    const left = MAX_ATTEMPTS - (row.attempts + 1);
    return { ok: false, error: left > 0 ? `Incorrect code. ${left} attempts left.` : 'Too many attempts. Request a new code.' };
  }

  db.prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?').run(row.id);
  return { ok: true };
}

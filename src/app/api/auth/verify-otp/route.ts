import { normalisePhone } from '@/lib/phone.ts';
import { verifyOtp } from '@/lib/otp.ts';
import { createSession, upsertUserByPhone } from '@/lib/session.ts';

export async function POST(req: Request) {
  const { phone, code } = (await req.json().catch(() => ({}))) as { phone?: string; code?: string };
  const parsed = normalisePhone(phone ?? '');
  if (!parsed || !code) {
    return Response.json({ ok: false, error: 'Enter the six-digit code.' }, { status: 400 });
  }

  const check = verifyOtp(parsed.e164, code);
  if (!check.ok) return Response.json({ ok: false, error: check.error }, { status: 401 });

  const user = upsertUserByPhone(parsed.e164);
  await createSession(user.id);
  return Response.json({ ok: true, user: { id: user.id, phone: user.phone, name: user.name } });
}

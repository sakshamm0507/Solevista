import { normalisePhone } from '@/lib/phone.ts';
import { requestOtp } from '@/lib/otp.ts';

export async function POST(req: Request) {
  const { phone } = (await req.json().catch(() => ({}))) as { phone?: string };
  const parsed = normalisePhone(phone ?? '');
  if (!parsed) {
    return Response.json({ ok: false, error: 'Enter a valid mobile number.' }, { status: 400 });
  }
  const result = await requestOtp(parsed.e164);
  return Response.json(
    { ...result, phone: parsed.e164, display: parsed.display },
    { status: result.ok ? 200 : 429 },
  );
}

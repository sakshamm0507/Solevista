import { db, nowIso } from '@/lib/db.ts';

export async function POST(req: Request) {
  const { email } = (await req.json().catch(() => ({}))) as { email?: string };
  const address = (email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return Response.json({ ok: false, error: 'Enter a valid email address.' }, { status: 400 });
  }
  db.prepare(
    'INSERT INTO newsletter_signups (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING',
  ).run(address, nowIso());
  return Response.json({ ok: true });
}

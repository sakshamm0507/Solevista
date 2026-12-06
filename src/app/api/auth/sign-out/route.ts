import { destroySession } from '@/lib/session.ts';

export async function POST() {
  await destroySession();
  return Response.json({ ok: true });
}

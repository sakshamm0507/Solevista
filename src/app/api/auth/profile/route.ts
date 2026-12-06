import { db } from '@/lib/db.ts';
import { currentUser } from '@/lib/session.ts';

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: 'Not signed in.' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    name?: string; email?: string; size_uk?: string; width?: string;
  };

  const email = (body.email ?? '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ ok: false, error: 'That email does not look right.' }, { status: 400 });
  }

  const size = body.size_uk ? Number(body.size_uk) : null;
  db.prepare('UPDATE users SET name = ?, email = ?, size_uk = ?, width = ? WHERE id = ?').run(
    (body.name ?? '').trim() || null,
    email || null,
    Number.isFinite(size) ? size : null,
    (body.width ?? '').trim() || null,
    user.id,
  );
  return Response.json({ ok: true });
}

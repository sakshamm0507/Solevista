import { currentUser } from '@/lib/session.ts';

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ user: null });
  return Response.json({
    user: { id: user.id, phone: user.phone, name: user.name, email: user.email },
  });
}

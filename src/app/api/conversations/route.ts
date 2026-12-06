import { allConversations, conversationsForUser } from '@/lib/conversations.ts';
import { currentUser } from '@/lib/session.ts';
import { isStaff } from '@/lib/staff.ts';

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: 'Not signed in.' }, { status: 401 });

  const staff = isStaff(user);
  return Response.json({
    ok: true,
    staff,
    conversations: staff ? allConversations() : conversationsForUser(user.id),
  });
}

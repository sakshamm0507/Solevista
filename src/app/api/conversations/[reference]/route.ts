import {
  appendMessage, conversationByReference, markRead, messagesIn,
  mirrorMessage, participantOf,
} from '@/lib/conversations.ts';
import { currentUser } from '@/lib/session.ts';
import { isStaff } from '@/lib/staff.ts';

/* Both sides of a thread use this one endpoint. Which side you are is decided
   by the session, never by the request body. */
async function resolve(reference: string) {
  const user = await currentUser();
  if (!user) return { error: Response.json({ ok: false, error: 'Not signed in.' }, { status: 401 }) };

  const conversation = conversationByReference(reference);
  if (!conversation) return { error: Response.json({ ok: false, error: 'No such conversation.' }, { status: 404 }) };

  const staff = isStaff(user);
  if (!staff && conversation.user_id !== user.id) {
    return { error: Response.json({ ok: false, error: 'No such conversation.' }, { status: 404 }) };
  }
  return { user, conversation, author: (staff ? 'business' : 'customer') as 'business' | 'customer' };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params;
  const found = await resolve(reference);
  if ('error' in found) return found.error;

  markRead(found.conversation.id, found.author);
  return Response.json({
    ok: true,
    conversation: found.conversation,
    messages: messagesIn(found.conversation.id),
    you: found.author,
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params;
  const found = await resolve(reference);
  if ('error' in found) return found.error;

  const { body } = (await req.json().catch(() => ({}))) as { body?: string };
  const text = (body ?? '').trim().slice(0, 4000);
  if (!text) return Response.json({ ok: false, error: 'Write something first.' }, { status: 400 });

  const brand = process.env.BRAND_NAME || 'Solevista';
  const message = appendMessage({
    conversationId: found.conversation.id,
    author: found.author,
    authorName: found.author === 'business' ? brand : found.user.name,
    body: text,
  });

  /* The sender has, by definition, read their own message. */
  markRead(found.conversation.id, found.author);

  await mirrorMessage(found.conversation, message, participantOf(found.conversation));

  return Response.json({ ok: true, message });
}

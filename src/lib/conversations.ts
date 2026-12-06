import { db, nowIso, queryAll, queryOne, uid } from './db.ts';
import { sendEmail } from './email.ts';
import { sendWhatsAppText, isWhatsAppConfigured } from './whatsapp.ts';
import type { EnquiryLine } from './enquiry-message.ts';

/* ============================================================================
   In-app conversations.

   A cart is not paid for — it is sent. Sending opens a thread between the
   customer's account and the shop, and that thread is where the exchange
   continues: fit questions, a size that needs confirming, a delivery date.

   The thread is the system of record. WhatsApp and email are mirrors: every
   message is pushed out over whichever channels are configured, so neither side
   has to sit on the website waiting.
   ========================================================================= */

export type Author = 'customer' | 'business';

export interface Conversation {
  id: string;
  reference: string;
  user_id: string | null;
  subject: string;
  status: 'open' | 'answered' | 'closed';
  created_at: string;
  updated_at: string;
  last_author: Author;
  customer_unread: number;
  business_unread: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  author: Author;
  author_name: string | null;
  kind: 'text' | 'cart';
  body: string;
  payload: string | null;
  created_at: string;
  delivery: string;
}

export interface ThreadMessage extends Omit<Message, 'payload'> {
  lines: EnquiryLine[] | null;
}

const BRAND = () => process.env.BRAND_NAME || 'Solevista';
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';

function hydrate(m: Message): ThreadMessage {
  const { payload, ...rest } = m;
  let lines: EnquiryLine[] | null = null;
  if (payload) {
    try { lines = JSON.parse(payload) as EnquiryLine[]; } catch { lines = null; }
  }
  return { ...rest, lines };
}

/* ── Reads ───────────────────────────────────────────────────────────────── */

export function conversationByReference(reference: string): Conversation | null {
  return queryOne<Conversation>('SELECT * FROM conversations WHERE reference = ?', reference) ?? null;
}

export function conversationsForUser(userId: string): Conversation[] {
  return queryAll<Conversation>(
    'SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC',
    userId,
  );
}

/** The shop's inbox — every thread, unanswered first. */
export function allConversations(): (Conversation & { customer_name: string | null; customer_phone: string | null })[] {
  return queryAll(
    `SELECT c.*, u.name AS customer_name, u.phone AS customer_phone
     FROM conversations c
     LEFT JOIN users u ON u.id = c.user_id
     ORDER BY (c.business_unread > 0) DESC, c.updated_at DESC`,
  );
}

export function messagesIn(conversationId: string): ThreadMessage[] {
  return queryAll<Message>(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, id ASC',
    conversationId,
  ).map(hydrate);
}

export function unreadFor(userId: string): number {
  const row = queryOne<{ n: number }>(
    'SELECT COALESCE(SUM(customer_unread), 0) AS n FROM conversations WHERE user_id = ?',
    userId,
  );
  return row?.n ?? 0;
}

export function staffUnread(): number {
  const row = queryOne<{ n: number }>('SELECT COALESCE(SUM(business_unread), 0) AS n FROM conversations');
  return row?.n ?? 0;
}

export function markRead(conversationId: string, reader: Author): void {
  const column = reader === 'customer' ? 'customer_unread' : 'business_unread';
  db.prepare(`UPDATE conversations SET ${column} = 0 WHERE id = ?`).run(conversationId);
}

/* ── Writes ──────────────────────────────────────────────────────────────── */

export function openConversation(input: {
  reference: string;
  userId: string | null;
  subject: string;
}): Conversation {
  const existing = conversationByReference(input.reference);
  if (existing) return existing;

  const id = uid('cnv');
  const at = nowIso();
  db.prepare(
    `INSERT INTO conversations
       (id, reference, user_id, subject, status, created_at, updated_at, last_author, customer_unread, business_unread)
     VALUES (?, ?, ?, ?, 'open', ?, ?, 'customer', 0, 0)`,
  ).run(id, input.reference, input.userId, input.subject, at, at);

  return queryOne<Conversation>('SELECT * FROM conversations WHERE id = ?', id)!;
}

export function appendMessage(input: {
  conversationId: string;
  author: Author;
  authorName: string | null;
  body: string;
  kind?: 'text' | 'cart';
  lines?: EnquiryLine[] | null;
}): ThreadMessage {
  const id = uid('msg');
  const at = nowIso();

  db.prepare(
    `INSERT INTO messages (id, conversation_id, author, author_name, kind, body, payload, created_at, delivery)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}')`,
  ).run(
    id,
    input.conversationId,
    input.author,
    input.authorName,
    input.kind ?? 'text',
    input.body,
    input.lines ? JSON.stringify(input.lines) : null,
    at,
  );

  /* The unread counter belongs to the other side of the thread. */
  const bump = input.author === 'customer' ? 'business_unread' : 'customer_unread';
  const status = input.author === 'business' ? 'answered' : 'open';
  db.prepare(
    `UPDATE conversations
     SET updated_at = ?, last_author = ?, status = ?, ${bump} = ${bump} + 1
     WHERE id = ?`,
  ).run(at, input.author, status, input.conversationId);

  return hydrate(queryOne<Message>('SELECT * FROM messages WHERE id = ?', id)!);
}

/* ── Mirroring ───────────────────────────────────────────────────────────── */

/** Push a thread message out over every configured channel. Never throws. */
export async function mirrorMessage(
  conversation: Conversation,
  message: ThreadMessage,
  recipient: { phone?: string | null; email?: string | null },
): Promise<void> {
  const brand = BRAND();
  const receipt: Record<string, unknown> = {};
  const threadUrl =
    message.author === 'customer'
      ? `${SITE()}/studio/${conversation.reference}`
      : `${SITE()}/account/messages/${conversation.reference}`;

  const heading =
    message.author === 'customer'
      ? `New message on ${conversation.reference} — ${conversation.subject}`
      : `${brand} replied to ${conversation.reference}`;

  const text = [heading, '', message.body, '', `Continue the conversation: ${threadUrl}`].join('\n');

  try {
    if (message.author === 'customer') {
      const sales = process.env.EMAIL_TO_SALES;
      if (sales) {
        receipt.email = await sendEmail({
          to: sales,
          subject: heading,
          text,
          replyTo: recipient.email ?? undefined,
        });
      }
      const notify = (process.env.WHATSAPP_NOTIFY_NUMBER || '').replace(/\D/g, '');
      if (isWhatsAppConfigured() && notify) {
        receipt.whatsapp = await sendWhatsAppText(notify, text);
      }
    } else {
      if (recipient.email) {
        receipt.email = await sendEmail({ to: recipient.email, subject: heading, text });
      }
      if (isWhatsAppConfigured() && recipient.phone) {
        receipt.whatsapp = await sendWhatsAppText(recipient.phone.replace(/\D/g, ''), text);
      }
    }
  } catch (err) {
    receipt.error = (err as Error).message;
  }

  db.prepare('UPDATE messages SET delivery = ? WHERE id = ?').run(JSON.stringify(receipt), message.id);
}

export function participantOf(conversation: Conversation): { phone: string | null; email: string | null; name: string | null } {
  if (!conversation.user_id) return { phone: null, email: null, name: null };
  const user = queryOne<{ phone: string; email: string | null; name: string | null }>(
    'SELECT phone, email, name FROM users WHERE id = ?',
    conversation.user_id,
  );
  return { phone: user?.phone ?? null, email: user?.email ?? null, name: user?.name ?? null };
}

/** "3 styles" / "Ashdown cap-toe oxford" — what the thread is listed as. */
export function subjectFor(lines: EnquiryLine[]): string {
  if (lines.length === 1) return `${lines[0].style_name} — ${lines[0].color_name}`;
  return `${lines.length} styles`;
}

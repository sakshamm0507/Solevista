import { db, nowIso, queryAll, queryOne, uid } from './db.ts';
import { sendEmail } from './email.ts';
import { sendWhatsAppText, isWhatsAppConfigured } from './whatsapp.ts';
import { composeEnquiryText, enquiryTotal, type EnquiryContact, type EnquiryLine } from './enquiry-message.ts';

export interface StoredEnquiry {
  id: string;
  reference: string;
  user_id: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  channel: string;
  message: string | null;
  status: string;
  created_at: string;
  delivery: string;
  conversation_id: string | null;
}

export interface EnquiryItemRow {
  id: string;
  enquiry_id: string;
  sku: string;
  style_name: string;
  color_name: string;
  size_uk: string | null;
  width: string | null;
  pairs: number;
  price: number;
  currency: string;
}

export function createEnquiry(input: {
  reference: string;
  userId: string | null;
  contact: EnquiryContact;
  lines: EnquiryLine[];
  channel: 'whatsapp' | 'email' | 'both';
  conversationId?: string | null;
}): StoredEnquiry {
  const id = uid('enq');
  const created = nowIso();

  db.prepare(
    `INSERT INTO enquiries (id, reference, user_id, name, phone, email, channel, message, status, created_at, delivery, conversation_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, '{}', ?)`,
  ).run(
    id,
    input.reference,
    input.userId,
    input.contact.name ?? null,
    input.contact.phone ?? null,
    input.contact.email ?? null,
    input.channel,
    input.contact.message ?? null,
    created,
    input.conversationId ?? null,
  );

  const insertItem = db.prepare(
    `INSERT INTO enquiry_items (id, enquiry_id, sku, style_name, color_name, size_uk, width, pairs, price, currency)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const l of input.lines) {
    insertItem.run(
      uid('eit'), id, l.sku, l.style_name, l.color_name,
      l.size_uk, l.width, l.pairs, l.price, l.currency,
    );
  }

  return queryOne<StoredEnquiry>('SELECT * FROM enquiries WHERE id = ?', id)!;
}

/** Fan out to every configured channel. Never throws — a delivery failure is
    recorded on the enquiry, it does not lose the enquiry. */
export async function dispatchEnquiry(
  enquiry: StoredEnquiry,
  lines: EnquiryLine[],
  contact: EnquiryContact,
): Promise<Record<string, unknown>> {
  const brand = process.env.BRAND_NAME || 'Solevista';
  const body = composeEnquiryText(lines, contact, enquiry.reference, brand);
  const total = enquiryTotal(lines);
  const receipt: Record<string, unknown> = {};

  const site = process.env.SITE_URL || 'http://localhost:3000';
  const threadNote = enquiry.conversation_id
    ? `\nReply in the thread: ${site}/studio/${enquiry.reference}`
    : '\nNo account attached — reply to this email or on WhatsApp.';

  const salesText = [
    `New enquiry ${enquiry.reference}`,
    '',
    body,
    '',
    `Items: ${lines.length} · Total: ${new Intl.NumberFormat('en-GB', {
      style: 'currency', currency: total.currency, minimumFractionDigits: 0,
    }).format(total.minor / 100)}`,
    `Received: ${enquiry.created_at}`,
    threadNote,
  ].join('\n');

  const salesEmail = process.env.EMAIL_TO_SALES;
  if (salesEmail) {
    receipt.salesEmail = await sendEmail({
      to: salesEmail,
      subject: `Enquiry ${enquiry.reference} — ${lines.length} style${lines.length === 1 ? '' : 's'}`,
      text: salesText,
      replyTo: contact.email ?? undefined,
    });
  }

  if (contact.email) {
    receipt.customerEmail = await sendEmail({
      to: contact.email,
      subject: `${brand} — we have your enquiry (${enquiry.reference})`,
      text: [
        `Thank you — your enquiry is with us.`,
        '',
        body,
        '',
        `We reply to every enquiry within one working day.`,
        enquiry.conversation_id
          ? `Follow the reply here: ${site}/account/messages/${enquiry.reference}`
          : `Quote ${enquiry.reference} if you need to follow up.`,
      ].join('\n'),
    });
  }

  // Cloud API sends only engage when credentials exist; otherwise the customer's
  // own wa.me deep link (built on the client) is the delivery path.
  if (isWhatsAppConfigured()) {
    const salesWa = (process.env.WHATSAPP_NOTIFY_NUMBER || '').replace(/\D/g, '');
    if (salesWa) receipt.salesWhatsApp = await sendWhatsAppText(salesWa, salesText);
    if (contact.phone) {
      receipt.customerWhatsApp = await sendWhatsAppText(
        contact.phone.replace(/\D/g, ''),
        [`Thank you — ${brand} has your enquiry ${enquiry.reference}.`, '', body].join('\n'),
      );
    }
  }

  db.prepare('UPDATE enquiries SET delivery = ? WHERE id = ?').run(JSON.stringify(receipt), enquiry.id);
  return receipt;
}

export function enquiriesForUser(userId: string): (StoredEnquiry & { items: EnquiryItemRow[] })[] {
  const rows = queryAll<StoredEnquiry>(
    'SELECT * FROM enquiries WHERE user_id = ? ORDER BY created_at DESC',
    userId,
  );
  return rows.map((r) => ({
    ...r,
    items: queryAll<EnquiryItemRow>('SELECT * FROM enquiry_items WHERE enquiry_id = ?', r.id),
  }));
}

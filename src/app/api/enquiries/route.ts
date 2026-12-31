import { PRODUCTS } from '@/lib/catalog.ts';
import { appendMessage, markRead, openConversation, subjectFor } from '@/lib/conversations.ts';
import { createEnquiry, dispatchEnquiry } from '@/lib/enquiries.ts';
import { currentUser } from '@/lib/session.ts';
import type { EnquiryContact, EnquiryLine } from '@/lib/enquiry-message.ts';

interface Body {
  reference?: string;
  channel?: 'whatsapp' | 'email' | 'both';
  contact?: EnquiryContact;
  lines?: EnquiryLine[];
}

export async function POST(req: Request) {
  /* Sending is account-only. The DM goes from the customer's own verified
     WhatsApp number — the same one that received their sign-in code — so there
     is no anonymous path to the shop's inbox. */
  const user = await currentUser();
  if (!user) {
    return Response.json(
      { ok: false, error: 'Sign in to send your cart.', needsAuth: true },
      { status: 401 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as Body;

  const reference = (body.reference ?? '').trim();
  if (!/^SV-[A-Z0-9]{4,10}$/.test(reference)) {
    return Response.json({ ok: false, error: 'Bad reference.' }, { status: 400 });
  }
  if (!body.lines?.length) {
    return Response.json({ ok: false, error: 'The enquiry is empty.' }, { status: 400 });
  }
  if (body.lines.length > 40) {
    return Response.json({ ok: false, error: 'Too many styles in one enquiry.' }, { status: 400 });
  }

  /* Never trust the client for price or product identity — rebuild every line
     from the catalog and keep only the customer's own selections. */
  const lines: EnquiryLine[] = [];
  for (const raw of body.lines) {
    const product = PRODUCTS.find((p) => p.sku === raw.sku);
    if (!product) continue;
    const availableColors = product.color_name.split(',').map((color) => color.trim());
    const selectedColor = typeof raw.color_name === 'string' && availableColors.includes(raw.color_name)
      ? raw.color_name
      : availableColors.length === 1 ? availableColors[0] : '';
    const width = product.width_fittings.includes(raw.width as never) ? raw.width : null;
    const sizeExists =
      typeof raw.size_uk === 'string' &&
      product.sizes.some((s) => s.size_uk === raw.size_uk && (!width || s.width === width));
    lines.push({
      sku: product.sku,
      slug: product.slug,
      style_name: product.style_name,
      color_name: selectedColor,
      size_uk: sizeExists ? raw.size_uk! : null,
      width,
      pairs: Math.min(9, Math.max(1, Math.trunc(Number(raw.pairs) || 1))),
      price: product.price,
      currency: product.currency,
    });
  }
  if (!lines.length) {
    return Response.json({ ok: false, error: 'No recognisable styles in the enquiry.' }, { status: 400 });
  }

  const rawContact = body.contact ?? {};
  const email = (rawContact.email ?? '').trim();

  /* Identity comes from the verified account, never from the request body.
     Only the free-text note is the customer's to supply. */
  const contact: EnquiryContact = {
    name: user.name || (rawContact.name ?? '').trim().slice(0, 120) || null,
    phone: `+${user.phone}`,
    email: user.email ?? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null),
    message: (rawContact.message ?? '').trim().slice(0, 2000) || null,
  };

  const channel = body.channel === 'email' ? 'email' : 'whatsapp';

  /* Every send opens a thread: the cart is the opening message and the shop
     replies in the same place. */
  const conversation = openConversation({
    reference,
    userId: user.id,
    subject: subjectFor(lines),
  });

  const enquiry = createEnquiry({
    reference,
    userId: user.id,
    contact,
    lines,
    channel,
    conversationId: conversation.id,
  });

  {
    appendMessage({
      conversationId: conversation.id,
      author: 'customer',
      authorName: contact.name ?? null,
      kind: 'cart',
      body: contact.message?.trim() || 'Sent my cart. Please confirm availability and delivery.',
      lines,
    });
    // Not mirrored here: dispatchEnquiry below already sends the itemised
    // notification. Mirroring would double every opening message.
    markRead(conversation.id, 'customer');
  }

  /* Delivery failures are recorded on the enquiry; they never lose it. */
  const delivery = await dispatchEnquiry(enquiry, lines, contact).catch((err: Error) => ({
    error: err.message,
  }));

  return Response.json({
    ok: true,
    reference: enquiry.reference,
    conversation: conversation.reference,
    delivery,
  });
}

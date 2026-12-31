/* Shared by client and server. The client composes the identical text so the
   wa.me link can open synchronously inside the click handler — waiting on the
   POST first would get the window blocked by the popup blocker. */

export interface EnquiryLine {
  sku: string;
  slug: string;
  style_name: string;
  color_name: string;
  size_uk: string | null;
  width: string | null;
  pairs: number;
  price: number;
  currency: string;
}

export interface EnquiryContact {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
}

/** Short, human-quotable reference. Generated client-side so the deep link and
    the stored record carry the same code. */
export function newReference(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no I, L, O, 0, 1
  const bytes =
    typeof crypto !== 'undefined' && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint8Array(5))
      : Uint8Array.from({ length: 5 }, () => Math.floor(Math.random() * 256));
  return `SV-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`;
}

export function composeEnquiryText(
  lines: EnquiryLine[],
  contact: EnquiryContact,
  reference: string,
  brand = 'Solevista',
): string {
  const out: string[] = [`Hello ${brand},`, '', `I am ${contact.name?.trim() || 'a customer'}.`, `I am enquiring about these articles (reference ${reference}):`, ''];

  for (const l of lines) {
    out.push(`Article: ${l.sku} — ${l.style_name}${l.color_name ? ` (${l.color_name})` : ''}`);
    out.push(`Size: ${l.size_uk ? `UK ${l.size_uk}` : 'to confirm'}`);
    out.push(`Quantity: ${l.pairs} ${l.pairs === 1 ? 'pair' : 'pairs'}`);
    out.push('');
  }

  const who = [
    contact.phone ? `Phone: ${contact.phone}` : null,
    contact.email ? `Email: ${contact.email}` : null,
  ].filter((v): v is string => v !== null);
  if (who.length) out.push(...who, '');

  if (contact.message?.trim()) out.push(`Note: ${contact.message.trim()}`, '');

  out.push('Please confirm availability and delivery.');
  return out.join('\n');
}

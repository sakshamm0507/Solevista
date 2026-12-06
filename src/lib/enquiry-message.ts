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

const MAX_LINES_IN_MESSAGE = 12;

function money(minor: number, currency: string): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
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
  const shown = lines.slice(0, MAX_LINES_IN_MESSAGE);
  const out: string[] = [`Hello ${brand} — enquiry ${reference}`, ''];

  for (const l of shown) {
    out.push(`${l.pairs} × ${l.style_name} — ${l.color_name}`);
    const spec = [
      l.size_uk ? `UK ${l.size_uk}` : 'size to confirm',
      l.width ? `width ${l.width}` : null,
      money(l.price, l.currency),
      l.sku,
    ].filter((v): v is string => v !== null);
    out.push(`   ${spec.join(' · ')}`);
    out.push('');
  }

  if (lines.length > shown.length) {
    out.push(`…and ${lines.length - shown.length} more styles.`, '');
  }

  const who = [
    contact.name ? `Name: ${contact.name}` : null,
    contact.phone ? `Phone: ${contact.phone}` : null,
    contact.email ? `Email: ${contact.email}` : null,
  ].filter((v): v is string => v !== null);
  if (who.length) out.push(...who, '');

  if (contact.message?.trim()) out.push(`Note: ${contact.message.trim()}`, '');

  out.push('Please confirm availability and delivery.');
  return out.join('\n');
}

export function enquiryTotal(lines: EnquiryLine[]): { minor: number; currency: string } {
  return {
    minor: lines.reduce((sum, l) => sum + l.price * l.pairs, 0),
    currency: lines[0]?.currency ?? 'INR',
  };
}

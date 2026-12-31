/* Shared by client and server — no Node-only imports. */

export function businessNumber(): string {
  return (process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER || '917007271093').replace(/\D/g, '');
}

/** Deep link into the sender's own WhatsApp, pre-addressed and pre-written. */
export function buildWaLink(text: string, to: string = businessNumber()): string {
  const target = to.replace(/\D/g, '');
  return target
    ? `https://wa.me/${target}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

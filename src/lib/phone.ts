/* E.164 normalisation. Stored and compared as digits only, no '+'. */

export interface NormalisedPhone { e164: string; display: string }

const DEFAULT_CC = process.env.DEFAULT_COUNTRY_CODE ?? '91';

export function normalisePhone(raw: string): NormalisedPhone | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d+]/g, '');

  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`;
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.length <= 10) digits = DEFAULT_CC + digits.replace(/^0+/, '');

  if (!/^\d{8,15}$/.test(digits)) return null;
  return { e164: digits, display: `+${digits}` };
}

/** +91 98765 43210 → +91 ••••• 43210 */
export function maskPhone(e164: string): string {
  if (e164.length < 6) return `+${e164}`;
  return `+${e164.slice(0, 2)} ${'•'.repeat(Math.max(0, e164.length - 6))} ${e164.slice(-4)}`;
}

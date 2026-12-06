/* ============================================================================
   WhatsApp adapter.

   Two independent paths, deliberately:

   1. wa.me deep link — always available, needs nothing. The customer's own
      WhatsApp opens with the enquiry pre-written and addressed to the shop.
      This is the path that works today.

   2. Cloud API server send — engages automatically the moment
      WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN are present in the
      environment. Login codes and enquiry notifications are then delivered
      server-side without the customer doing anything.

   With no credentials set, every send resolves to a console delivery so the
   whole flow — including login — is exercisable locally.

   Meta's 24-hour rule: free-form text may only be sent inside an open customer
   service window. Outside it, only an approved template will deliver. Login
   codes therefore always go out as an authentication template.
   ========================================================================= */

const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';

export interface SendResult {
  ok: boolean;
  transport: 'cloud_api' | 'console';
  id?: string;
  error?: string;
  /** Meta's numeric code, so callers and the doctor script can act on it. */
  code?: number;
  subcode?: number;
  details?: string;
}

interface GraphError {
  message: string;
  code?: number;
  error_subcode?: number;
  error_data?: { details?: string };
}

/* Meta error codes worth naming, because the raw message is rarely enough. */
export const WA_HINTS: Record<number, string> = {
  190: 'Access token is invalid or expired. Generate a new one (a System User token does not expire).',
  131030: 'Recipient is not in your allowed list. With a test number you must add and verify each recipient first.',
  132000: 'Parameter count mismatch — your template expects a different number of variables, or you sent a button component to a template with no button. Try WHATSAPP_OTP_TEMPLATE_BUTTON="none".',
  132001: 'Template name or language does not exist. Run `npm run whatsapp:templates` and copy the exact name and language code.',
  132005: 'A parameter is too long, or contains a newline or tab. Template variables must be single-line.',
  132012: 'Parameter format mismatch — check the template body against what you are sending.',
  131047: 'Outside the 24-hour customer service window. Business-initiated messages need an approved template.',
  131026: 'Undeliverable — the number may not have WhatsApp, or is on a device that cannot receive it.',
  133010: 'The sender number is not registered with the Cloud API yet.',
  100: 'Malformed request or a field the API does not recognise. Check WHATSAPP_PHONE_NUMBER_ID.',
};

export function explain(result: SendResult): string {
  const hint = result.code ? WA_HINTS[result.code] : undefined;
  return [result.error, hint && `→ ${hint}`].filter(Boolean).join('\n  ');
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN);
}

export { businessNumber, buildWaLink } from './wa-link.ts';

async function post(body: unknown): Promise<SendResult> {
  const id = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const token = process.env.WHATSAPP_ACCESS_TOKEN!;
  try {
    const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...(body as object) }),
    });
    /* Graph answers some auth failures with an HTML error page, not JSON. */
    const raw = await res.text();
    let json: { messages?: { id: string }[]; error?: GraphError } = {};
    try {
      json = JSON.parse(raw) as typeof json;
    } catch {
      json = { error: { message: `HTTP ${res.status} — non-JSON response from Graph`, code: 190 } };
    }
    if (!res.ok) {
      const err = json.error;
      const result: SendResult = {
        ok: false,
        transport: 'cloud_api',
        error: err?.message ?? `HTTP ${res.status}`,
        code: err?.code,
        subcode: err?.error_subcode,
        details: err?.error_data?.details,
      };
      console.error(`WhatsApp send failed [${result.code ?? res.status}]: ${explain(result)}`);
      return result;
    }
    return { ok: true, transport: 'cloud_api', id: json.messages?.[0]?.id };
  } catch (err) {
    return { ok: false, transport: 'cloud_api', error: (err as Error).message };
  }
}

function consoleDeliver(to: string, label: string, body: string): SendResult {
  console.info(
    ['', '┌─ WhatsApp (console delivery — Cloud API not configured)',
     `│  to:  +${to}`,
     `│  as:  ${label}`,
     ...body.split('\n').map((l) => `│  ${l}`),
     '└─', ''].join('\n'),
  );
  return { ok: true, transport: 'console' };
}

export async function sendWhatsAppText(to: string, body: string): Promise<SendResult> {
  const target = to.replace(/\D/g, '');
  if (!target) return { ok: false, transport: 'console', error: 'no recipient' };
  if (!isWhatsAppConfigured()) return consoleDeliver(target, 'free-form text', body);
  return post({ to: target, type: 'text', text: { preview_url: false, body } });
}

/** 'copy_code' | 'one_tap' both need the button component; 'none' must omit it. */
export function otpTemplateHasButton(): boolean {
  return (process.env.WHATSAPP_OTP_TEMPLATE_BUTTON || 'copy_code') !== 'none';
}

export async function sendWhatsAppTemplate(
  to: string,
  template: string,
  language: string,
  bodyParams: string[],
  buttonParam?: string,
): Promise<SendResult> {
  const target = to.replace(/\D/g, '');
  if (!target) return { ok: false, transport: 'console', error: 'no recipient' };
  if (!isWhatsAppConfigured()) {
    return consoleDeliver(target, `template "${template}"`, bodyParams.join(' · '));
  }

  const components: unknown[] = [
    { type: 'body', parameters: bodyParams.map((text) => ({ type: 'text', text })) },
  ];
  if (buttonParam) {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: buttonParam }],
    });
  }

  return post({
    to: target,
    type: 'template',
    template: { name: template, language: { code: language }, components },
  });
}

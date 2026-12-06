/* WhatsApp Cloud API doctor.

   Validates the credentials, lists the templates Meta has actually approved,
   and optionally sends a real login code — so a misconfiguration gets named
   instead of guessed at.

     npm run whatsapp:doctor
     npm run whatsapp:doctor -- +917007271093     # also sends a real code
*/

import { WA_HINTS } from '../src/lib/whatsapp.ts';

const API = process.env.WHATSAPP_API_VERSION || 'v21.0';
const TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || '';
const PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
const WABA_ID = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '';
const TEMPLATE = process.env.WHATSAPP_OTP_TEMPLATE || 'login_code';
const LANG = process.env.WHATSAPP_OTP_TEMPLATE_LANG || 'en_US';
const BUTTON = process.env.WHATSAPP_OTP_TEMPLATE_BUTTON || 'copy_code';

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

const ok = (m: string) => console.log(`  ${GREEN}ok${RESET}   ${m}`);
const bad = (m: string) => console.log(`  ${RED}FAIL${RESET} ${m}`);
const info = (m: string) => console.log(`       ${m}`);
const head = (m: string) => console.log(`\n${m}\n${'-'.repeat(m.length)}`);

interface GraphError { message: string; code?: number; error_subcode?: number }

async function graph<T>(path: string): Promise<{ data?: T; error?: GraphError }> {
  try {
    const res = await fetch(`https://graph.facebook.com/${API}/${path}`, {
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
    /* Graph answers some auth failures with an HTML error page, not JSON. */
    const raw = await res.text();
    let json: (T & { error?: GraphError }) | null = null;
    try {
      json = JSON.parse(raw) as T & { error?: GraphError };
    } catch {
      return {
        error: {
          message: `HTTP ${res.status} — Graph returned a non-JSON body, which usually means a malformed token or phone number id.`,
          code: res.status === 400 ? 190 : undefined,
        },
      };
    }
    if (!res.ok) return { error: json.error ?? { message: `HTTP ${res.status}` } };
    return { data: json };
  } catch (err) {
    return { error: { message: (err as Error).message } };
  }
}

function hint(code?: number) {
  if (code && WA_HINTS[code]) info(`why: ${WA_HINTS[code]}`);
}

let fatal = false;

/* -- 1. Environment ------------------------------------------------------- */
head('1. Environment');
const checks: [string, string, boolean][] = [
  ['WHATSAPP_ACCESS_TOKEN', TOKEN, true],
  ['WHATSAPP_PHONE_NUMBER_ID', PHONE_ID, true],
  ['WHATSAPP_BUSINESS_ACCOUNT_ID', WABA_ID, false],
];
for (const [name, value, required] of checks) {
  if (value) {
    ok(`${name} set${name.endsWith('TOKEN') ? ` (${value.length} chars)` : ` — ${value}`}`);
  } else if (required) {
    bad(`${name} is missing`);
    fatal = true;
  } else {
    info(`${name} not set — template listing will be skipped`);
  }
}
info(`template "${TEMPLATE}" · language "${LANG}" · button "${BUTTON}"`);

if (fatal) {
  console.log('\nAdd the missing values to .env.local, then run this again.\n');
  process.exit(1);
}

/* -- 2. Token and sender number ------------------------------------------- */
head('2. Token and sender number');
const number = await graph<{
  display_phone_number?: string;
  verified_name?: string;
  quality_rating?: string;
  code_verification_status?: string;
  platform_type?: string;
}>(
  `${PHONE_ID}?fields=display_phone_number,verified_name,quality_rating,` +
    `code_verification_status,platform_type`,
);

if (number.error) {
  bad(`cannot read the sender number: ${number.error.message}`);
  hint(number.error.code);
  fatal = true;
} else {
  ok(`token works — sending as ${number.data?.verified_name ?? 'unnamed'} (${number.data?.display_phone_number})`);
  info(`quality: ${number.data?.quality_rating ?? 'unknown'} · verification: ${number.data?.code_verification_status ?? 'unknown'}`);
  if (number.data?.platform_type) info(`platform: ${number.data.platform_type}`);
}

/* -- 3. Approved templates ------------------------------------------------ */
let templateFound = false;
if (WABA_ID && !fatal) {
  head('3. Approved templates');
  const list = await graph<{
    data?: {
      name: string;
      language: string;
      status: string;
      category: string;
      components?: { type: string; buttons?: unknown[] }[];
    }[];
  }>(`${WABA_ID}/message_templates?limit=100&fields=name,language,status,category,components`);

  if (list.error) {
    bad(`cannot list templates: ${list.error.message}`);
    hint(list.error.code);
  } else {
    const templates = list.data?.data ?? [];
    if (!templates.length) bad('no templates exist yet on this WhatsApp Business Account');

    for (const t of templates) {
      const buttons = t.components?.find((c) => c.type === 'BUTTONS')?.buttons?.length ?? 0;
      const line = `${t.name} · ${t.language} · ${t.category} · ${t.status} · ${buttons} button(s)`;

      if (t.name !== TEMPLATE || t.language !== LANG) {
        info(line);
        continue;
      }

      templateFound = true;
      if (t.status !== 'APPROVED') bad(`${line}   <-- configured, but NOT approved`);
      else if (t.category !== 'AUTHENTICATION') bad(`${line}   <-- configured, but not an AUTHENTICATION template`);
      else ok(`${line}   <-- this is the one we use`);

      const wantsButton = BUTTON !== 'none';
      if (wantsButton && buttons === 0) {
        bad('template has no button but WHATSAPP_OTP_TEMPLATE_BUTTON is not "none" — sends fail with code 132000');
        info('fix: set WHATSAPP_OTP_TEMPLATE_BUTTON="none" in .env.local');
        fatal = true;
      }
      if (!wantsButton && buttons > 0) {
        bad('template has a button but WHATSAPP_OTP_TEMPLATE_BUTTON="none" — the code will not be tappable');
        info('fix: set WHATSAPP_OTP_TEMPLATE_BUTTON="copy_code"');
      }
    }

    if (!templateFound) {
      bad(`no template named "${TEMPLATE}" in language "${LANG}"`);
      info('fix: copy an exact name and language from the list above into WHATSAPP_OTP_TEMPLATE / _LANG');
      fatal = true;
    }
  }
}

/* -- 4. Live send --------------------------------------------------------- */
const target = process.argv.slice(2).find((a) => /^\+?\d[\d\s-]{7,}$/.test(a));

head('4. Live send');
if (!target) {
  info('skipped — pass a number to actually send:  npm run whatsapp:doctor -- +917007271093');
} else if (fatal) {
  info('skipped — fix the failures above first');
} else {
  const to = target.replace(/\D/g, '');
  const code = String(Math.floor(100000 + Math.random() * 900000));

  const components: unknown[] = [{ type: 'body', parameters: [{ type: 'text', text: code }] }];
  if (BUTTON !== 'none') {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: code }],
    });
  }

  const res = await fetch(`https://graph.facebook.com/${API}/${PHONE_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: { name: TEMPLATE, language: { code: LANG }, components },
    }),
  });
  const raw = await res.text();
  let json: { messages?: { id: string }[]; error?: GraphError } = {};
  try { json = JSON.parse(raw) as typeof json; } catch { json = { error: { message: raw.slice(0, 200) } }; }

  if (res.ok) {
    ok(`sent code ${code} to +${to} — message id ${json.messages?.[0]?.id}`);
    info('check that phone; if nothing arrives in a minute the number is not on the allowed recipient list');
  } else {
    bad(`send failed: ${json.error?.message}`);
    hint(json.error?.code);
    fatal = true;
  }
}

console.log(
  fatal
    ? `\n${RED}Not ready.${RESET} Fix the items marked FAIL above.\n`
    : `\n${GREEN}Ready.${RESET} OTP over WhatsApp will work with these settings.\n`,
);
process.exit(fatal ? 1 : 0);

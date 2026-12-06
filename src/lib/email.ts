/* Email adapter. Resend's free tier over plain fetch — no SDK dependency.
   Unconfigured, it delivers to the console so the flow still completes. */

export interface EmailResult {
  ok: boolean;
  transport: 'resend' | 'console';
  id?: string;
  error?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<EmailResult> {
  if (!opts.to) return { ok: false, transport: 'console', error: 'no recipient' };

  if (!isEmailConfigured()) {
    console.info(
      ['', '┌─ Email (console delivery — RESEND_API_KEY not set)',
       `│  to:      ${opts.to}`,
       `│  subject: ${opts.subject}`,
       '│',
       ...opts.text.split('\n').map((l) => `│  ${l}`),
       '└─', ''].join('\n'),
    );
    return { ok: true, transport: 'console' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [opts.to],
        subject: opts.subject,
        text: opts.text,
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
    });
    const json = (await res.json()) as { id?: string; message?: string };
    if (!res.ok) return { ok: false, transport: 'resend', error: json.message ?? `HTTP ${res.status}` };
    return { ok: true, transport: 'resend', id: json.id };
  } catch (err) {
    return { ok: false, transport: 'resend', error: (err as Error).message };
  }
}

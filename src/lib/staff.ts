import type { User } from './session.ts';

/* Who can read the shop's inbox and reply as the business.

   A comma-separated list of E.164 numbers in ADMIN_PHONES. Those accounts sign
   in through the same WhatsApp one-time code as everybody else — there is no
   second password to leak, and no separate admin user table. */

export function staffPhones(): string[] {
  return (process.env.ADMIN_PHONES || '')
    .split(',')
    .map((p) => p.replace(/\D/g, ''))
    .filter(Boolean);
}

export function isStaff(user: Pick<User, 'phone'> | null | undefined): boolean {
  if (!user) return false;
  return staffPhones().includes(user.phone);
}

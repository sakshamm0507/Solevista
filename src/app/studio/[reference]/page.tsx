import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { Thread } from '@/components/Thread.tsx';
import { conversationByReference, markRead, messagesIn, participantOf } from '@/lib/conversations.ts';
import { currentUser } from '@/lib/session.ts';
import { isStaff } from '@/lib/staff.ts';
import { maskPhone } from '@/lib/phone.ts';
import styles from '../../account/account.module.css';

export const metadata: Metadata = { title: 'Conversation · Studio', robots: { index: false } };
export const dynamic = 'force-dynamic';

const BRAND = process.env.BRAND_NAME || 'Solevista';

export default async function StudioThreadPage({
  params,
}: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await currentUser();
  if (!user) redirect('/studio');
  if (!isStaff(user)) redirect('/studio');

  const conversation = conversationByReference(reference);
  if (!conversation) notFound();

  const messages = messagesIn(conversation.id);
  markRead(conversation.id, 'business');
  const customer = participantOf(conversation);
  const who = customer.name || 'the customer';

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb
          trail={[
            { href: '/', label: 'Home' },
            { href: '/studio', label: 'Studio' },
            { label: conversation.reference },
          ]}
        />
        <h1 className="t-display-2">{conversation.subject}</h1>
        <p className={`t-spec ${styles.intro}`}>
          {conversation.reference} · {customer.name || 'Unnamed'}
          {customer.phone && ` · ${maskPhone(customer.phone)}`}
          {customer.email && ` · ${customer.email}`}
        </p>
        {customer.phone && (
          <p className={`t-spec ${styles.intro}`}>
            <Link
              href={`https://wa.me/${customer.phone}`}
              target="_blank"
              rel="noreferrer"
              className={styles.link}
            >
              Open this customer on WhatsApp
            </Link>
          </p>
        )}
      </header>

      <div className={styles.threadBlock}>
        <Thread
          conversation={conversation}
          initialMessages={messages}
          you="business"
          brand={BRAND}
          counterpartName={who}
        />
      </div>
    </div>
  );
}

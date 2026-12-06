import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { Thread } from '@/components/Thread.tsx';
import { conversationByReference, markRead, messagesIn } from '@/lib/conversations.ts';
import { currentUser } from '@/lib/session.ts';
import styles from '../../account.module.css';

export const metadata: Metadata = { title: 'Conversation', robots: { index: false } };
export const dynamic = 'force-dynamic';

const BRAND = process.env.BRAND_NAME || 'Solevista';

export default async function CustomerThreadPage({
  params,
}: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await currentUser();
  if (!user) redirect('/account/messages');

  const conversation = conversationByReference(reference);
  if (!conversation || conversation.user_id !== user.id) notFound();

  const messages = messagesIn(conversation.id);
  markRead(conversation.id, 'customer');

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb
          trail={[
            { href: '/', label: 'Home' },
            { href: '/account', label: 'Account' },
            { href: '/account/messages', label: 'Messages' },
            { label: conversation.reference },
          ]}
        />
        <h1 className="t-display-2">{conversation.subject}</h1>
        <p className={`t-spec ${styles.intro}`}>
          {conversation.reference} · opened{' '}
          <time dateTime={conversation.created_at} suppressHydrationWarning>
            {new Date(conversation.created_at).toLocaleDateString('en-GB', {
              day: 'numeric', month: 'long', year: 'numeric',
            })}
          </time>
        </p>
      </header>

      <div className={styles.threadBlock}>
        <Thread
          conversation={conversation}
          initialMessages={messages}
          you="customer"
          brand={BRAND}
          counterpartName={BRAND}
        />
      </div>
    </div>
  );
}

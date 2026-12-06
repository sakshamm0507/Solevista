import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { ConversationList } from '@/components/ConversationList.tsx';
import { EmptyState } from '@/components/EmptyState.tsx';
import { SignIn } from '@/components/SignIn.tsx';
import { conversationsForUser } from '@/lib/conversations.ts';
import { currentUser } from '@/lib/session.ts';
import styles from '../account.module.css';

export const metadata: Metadata = { title: 'Messages', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function MessagesPage() {
  const user = await currentUser();

  if (!user) {
    return (
      <div className="container">
        <header className={styles.header}>
          <Breadcrumb trail={[{ href: '/', label: 'Home' }, { href: '/account', label: 'Account' }, { label: 'Messages' }]} />
          <h1 className="t-display-2">Sign in to read your messages</h1>
          <p className={`t-body ${styles.intro}`}>
            Every cart you send opens a conversation with us. Sign in and it is here.
          </p>
        </header>
        <div className={styles.signInBlock}><SignIn redirectTo="/account/messages" /></div>
      </div>
    );
  }

  const conversations = conversationsForUser(user.id);

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { href: '/account', label: 'Account' }, { label: 'Messages' }]} />
        <h1 className="t-display-2">Messages</h1>
        <p className={`t-body ${styles.intro}`}>
          Every cart you send opens a conversation here. We reply within one working day, and
          you will get a WhatsApp and an email when we do.
        </p>
      </header>

      <div className={styles.listBlock}>
        {conversations.length === 0 ? (
          <EmptyState
            title="No conversations yet."
            body="Add a few styles to your cart and send it — the reply lands here."
            action={{ href: '/shoes', label: 'Browse the catalogue' }}
          />
        ) : (
          <ConversationList
            conversations={conversations}
            basePath="/account/messages"
            unreadKey="customer_unread"
          />
        )}
      </div>
    </div>
  );
}

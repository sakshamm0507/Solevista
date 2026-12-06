import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { ConversationList } from '@/components/ConversationList.tsx';
import { EmptyState } from '@/components/EmptyState.tsx';
import { SignIn } from '@/components/SignIn.tsx';
import { allConversations, staffUnread } from '@/lib/conversations.ts';
import { currentUser } from '@/lib/session.ts';
import { isStaff, staffPhones } from '@/lib/staff.ts';
import styles from '../account/account.module.css';

export const metadata: Metadata = { title: 'Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/* The shop's side. Same WhatsApp one-time-code sign-in as a customer; the only
   difference is whether the number is listed in ADMIN_PHONES. */
export default async function StudioPage() {
  const user = await currentUser();

  if (!user) {
    return (
      <div className="container">
        <header className={styles.header}>
          <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Studio' }]} />
          <h1 className="t-display-2">Studio</h1>
          <p className={`t-body ${styles.intro}`}>Sign in with a listed number to read the inbox.</p>
        </header>
        <div className={styles.signInBlock}><SignIn redirectTo="/studio" /></div>
      </div>
    );
  }

  if (!isStaff(user)) {
    return (
      <div className="container">
        <header className={styles.header}>
          <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Studio' }]} />
          <h1 className="t-display-2">Not your inbox</h1>
          <p className={`t-body ${styles.intro}`}>
            This number is not on the staff list.
            {staffPhones().length === 0 && (
              <> No staff numbers are configured yet — add yours to <code>ADMIN_PHONES</code> in
              {' '}<code>.env.local</code> and sign in again.</>
            )}
          </p>
        </header>
      </div>
    );
  }

  const conversations = allConversations();
  const waiting = staffUnread();

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Studio' }]} />
        <h1 className="t-display-2">Inbox</h1>
        <p className={`t-spec ${styles.intro}`}>
          {conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}
          {waiting > 0 && ` · ${waiting} awaiting a reply`}
        </p>
      </header>

      <div className={styles.listBlock}>
        {conversations.length === 0 ? (
          <EmptyState
            title="Nothing has come in yet."
            body="Carts sent by signed-in customers open a conversation here."
          />
        ) : (
          <ConversationList
            conversations={conversations}
            basePath="/studio"
            showCustomer
            unreadKey="business_unread"
          />
        )}
      </div>
    </div>
  );
}

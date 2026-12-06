import type { Metadata } from 'next';
import { AccountForm } from '@/components/AccountForm.tsx';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { EmptyState } from '@/components/EmptyState.tsx';
import Link from 'next/link';
import { SignIn } from '@/components/SignIn.tsx';
import { ConversationList } from '@/components/ConversationList.tsx';
import { conversationsForUser, unreadFor } from '@/lib/conversations.ts';
import { maskPhone } from '@/lib/phone.ts';
import { currentUser } from '@/lib/session.ts';
import { isStaff } from '@/lib/staff.ts';
import styles from './account.module.css';

export const metadata: Metadata = { title: 'Account', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await currentUser();

  if (!user) {
    return (
      <div className="container">
        <header className={styles.header}>
          <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Account' }]} />
          <h1 className="t-display-2">Sign in</h1>
          <p className={`t-body ${styles.intro}`}>
            An account keeps your size and width on file, pre-fills every cart you send, and
            gives you one place to read our replies and keep the conversation going.
          </p>
        </header>
        <div className={styles.signInBlock}>
          <SignIn />
        </div>
      </div>
    );
  }

  const conversations = conversationsForUser(user.id);
  const unread = unreadFor(user.id);
  const staff = isStaff(user);

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Account' }]} />
        <h1 className="t-display-2">{user.name || 'Your account'}</h1>
        <p className={`t-spec ${styles.intro}`}>Signed in as {maskPhone(user.phone)}</p>
      </header>

      <div className={styles.columns}>
        <section>
          <h2 className={`t-label ${styles.sectionHead}`}>Your details</h2>
          <AccountForm
            initial={{
              name: user.name ?? '',
              email: user.email ?? '',
              size_uk: user.size_uk != null ? String(user.size_uk) : '',
              width: user.width ?? '',
            }}
          />
        </section>

        <section>
          <h2 className={`t-label ${styles.sectionHead}`}>
            Messages{unread > 0 && ` — ${unread} unread`}
          </h2>
          {conversations.length === 0 ? (
            <EmptyState
              title="No conversations yet."
              body="Send a cart and it opens a conversation here. We reply within one working day, and you can keep talking in the same thread."
              action={{ href: '/shoes', label: 'Browse the catalogue' }}
            />
          ) : (
            <>
              <ConversationList
                conversations={conversations.slice(0, 6)}
                basePath="/account/messages"
                unreadKey="customer_unread"
              />
              {conversations.length > 6 && (
                <p className={styles.moreLink}>
                  <Link href="/account/messages" className={styles.link}>
                    All {conversations.length} conversations
                  </Link>
                </p>
              )}
            </>
          )}
          {staff && (
            <p className={styles.moreLink}>
              <Link href="/studio" className={styles.link}>Open the shop inbox</Link>
            </p>
          )}
        </section>
      </div>

      <p className={`t-spec ${styles.footNote}`}>
        We reply to every enquiry within one working day. If something is urgent,{' '}
        <Link href="/stockists" className={styles.link}>visit a stockist</Link>.
      </p>
    </div>
  );
}

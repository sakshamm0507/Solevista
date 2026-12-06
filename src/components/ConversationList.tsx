import Link from 'next/link';
import type { Conversation } from '@/lib/conversations.ts';
import styles from './ConversationList.module.css';

type Row = Conversation & { customer_name?: string | null; customer_phone?: string | null };

export function ConversationList({
  conversations, basePath, showCustomer = false, unreadKey,
}: {
  conversations: Row[];
  basePath: string;
  showCustomer?: boolean;
  unreadKey: 'customer_unread' | 'business_unread';
}) {
  return (
    <ul className={styles.list}>
      {conversations.map((c) => {
        const unread = c[unreadKey];
        return (
          <li key={c.id}>
            <Link href={`${basePath}/${c.reference}`} className={styles.row}>
              <span className={styles.main}>
                <span className={styles.top}>
                  <span className="t-product">{c.subject}</span>
                  {unread > 0 && (
                    <span className={styles.unread}>
                      {unread} new
                      <span className="visually-hidden"> {unread === 1 ? 'message' : 'messages'}</span>
                    </span>
                  )}
                </span>
                <span className={`t-spec ${styles.sub}`}>
                  {c.reference}
                  {showCustomer && ` · ${c.customer_name || 'Unnamed'}${c.customer_phone ? ` · +${c.customer_phone}` : ''}`}
                  {' · '}
                  {c.status === 'answered' ? 'Replied' : c.status === 'closed' ? 'Closed' : 'Awaiting reply'}
                </span>
              </span>
              <time className={`t-spec ${styles.when}`} dateTime={c.updated_at} suppressHydrationWarning>
                {new Date(c.updated_at).toLocaleDateString('en-GB', {
                  day: 'numeric', month: 'short', year: 'numeric',
                })}
              </time>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

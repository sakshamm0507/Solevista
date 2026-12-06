import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { CartComposer } from '@/components/CartComposer.tsx';
import styles from '../collection.module.css';

const BRAND = process.env.BRAND_NAME || 'Solevista';

export const metadata: Metadata = {
  title: 'Cart',
  description: 'Send your cart to us. No payment is taken — we confirm fit and availability first.',
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Cart' }]} />
        <h1 className="t-display-2">Your cart</h1>
        <p className={`t-body ${styles.intro}`}>
          Nothing is charged here. Sending the cart opens a conversation with {BRAND} — we
          confirm the size, the width and the delivery date before any money changes hands.
        </p>
      </header>

      <div className={styles.cartBlock}>
        <CartComposer brand={BRAND} layout="page" />
      </div>
    </div>
  );
}

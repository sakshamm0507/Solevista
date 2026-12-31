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
          Choose your footwear and quantity, then proceed to WhatsApp or email. Your message
          opens ready to review and send to {BRAND}.
        </p>
      </header>

      <div className={styles.cartBlock}>
        <CartComposer brand={BRAND} salesEmail={process.env.EMAIL_TO_SALES || 'solevista@gmail.com'} layout="page" />
      </div>
    </div>
  );
}

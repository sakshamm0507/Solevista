import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { SOURCE } from '@/lib/catalog.ts';
import styles from '../editorial.module.css';
import list from './stockists.module.css';

export const metadata: Metadata = {
  title: 'Stockists',
  description: 'Ask Solevista about in-person shopping options.',
};

const STOCKISTS = [
  { city: 'London', name: 'Trumper & Vane', address: '14 Bury Street, St James’s, SW1Y 6AL', note: 'Full range, all four lasts in D, E and F.' },
  { city: 'Edinburgh', name: 'Kirkgate Shoes', address: '9 Thistle Street, EH2 1DF', note: 'Oxfords and boots. Cordovan by request.' },
  { city: 'Mumbai', name: 'Fort & Last', address: 'Ground Floor, Ballard Estate, 400001', note: 'Loafers and derbies. Sizing appointments on Saturdays.' },
  { city: 'New Delhi', name: 'Hauz Khas Shoemakers', address: '22 Aurobindo Marg, 110016', note: 'Boots and derbies. In-house resoling.' },
  { city: 'Milan', name: 'Bottega Zanetti', address: 'Via Solferino 31, 20121', note: 'Hand-welted styles only.' },
  { city: 'New York', name: 'Grand & Broome', address: '188 Grand Street, NY 10013', note: 'Full range. US sizing on request.' },
];

export default function StockistsPage() {
  if (SOURCE.origin === 'csv') return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Stockists' }]} />
        <h1 className="t-display-1">Ask about in-person shopping.</h1>
        <p className={`t-body ${styles.lede}`}>Email <a href="mailto:solevista@gmail.com">solevista@gmail.com</a> to ask where you can see a particular article in person.</p>
      </header>
    </div>
  );
  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Stockists' }]} />
        <h1 className="t-display-1">Try the last on before you commit to it.</h1>
        <p className={`t-body ${styles.lede}`}>
          Six shops carry us. All of them will let you stand in a pair for twenty minutes, which
          is the only reliable way to know whether a last suits your foot.
        </p>
      </header>

      <ul className={list.list}>
        {STOCKISTS.map((s) => (
          <li key={s.name} className={list.item}>
            <p className="t-label">{s.city}</p>
            <h2 className="t-heading">{s.name}</h2>
            <p className="t-spec c-secondary">{s.address}</p>
            <p className="t-spec c-secondary">{s.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

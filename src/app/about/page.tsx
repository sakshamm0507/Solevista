import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { Photo } from '@/components/Photo.tsx';
import { PRODUCTS, SOURCE } from '@/lib/catalog.ts';
import { resolveGallery } from '@/lib/photos.ts';
import styles from '../editorial.module.css';

const BRAND = process.env.BRAND_NAME || 'Solevista';

export const metadata: Metadata = {
  title: 'About Solevista',
  description: `Explore the ${BRAND} footwear collection and enquire about articles, sizes and colours.`,
};

export default function AboutPage() {
  const image = resolveGallery(PRODUCTS[4]).primary;

  if (SOURCE.origin === 'csv') return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'About' }]} />
        <h1 className="t-display-1">Find your next pair with Solevista.</h1>
        <p className={`t-body ${styles.lede}`}>Explore our footwear by article, colour and UK size. Add the styles you like to your cart, then send us an enquiry by WhatsApp or email.</p>
      </header>
      <div className={`${styles.body} ${styles.two}`}>
        <div className={styles.twoAside}><Photo image={image} sizes="(min-width: 1024px) 33vw, 100vw" ratio="4/5" /></div>
        <div className={`${styles.twoMain} prose`}>
          <h2>How enquiries work</h2>
          <p>Tell us the article numbers, sizes and quantities you need. We will reply with availability and details before you decide.</p>
          <p><Link href="/shoes">Browse the collection</Link> or <Link href="/cart">open your cart</Link>.</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'About' }]} />
        <h1 className="t-display-1">A shop that will tell you when the cheap pair is the right pair.</h1>
        <p className={`t-body ${styles.lede}`}>
          {BRAND} sells footwear for the whole household — welted formals that outlive their
          soles, and moulded sliders that cost less than lunch. We do not pretend those are the
          same purchase, and the catalogue is built to make the difference legible before you
          spend anything.
        </p>
      </header>

      <div className={`${styles.body} ${styles.two}`}>
        <div className={styles.twoAside}>
          <Photo image={image} sizes="(min-width: 1024px) 33vw, 100vw" ratio="4/5" />
        </div>
        <div className={`${styles.twoMain} prose`}>
          <h2>Four departments, one standard of description</h2>
          <p>
            Men’s, women’s, kids’ and sports. What ties them together is not a construction or
            a material — it is that every product page says what the shoe is actually made of,
            how it is joined, and whether it can be repaired. A moulded clog says “nothing to
            repair” on its own page. A Goodyear-welted oxford says “resoleable” and shows you
            the layers.
          </p>

          <h2>What we will not do</h2>
          <ul>
            <li>
              Sell a cemented shoe as a welted one. The construction is printed on every
              product page and drawn where there is something to draw.
            </li>
            <li>
              Ask you to pay before we have discussed the article, size and quantity you need.
            </li>
            <li>
              Guess your size to close a sale. If the fit sounds wrong in your message, we will
              say so before we ship anything.
            </li>
          </ul>

          <h2>Why there is no checkout</h2>
          <p>
            Fit is the whole thing, and fit is a conversation. Sending your cart opens a
            message thread with a person who has the shoe in front of them and knows how that
            last runs. They will tell you if you have the wrong size, and occasionally that you
            want a different shoe entirely — sometimes a cheaper one.
          </p>
          <p>
            <Link href="/shoes">Browse the catalogue</Link>,{' '}
            <Link href="/size-guide">check the size runs</Link>, or{' '}
            <Link href="/stockists">find a stockist</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}

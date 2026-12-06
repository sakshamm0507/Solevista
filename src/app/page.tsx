import Image from 'next/image';
import Link from 'next/link';
import { ProductTile } from '@/components/ProductTile.tsx';
import { newArrivals, productsIn } from '@/lib/catalog.ts';
import { FeaturedStyles } from './FeaturedStyles.tsx';
import styles from './home.module.css';

const collections = [
  { label: 'Sneakers', note: 'For every day', image: 'sneakers', category: 'women-sneakers', href: '/women/sneakers' },
  { label: 'Formal shoes', note: 'For the occasion', image: 'formals', category: 'men-formals', href: '/men/formals' },
  { label: 'Sandals', note: 'For sunny days', image: 'sandals', category: 'men-sandals', href: '/men/sandals' },
];

export default function HomePage() {
  const picks = collections.flatMap(({ label, category }) =>
    productsIn(category).slice(0, 1).map(product => ({ label, product }))
  );
  const extra = newArrivals(4).find(product => !picks.some(pick => pick.product.sku === product.sku));
  if (extra) picks.push({ label: collections.find(c => c.category === extra.category)?.label ?? '', product: extra });

  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Made for the way you move</p>
          <p className={styles.tagline}>where style meets sole</p>
          <h1 id="hero-title">Find your <em>every</em> step.</h1>
          <p>From morning plans to after-hours moments, discover the pairs that make wherever you’re going feel like you.</p>
          <a className={styles.button} href="#collections">Explore the collection <span aria-hidden="true">↗</span></a>
        </div>
        <div className={styles.visual}>
          <Image src="/homepage/hero.jpg" alt="Beige sneakers in rainbow light" fill preload sizes="(max-width: 650px) 100vw, 52vw" />
        </div>
      </section>

      <nav className={styles.highlights} aria-label="Footwear guides">
        <Link href="/size-guide">Find your fit ↗</Link>
        <Link href="/craft">Explore the construction ↗</Link>
        <Link href="/care">Care for your pair ↗</Link>
      </nav>

      <section id="collections" className={styles.section}>
        <p className={styles.eyebrow}>The collection</p>
        <h2>Choose your direction.</h2>
        <div className={styles.cards}>
          {collections.map(c => (
            <Link key={c.category} href={c.href} className={styles.card}>
              <Image src={`/homepage/${c.image}.jpg`} alt="" fill sizes="(max-width: 650px) 100vw, 30vw" />
              <div className={styles.caption}>
                <div><small>{c.note}</small><strong>{c.label}</strong></div>
                <span aria-hidden="true">↗</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className={`${styles.section} ${styles.featured}`}>
        <p className={styles.eyebrow}>The edit</p>
        <h2>Styles to know.</h2>
        <FeaturedStyles items={picks.map(({ product, label }) => ({
          sku: product.sku, label, name: product.style_name, tile: <ProductTile product={product} />,
        }))} />
        <Link className={styles.textLink} href="/shoes">Browse the full catalogue ↗</Link>
      </section>

      <section className={styles.story}>
        <div className={styles.visual}>
          <Image src="/homepage/story.jpg" alt="Sneakers worn with denim" fill sizes="(max-width: 650px) 100vw, 50vw" />
        </div>
        <div className={styles.storyCopy}>
          <p className={styles.eyebrow}>The Solevista way</p>
          <h2>Good shoes take you places.</h2>
          <p>We believe getting dressed should feel as good as going somewhere. Our collection brings together easy comfort and understated style.</p>
          <Link className={styles.textLink} href="/about">Our story ↗</Link>
        </div>
      </section>
    </div>
  );
}

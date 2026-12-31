import Image from 'next/image';
import Link from 'next/link';
import { ProductTile } from '@/components/ProductTile.tsx';
import { Reveal } from '@/components/Reveal.tsx';
import { ParallaxImage } from '@/components/ui/ParallaxImage.tsx';
import { newArrivals, productsIn, SOURCE } from '@/lib/catalog.ts';
import { resolveGallery } from '@/lib/photos.ts';
import { FeaturedStyles } from './FeaturedStyles.tsx';
import styles from './home.module.css';

const sampleCollections = [
  { label: 'Sneakers', note: 'For every day', image: 'sneakers', category: 'women-sneakers', href: '/women/sneakers' },
  { label: 'Formal shoes', note: 'For the occasion', image: 'formals', category: 'men-formals', href: '/men/formals' },
  { label: 'Sandals', note: 'For sunny days', image: 'sandals', category: 'men-sandals', href: '/men/sandals' },
];

const realCollections = [
  { label: 'Oxfords', note: 'For the occasion', image: 'formals', category: 'men-oxfords', href: '/men/oxfords' },
  { label: 'Sandals', note: 'For every day', image: 'sandals', category: 'men-sandals', href: '/men/sandals' },
  { label: 'Kolhapuri', note: 'Easy slip-on styles', image: 'sandals', category: 'men-kolhapuri', href: '/men/kolhapuri' },
];

function collectionImage(category: string, fallback: string) {
  const product = productsIn(category)[0];
  return SOURCE.origin === 'csv' && product ? resolveGallery(product).primary.src : fallback;
}

export default function HomePage() {
  const collections = SOURCE.origin === 'csv' ? realCollections : sampleCollections;
  const picks = collections.flatMap(({ label, category }) =>
    productsIn(category).slice(0, 1).map(product => ({ label, product }))
  );
  const extra = newArrivals(4).find(product => !picks.some(pick => pick.product.sku === product.sku));
  if (extra) picks.push({ label: collections.find(c => c.category === extra.category)?.label ?? '', product: extra });

  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>A STEP AHEAD OF ORDINARY</p>
          <p className={styles.tagline}>Where style meets sole.</p>
          <h1 id="hero-title">Step into your <em>style.</em></h1>
          <p>From laid-back mornings to dressed-up evenings, find the pairs that make every outfit feel complete.</p>
          <a className={styles.button} href="#collections">Discover your style <span aria-hidden="true">↗</span></a>
        </div>
        <ParallaxImage className={styles.visual} intensity={24}>
          <Image src="/homepage/hero-boots-original-clean.png" alt="Brown leather ankle boots on travertine steps" fill preload sizes="(max-width: 650px) 100vw, 52vw" />
        </ParallaxImage>
      </section>

      <nav className={styles.highlights} aria-label="Footwear guides">
        <Link href="/size-guide">Find your fit ↗</Link>
        <Link href="/craft">Explore the construction ↗</Link>
        <Link href="/care">Care for your pair ↗</Link>
      </nav>

      <section id="collections" className={styles.section}>
        <Reveal>
          <p className={styles.eyebrow}>The collection</p>
          <h2>What's your shoe story</h2>
        </Reveal>
        <p className={styles.swipeHint}>Swipe to explore the collection <span aria-hidden="true">→</span></p>
        <div className={styles.cards}>
          {collections.map((c, i) => (
            <Link key={c.category} href={c.href} className={styles.card}>
              <ParallaxImage className={styles.cardMedia} intensity={i === 1 ? -16 : 16}>
                <Image
                  src={collectionImage(c.category, `/homepage/${c.image}.jpg`)}
                  alt={SOURCE.origin === 'csv' ? `${c.label} in the Solevista collection` : ''}
                  fill sizes="(max-width: 650px) 100vw, 30vw"
                />
              </ParallaxImage>
              <div className={styles.caption}>
                <div><small>{c.note}</small><strong>{c.label}</strong></div>
                <span aria-hidden="true">↗</span>
              </div>
            </Link>
          ))}
        </div>
        <Link className={styles.textLink} href="/categories">Explore all categories ↗</Link>
      </section>

      <section className={`${styles.section} ${styles.featured}`}>
        <Reveal>
          <h2>The Sole Edit</h2>
          <p className={styles.editIntro}>A handpicked lineup of pairs you'll want on repeat.</p>
        </Reveal>
        <FeaturedStyles items={picks.map(({ product, label }) => ({
          sku: product.sku, label, name: product.style_name, tile: <ProductTile product={product} />,
        }))} />
        <Link className={styles.textLink} href="/shoes">Browse the full catalogue ↗</Link>
      </section>

      <section className={styles.story}>
        <ParallaxImage className={styles.visual} intensity={-20}>
          <Image
            src={collectionImage('men-loafers', '/homepage/story.jpg')}
            alt={SOURCE.origin === 'csv' ? 'A Solevista loafer' : 'Sneakers worn with denim'}
            fill sizes="(max-width: 650px) 100vw, 50vw"
          />
        </ParallaxImage>
        <Reveal className={styles.storyCopy}>
          <p className={styles.eyebrow}>The Solevista way</p>
          <h2>Good shoes take you places.</h2>
          <p>We believe getting dressed should feel as good as going somewhere. Our collection brings together easy comfort and understated style.</p>
          <Link className={styles.textLink} href="/about">Our story ↗</Link>
        </Reveal>
      </section>
    </div>
  );
}

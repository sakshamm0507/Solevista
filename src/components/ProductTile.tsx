import Link from 'next/link';
import type { Product } from '@/data/types.ts';
import { CATEGORY_BY_SLUG, PRODUCTS, totalStock } from '@/lib/catalog.ts';
import { formatPrice } from '@/lib/format.ts';
import { resolveGallery, swatchSrc } from '@/lib/photos.ts';
import { Photo } from './Photo.tsx';
import styles from './ProductTile.module.css';

/* Component 07. No border, no background, no card — the image sits directly on
   the canvas with text beneath it. This single decision does more for the
   premium read than anything else in the spec. */

const TILE_SIZES = '(min-width: 1200px) 25vw, (min-width: 640px) 33vw, 50vw';

export function ProductTile({
  product, priority = false,
}: { product: Product; priority?: boolean }) {
  const gallery = resolveGallery(product);
  const soldOut = totalStock(product) === 0;

  /* Colour variants of the same style, if any exist. */
  const variants = PRODUCTS.filter((p) => p.style_code === product.style_code);
  const category = CATEGORY_BY_SLUG.get(product.category);

  return (
    <article className={styles.tile}>
      <Link href={`/products/${product.slug}`} className={styles.link}>
        <div className={styles.frame}>
          <Photo image={gallery.primary} sizes={TILE_SIZES} priority={priority} ratio="4/5" />
          {gallery.secondary && (
            <div className={styles.swap} aria-hidden="true">
              <Photo image={gallery.secondary} sizes={TILE_SIZES} ratio="4/5" />
            </div>
          )}
          {soldOut && <span className={styles.soldOut}>Sold out</span>}
        </div>

        <div className={styles.meta}>
          <p className="t-label">{category?.name ?? product.department}</p>
          <h3 className={`t-product ${styles.name}`}>{product.style_name}</h3>
          <p className={`t-price ${styles.price}`}>
            {formatPrice(product.price, product.currency)}
            {/* No percentage badge — a loud discount undoes the positioning. */}
            {product.mrp && product.mrp > product.price && (
              <span className={styles.mrp}>{formatPrice(product.mrp, product.currency)}</span>
            )}
          </p>
        </div>
      </Link>

      <ul className={styles.swatches}>
        {variants.map((v) => (
          <li key={v.sku}>
            <Link
              href={`/products/${v.slug}`}
              className={styles.swatch}
              aria-current={v.sku === product.sku ? 'true' : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={swatchSrc(v)} alt="" width={24} height={24} loading="lazy" />
              <span className="visually-hidden">{v.color_name}</span>
            </Link>
          </li>
        ))}
        <li className={`t-spec ${styles.colorName}`} aria-hidden="true">{product.color_name}</li>
      </ul>
    </article>
  );
}

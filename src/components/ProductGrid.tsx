import type { Product } from '@/data/types.ts';
import { ProductTile } from './ProductTile.tsx';
import styles from './ProductGrid.module.css';

/* Component 08. Tile gutters are deliberately tighter than the layout gutter:
   images that nearly touch read as editorial. The air lives in the page
   margins instead — section 4. */
export function ProductGrid({
  products, columns = 3, eagerCount = 0,
}: { products: Product[]; columns?: 3 | 4; eagerCount?: number }) {
  return (
    <ul className={`${styles.grid} ${columns === 4 ? styles.four : styles.three}`}>
      {products.map((product, i) => (
        <li key={product.sku}>
          <ProductTile product={product} priority={i < eagerCount} />
        </li>
      ))}
    </ul>
  );
}

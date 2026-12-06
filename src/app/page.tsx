import Link from 'next/link';
import { ConstructionDiagram } from '@/components/ConstructionDiagram.tsx';
import { Photo } from '@/components/Photo.tsx';
import { ProductGrid } from '@/components/ProductGrid.tsx';
import { SectionHead } from '@/components/SectionHead.tsx';
import {
  CATEGORY_BY_SLUG, categoryHref, DEPARTMENTS, GRID_DENSITY, newArrivals,
  PRODUCTS, productsInDepartment,
} from '@/lib/catalog.ts';
import { resolveGallery } from '@/lib/photos.ts';
import styles from './home.module.css';

export default function HomePage() {
  const featured = DEPARTMENTS.slice(0, 3);
  const craftPick = CATEGORY_BY_SLUG.get('men-formals');

  return (
    <>
      <section className={styles.hero} aria-labelledby="home-statement">
        <div className={styles.heroText}>
          <h1 id="home-statement" className="t-display-1">
            Some things grow<br /><em>finer with time.</em>
          </h1>
          <p className={styles.tagline}>where style meets sole</p>
          <Link href="/shoes" className={styles.heroLink}>Browse the catalogue</Link>
        </div>
        <a className={styles.scrollLink} href="#departments" aria-label="Scroll to departments">
          <span aria-hidden="true">&#8595;</span>
        </a>
      </section>

      {/* Three collection entries, 3-up, image + name */}
      <section id="departments" className={`container section ${styles.reveal}`}>
        <SectionHead
          label="Departments"
          title={`${PRODUCTS.length} styles, four departments`}
          link={{ href: '/shoes', label: 'Everything' }}
        />
        <ul className={styles.collections}>
          {featured.map((department) => {
            const pool = productsInDepartment(department.slug);
            const image = resolveGallery(pool[0]).primary;
            return (
              <li key={department.slug}>
                <Link href={`/${department.slug}`} className={styles.collection}>
                  <Photo image={image} sizes="(min-width: 640px) 33vw, 100vw" ratio="4/5" />
                  <div className={styles.collectionMeta}>
                    <h3 className="t-heading">{department.name}</h3>
                    <p className="t-spec c-secondary">{pool.length} styles</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Editorial craft block — component 25, links to the construction diagram */}
      <section className={`container section ${styles.reveal}`}>
        <div className={styles.editorial}>
          <div className={styles.editorialDiagram}>
            <ConstructionDiagram construction="goodyear_welt" labelled={false} />
          </div>
          <div className={styles.editorialText}>
            <p className="t-label">Craft</p>
            <h2 className="t-display-2">Nothing that holds the shoe together passes through the insole.</h2>
            <p className="t-body c-secondary">
              That is the whole argument for a welt. The upper, the lining and the welt are
              stitched to a rib on the underside of the insole; the outsole is stitched to the
              welt alone. When the sole wears through, a cobbler cuts one row of stitching and
              the shoe you have already broken in survives intact.
            </p>
            <Link href={craftPick ? categoryHref(craftPick) : '/craft'} className={styles.editorialLink}>
              See the welted formals
            </Link>
          </div>
        </div>
      </section>

      {/* New arrivals, 4-up */}
      <section className={`container section ${styles.reveal}`}>
        <SectionHead label="Latest" title="New arrivals" link={{ href: '/shoes?sort=newest', label: 'Newest first' }} />
        <ProductGrid products={newArrivals(GRID_DENSITY)} columns={GRID_DENSITY} />
      </section>
    </>
  );
}

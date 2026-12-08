import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { Accordion, AccordionItem } from '@/components/Accordion.tsx';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { ConstructionDiagram, CONSTRUCTION_NOTE } from '@/components/ConstructionDiagram.tsx';
import { EnquirePanel, type PanelVariant } from '@/components/EnquirePanel.tsx';
import { Gallery } from '@/components/Gallery.tsx';
import { Photo } from '@/components/Photo.tsx';
import { FlipGallery } from '@/components/ui/flip-gallery.tsx';
import { ProductGrid } from '@/components/ProductGrid.tsx';
import { SectionHead } from '@/components/SectionHead.tsx';
import { SpecTable } from '@/components/SpecTable.tsx';
import {
  CATEGORY_BY_SLUG, categoryHref, getDepartment, getProduct, PRODUCTS, relatedTo,
} from '@/lib/catalog.ts';
import {
  CONSTRUCTION_LABEL, formatPrice, MATERIAL_LABEL, SOLE_LABEL, WIDTH_LABEL,
} from '@/lib/format.ts';
import { DIAGRAMMABLE } from '@/data/types.ts';
import { resolveGallery, swatchSrc } from '@/lib/photos.ts';
import styles from './product.module.css';

const GALLERY_SENTINEL = 'pdp-gallery';
const BRAND = process.env.BRAND_NAME || 'Solevista';
const PDP_SIZES = '(min-width: 1024px) 58vw, 100vw';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: 'Not found' };
  return {
    title: `${product.style_name} — ${product.color_name}`,
    description: product.editorial_copy,
    openGraph: {
      title: product.style_name,
      description: product.editorial_copy,
      images: (await parent).openGraph?.images,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const category = CATEGORY_BY_SLUG.get(product.category);
  const department = getDepartment(product.department);
  /* Only stitched constructions have a cross-section worth drawing. */
  const hasDiagram = product.construction !== null && DIAGRAMMABLE.has(product.construction);
  const gallery = resolveGallery(product);
  const variants: PanelVariant[] = PRODUCTS.filter((p) => p.style_code === product.style_code).map((v) => ({
    sku: v.sku, slug: v.slug, color_name: v.color_name, swatch: swatchSrc(v),
  }));

  /* Rows that do not apply to this style are dropped, not rendered empty. */
  const specRows = [
    { label: 'Style code', value: product.style_code },
    ...(product.last_name ? [{ label: 'Last', value: `${product.last_name} — ${product.last_code}` }] : []),
    ...(product.construction ? [{ label: 'Construction', value: CONSTRUCTION_LABEL[product.construction] }] : []),
    { label: 'Upper', value: MATERIAL_LABEL[product.upper_material] },
    ...(product.tannery ? [{ label: 'Tannery', value: product.tannery }] : []),
    ...(product.lining ? [{ label: 'Lining', value: product.lining }] : []),
    {
      label: 'Sole',
      value: product.sole_thickness_mm
        ? `${SOLE_LABEL[product.sole_material]} — ${product.sole_thickness_mm}mm`
        : SOLE_LABEL[product.sole_material],
    },
    ...(product.welt_stitch_visible !== null
      ? [{ label: 'Welt stitch', value: product.welt_stitch_visible ? 'Visible' : 'Concealed' }]
      : []),
    ...(product.width_fittings.length
      ? [{ label: 'Widths', value: product.width_fittings.join(' · ') }]
      : [{ label: 'Fitting', value: 'One standard width' }]),
    { label: 'Made in', value: product.country_of_make },
    { label: 'Resoleable', value: product.resoleable ? 'Yes' : 'No' },
    { label: 'SKU', value: product.sku },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.style_name} — ${product.color_name}`,
    sku: product.sku,
    description: product.editorial_copy,
    color: product.color_name,
    material: MATERIAL_LABEL[product.upper_material],
    offers: {
      '@type': 'Offer',
      price: (product.price / 100).toFixed(2),
      priceCurrency: product.currency,
      availability: product.sizes.some((s) => s.stock > 0)
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      availableDeliveryMethod: 'https://schema.org/OnSitePickup',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className={`container ${styles.pdp}`}>
        <div className={styles.crumb}>
          <Breadcrumb
            trail={[
              { href: '/', label: 'Home' },
              ...(department ? [{ href: `/${department.slug}`, label: department.name }] : []),
              ...(category ? [{ href: categoryHref(category), label: category.name }] : []),
              { label: product.style_name },
            ]}
          />
        </div>

        <div className={styles.gallery}>
          <div id={GALLERY_SENTINEL}>
            {gallery.images.length > 1 ? (
              <FlipGallery
                key={product.sku}
                items={gallery.images.map((image) => ({
                  src: image.src,
                  alt: image.alt,
                  title: image.role.split('_').map((word) => word[0].toUpperCase() + word.slice(1)).join(' '),
                  note: product.style_name,
                }))}
              />
            ) : (
              <Gallery count={gallery.images.length}>
                {gallery.images.map((image, i) => (
                  <Photo key={image.role} image={image} sizes={PDP_SIZES} priority={i === 0} />
                ))}
              </Gallery>
            )}
          </div>
          {gallery.photographed > 0 && gallery.photographed < 8 && (
            <p className={`t-spec ${styles.photoNote}`}>
              {gallery.photographed} {gallery.photographed === 1 ? 'photograph' : 'photographs'} of
              this style. More angles are being shot — ask us for anything specific.
            </p>
          )}
        </div>

        <div className={styles.panelCol}>
          <EnquirePanel
            product={{
              sku: product.sku,
              slug: product.slug,
              style_name: product.style_name,
              color_name: product.color_name,
              price: product.price,
              mrp: product.mrp,
              currency: product.currency,
              last_name: product.last_name,
              width_fittings: product.width_fittings,
              sizes: product.sizes,
              size_profile: product.size_profile,
              break_in_notes: product.break_in_notes,
              description: product.editorial_copy,
            }}
            variants={variants}
            gallerySentinel={GALLERY_SENTINEL}
            brand={BRAND}
          />

          <div className={styles.accordions}>
            <Accordion>
              <AccordionItem title="Construction" open>
                {product.construction && <p>{CONSTRUCTION_NOTE[product.construction]}</p>}
                {hasDiagram && (
                  <ConstructionDiagram construction={product.construction} labelled={false} />
                )}
                <p>{product.spec_copy}</p>
              </AccordionItem>

              <AccordionItem title="Materials and specification">
                <SpecTable rows={specRows} />
              </AccordionItem>

              <AccordionItem title="Fit and sizing">
                {product.break_in_notes && <p>{product.break_in_notes}</p>}
                {product.width_fittings.length > 0 ? (
                  <p>
                    <strong>Widths</strong> — {product.width_fittings.map((w) => WIDTH_LABEL[w]).join(', ')}.
                    Each width is a separate size run, so a UK 9 in E and a UK 9 in F are two
                    different shoes.
                  </p>
                ) : (
                  <p>
                    Cut on one standard fitting. Sized in{' '}
                    {product.size_profile === 'kids' ? 'UK 8 to 5, child through youth' : `the ${product.size_profile} run`}.
                  </p>
                )}
              </AccordionItem>

              {product.patina_notes && (
                <AccordionItem title="Patina and ageing">
                  <p>{product.patina_notes}</p>
                </AccordionItem>
              )}

              <AccordionItem title="Care">
                <p>{product.care_notes}</p>
              </AccordionItem>

              <AccordionItem title="Resoling">
                <p>
                  {product.resoleable && product.construction
                    ? `This shoe is ${CONSTRUCTION_LABEL[product.construction].toLowerCase()}, so the outsole can be replaced without disturbing the upper. We resole in-house and return the shoe within four weeks.`
                    : 'This construction cannot be resoled — the sole is bonded or moulded to the upper. When it wears through, the shoe is finished.'}
                </p>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      {/* Signature element at section scale — only where it tells the truth. */}
      {hasDiagram && (
        <section className="container section">
          <SectionHead
            label="Construction"
            title={CONSTRUCTION_LABEL[product.construction!]}
            link={{ href: '/craft', label: 'All constructions' }}
          />
          <div className={styles.diagramWide}>
            <ConstructionDiagram construction={product.construction} size="hero" />
          </div>
        </section>
      )}

      <section className="container section">
        <SectionHead label="Also consider" title="Related styles" />
        <ProductGrid products={relatedTo(product, 4)} columns={4} />
      </section>
    </>
  );
}

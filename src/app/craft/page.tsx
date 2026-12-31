import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import {
  ConstructionDiagram, CONSTRUCTION_NOTE,
} from '@/components/ConstructionDiagram.tsx';
import { PRODUCTS, SOURCE } from '@/lib/catalog.ts';
import { CONSTRUCTION_LABEL } from '@/lib/format.ts';
import { DIAGRAMMABLE, type Construction } from '@/data/types.ts';
import styles from '../editorial.module.css';

export const metadata: Metadata = {
  title: 'Craft and construction',
  description: 'Ask Solevista about the construction of a footwear article.',
};

/* Ordered most repairable to least, which is the argument the page is making. */
const ORDER: Construction[] = [
  'goodyear_welt', 'hand_sewn', 'norwegian', 'stitchdown',
  'blake', 'blake_rapid',
  'cemented', 'vulcanised', 'direct_injection', 'strobel', 'moulded',
];

export default function CraftPage() {
  if (SOURCE.origin === 'csv') return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Construction' }]} />
        <h1 className="t-display-1">Ask about a style’s construction.</h1>
        <p className={`t-body ${styles.lede}`}>Construction details vary by article. <Link href="/shoes">Find the article</Link> and send us its number; we can help with materials, fit and care.</p>
      </header>
    </div>
  );
  const used = new Set(PRODUCTS.map((p) => p.construction).filter(Boolean) as Construction[]);
  const order = ORDER.filter((c) => used.has(c));

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Craft' }]} />
        <h1 className="t-display-1">The layers, and which ones you are paying for.</h1>
        <p className={`t-body ${styles.lede}`}>
          A welted oxford and a moulded slider are both in this catalogue, and they are not the
          same object with a different price. One is eight layers held together by a stitch you
          can cut and re-sew. The other is one piece of foam. Knowing which you are buying is
          the only way the price makes sense.
        </p>
      </header>

      {/* Signature element at display scale — this page's hero. */}
      <section className={styles.hero}>
        <ConstructionDiagram size="hero" title="Full construction cross-section, all layers" />
        <p className={`t-spec ${styles.heroCaption}`}>
          Longitudinal section through a Goodyear-welted shoe. Toe at the left, heel stack at
          the right. Every construction we make is a variation on removing or rearranging these
          layers.
        </p>
      </section>

      <section className={styles.body}>
        <h2 className="t-display-2">Six constructions</h2>
        <p className={`t-body ${styles.lede}`}>
          Ordered from most repairable to least. The highlighted layers are the ones that
          define each method; everything at thirty per cent is still present in the shoe but is
          not what makes it that construction. The last few have no diagram at all, because
          there is nothing separable to draw.
        </p>

        {order.map((construction) => (
          <div key={construction} className={styles.diagramBlock}>
            <div className={styles.two}>
              <div className={styles.twoAside}>
                <h3 className="t-heading">{CONSTRUCTION_LABEL[construction]}</h3>
                <p className={styles.diagramCaption}>{CONSTRUCTION_NOTE[construction]}</p>
                <p className={styles.diagramCaption}>
                  <Link href={`/shoes?construction=${construction}`} className="c-accent">
                    See the {PRODUCTS.filter((p) => p.construction === construction).length}{' '}
                    styles built this way
                  </Link>
                </p>
                {!DIAGRAMMABLE.has(construction) && (
                  <p className={styles.diagramCaption}>
                    No cross-section: there is no welt, no cork and often no separate insole to
                    draw. That is the whole point of the construction.
                  </p>
                )}
              </div>
              <div className={styles.twoMain}>
                {DIAGRAMMABLE.has(construction) && (
                  <ConstructionDiagram construction={construction} labelled={false} />
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

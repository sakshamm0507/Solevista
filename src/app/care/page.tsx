import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { Accordion, AccordionItem } from '@/components/Accordion.tsx';
import { PRODUCTS, SOURCE } from '@/lib/catalog.ts';
import { LEATHER_MATERIALS, MATERIAL_LABEL } from '@/lib/format.ts';
import styles from '../editorial.module.css';

export const metadata: Metadata = {
  title: 'Footwear care',
  description: 'Ask Solevista for care guidance for your article.',
};

const ROUTINE = [
  { title: 'After every wear', body: 'Cedar trees while the shoe is still warm. They absorb moisture and hold the shape the foot has just pushed out of true. This one habit is worth more than every polish combined.' },
  { title: 'Weekly', body: 'A horsehair brush, thirty seconds per shoe. It lifts dust out of the welt seam, which is where cracking starts.' },
  { title: 'Monthly', body: 'Cream polish worked in with a cloth, left ten minutes, brushed off. Cream feeds; wax only sits on top.' },
  { title: 'Twice a year', body: 'Conditioner at the flex point across the vamp and at the ankle on boots. Nowhere else — over-conditioning softens leather that is supposed to hold structure.' },
  { title: 'Never', body: 'A radiator, a hairdryer at close range, or a full soaking followed by fast drying. Heat does not dry leather, it cooks it.' },
];

export default function CarePage() {
  if (SOURCE.origin === 'csv') return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Footwear care' }]} />
        <h1 className="t-display-1">Care for your pair.</h1>
        <p className={`t-body ${styles.lede}`}>Care depends on the material and finish. Send us your article number at <a href="mailto:solevista@gmail.com">solevista@gmail.com</a> before using a cleaner or polish.</p>
      </header>
    </div>
  );
  /* One entry per material actually in the range, leathers first — the routine
     above is written for leather and would be wrong advice for EVA. */
  const materials = [...new Map(PRODUCTS.map((p) => [p.upper_material, p])).values()].sort((a, b) => {
    const aL = LEATHER_MATERIALS.includes(a.upper_material) ? 0 : 1;
    const bL = LEATHER_MATERIALS.includes(b.upper_material) ? 0 : 1;
    return aL - bL || MATERIAL_LABEL[a.upper_material].localeCompare(MATERIAL_LABEL[b.upper_material]);
  });

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Leather care' }]} />
        <h1 className="t-display-1">Most shoes are ruined by care, not by neglect.</h1>
        <p className={`t-body ${styles.lede}`}>
          Cedar trees after every wear and a brush once a week will do more than any product on
          a shelf. Everything below that is optional, and several popular habits are actively
          destructive.
        </p>
      </header>

      <section className={styles.body}>
        <h2 className="t-display-2">The routine</h2>
        <div className={styles.cards}>
          {ROUTINE.map((step) => (
            <div key={step.title} className={styles.card}>
              <h3 className={`t-heading ${styles.cardTitle}`}>{step.title}</h3>
              <p className={styles.cardBody}>{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.body}>
        <h2 className="t-display-2">By material</h2>
        <p className={`t-body ${styles.lede}`}>
          The routine above is written for leather. Canvas, knit and EVA want something
          different — in a couple of cases the opposite — so check yours before you reach for a
          cream.
        </p>
        <div className="section-tight" style={{ maxWidth: '760px' }}>
          <Accordion>
            {materials.map((p) => (
              <AccordionItem key={p.upper_material} title={MATERIAL_LABEL[p.upper_material]}>
                <p>{p.care_notes}</p>
                {p.patina_notes && <p><strong>Ageing</strong> — {p.patina_notes}</p>}
                <p>
                  <Link href={`/shoes?material=${p.upper_material}`} className="c-accent">
                    Styles in {MATERIAL_LABEL[p.upper_material].toLowerCase()}
                  </Link>
                </p>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </div>
  );
}

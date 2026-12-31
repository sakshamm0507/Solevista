import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { ConstructionDiagram } from '@/components/ConstructionDiagram.tsx';
import { PRODUCTS, SOURCE } from '@/lib/catalog.ts';
import styles from '../editorial.module.css';

export const metadata: Metadata = {
  title: 'Resoling and repair',
  description: 'Ask Solevista whether a footwear article can be repaired.',
};

const STAGES = [
  { title: 'Outsole', body: 'Cut away at the welt stitch. Every shoe that reaches us needs this; most need nothing else.' },
  { title: 'Heel top piece', body: 'The first thing to wear and the cheapest to replace. Bring the shoe in before the stack itself is damaged.' },
  { title: 'Welt', body: 'Replaced only if it has been cut too many times or has rotted. Three or four resoles before it needs attention.' },
  { title: 'Cork bed', body: 'Renewed at the same time as the sole. It has taken the shape of your foot; we replace it and it does so again.' },
];

export default function ResolingPage() {
  if (SOURCE.origin === 'csv') return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Repair enquiries' }]} />
        <h1 className="t-display-1">Ask us about repairs.</h1>
        <p className={`t-body ${styles.lede}`}>Repair options depend on the article and its condition. Send the article number and photos of the sole and upper to <a href="mailto:solevista@gmail.com">solevista@gmail.com</a> so we can advise you.</p>
      </header>
    </div>
  );
  const resoleable = PRODUCTS.filter((p) => p.resoleable).length;

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Resoling and repair' }]} />
        <h1 className="t-display-1">Four weeks, and the shoe you already broke in comes back.</h1>
        <p className={`t-body ${styles.lede}`}>
          A welted shoe is designed to be dismantled. The upper — the part that took six months
          to mould to your foot — is never disturbed. Only the layers below the welt are
          replaced.
        </p>
        <p className={`t-spec ${styles.lede}`}>
          This applies to {resoleable} of the {PRODUCTS.length} styles we sell: the welted and
          stitched formals, boots and outdoor shoes. Everything cemented, vulcanised,
          direct-injected or moulded cannot be resoled, and we say so on the product page rather
          than at the counter.
        </p>
      </header>

      <section className={styles.hero}>
        <ConstructionDiagram
          size="hero"
          highlight={['outsole', 'heel-stack', 'cork-bed']}
          title="Layers replaced during a resole, highlighted"
        />
        <p className={`t-spec ${styles.heroCaption}`}>
          Highlighted in oxblood: everything a standard resole replaces. Everything at thirty
          per cent stays exactly as it is, including the insole that carries the print of your
          foot.
        </p>
      </section>

      <section className={styles.body}>
        <h2 className="t-display-2">What we replace</h2>
        <div className={styles.cards}>
          {STAGES.map((stage) => (
            <div key={stage.title} className={styles.card}>
              <h3 className={`t-heading ${styles.cardTitle}`}>{stage.title}</h3>
              <p className={styles.cardBody}>{stage.body}</p>
            </div>
          ))}
        </div>

        <div className="prose section-tight">
          <h2>What it costs</h2>
          <p>
            A leather resole with a new heel top piece is ₹2,400. Dainite is ₹2,700. A full
            rebuild — welt, cork, sole and heel — is ₹4,400 and is rarely needed before the
            fourth or fifth sole.
          </p>
          <h2>How to send them</h2>
          <p>
            Message us with a photograph of the sole and the heel. We will tell you what the
            shoe actually needs, which is often less than you think, and whether it is a shoe we
            can take apart at all. Turnaround is four weeks from the day it arrives.
          </p>
          <p>
            <Link href="/care">Read the care notes first</Link> — most shoes that arrive for a
            resole would have gone another year with cedar trees and a brush.
          </p>
        </div>
      </section>
    </div>
  );
}

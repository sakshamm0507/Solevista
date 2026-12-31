import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { SpecTable } from '@/components/SpecTable.tsx';
import { PRODUCTS, SOURCE } from '@/lib/catalog.ts';
import { WIDTH_LABEL } from '@/lib/format.ts';
import { runFor } from '@/data/sizing.ts';
import type { SizeProfile, WidthFitting } from '@/data/types.ts';
import styles from '../editorial.module.css';
import table from './size-guide.module.css';

export const metadata: Metadata = {
  title: 'Size and fit',
  description: 'Find the UK sizes listed for Solevista footwear and ask us for fit advice.',
};

const LASTS = [...new Map(PRODUCTS.filter((p) => p.last_code).map((p) => [p.last_code, p])).values()];

const PROFILES: { key: SizeProfile; label: string; note: string }[] = [
  { key: 'men', label: 'Men', note: 'UK 6 to 12, including half sizes. US is one full size above UK.' },
  { key: 'women', label: 'Women', note: 'UK 3 to 8. US is two full sizes above UK — not one.' },
  { key: 'kids', label: 'Kids', note: 'UK 8 to 13, then the scale restarts at UK 1 for older children. A UK 13 is smaller than a UK 1.' },
  { key: 'unisex', label: 'Sports (unisex)', note: 'UK 5 to 12 on one run. Women, take a size below your usual UK in this department.' },
];

const FIT_NOTES: Record<string, string> = {
  Cavendish: 'Close through the waist and the heel, standard in the forepart. Take your true UK size. If you are between sizes, size down — the waist will not stretch.',
  Rundle: 'Round and generous. Built for a high instep and thick socks. Most people take a half size below their usual UK.',
  Pellow: 'Narrow at the heel, standard at the joint. Runs true in length. If your heel slips in other shoes, this is the last to try.',
  Trewin: 'Cut narrowest of the four, specifically for unlaced styles. A loafer must be tight when new. Take your true size and expect a fortnight of discomfort.',
};

export default function SizeGuidePage() {
  if (SOURCE.origin === 'csv') return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Size and fit' }]} />
        <h1 className="t-display-1">Find your size.</h1>
        <p className={`t-body ${styles.lede}`}>The current articles list UK sizes 6, 7, 8, 9 and 10. Select a size on the product page, or leave it open and ask us about fit in your enquiry.</p>
        <p className={`t-body ${styles.lede}`}>For larger sizes 11–16, special prices apply. Contact us with the article number and size you need.</p>
      </header>
    </div>
  );
  const widthsUsed = [...new Set(PRODUCTS.flatMap((p) => p.width_fittings))] as WidthFitting[];

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Size and fit' }]} />
        <h1 className="t-display-1">Length is fixed. Width is the decision.</h1>
        <p className={`t-body ${styles.lede}`}>
          Leather gives across the joint and never in length. Buy for the length of your foot,
          then choose the width that is snug rather than comfortable on the first wear.
        </p>
      </header>

      <div className={styles.body}>
        <h2 className="t-display-2">Conversions</h2>
        <p className={`t-body ${styles.lede}`}>
          Four runs, because a child’s foot and a man’s foot are not the same shape scaled. The
          continental scale does not step evenly, so use the table rather than arithmetic.
        </p>

        <div className={styles.cards}>
          {PROFILES.map((profile) => (
            <div key={profile.key} className={styles.card}>
              <h3 className={`t-heading ${styles.cardTitle}`}>{profile.label}</h3>
              <p className={styles.cardBody}>{profile.note}</p>
              <table className={table.table} style={{ marginTop: 'var(--space-4)' }}>
                <caption className="visually-hidden">
                  {profile.label} UK, US and EU size conversions
                </caption>
                <thead>
                  <tr><th scope="col">UK</th><th scope="col">US</th><th scope="col">EU</th></tr>
                </thead>
                <tbody>
                  {runFor(profile.key).map(([uk, us, eu]) => (
                    <tr key={uk}><td>{uk}</td><td>{us}</td><td>{eu}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>

      <section className={styles.body}>
        <h2 className="t-display-2">Width fittings</h2>
        <p className={`t-body ${styles.lede}`}>
          Only the welted formals and boots are cut in multiple widths. Everything else runs on
          one standard fitting. Where widths do exist, each is a separate size run on a separate
          last block — a UK 9 in E and a UK 9 in F are two different shoes, not the same shoe
          stretched.
        </p>
        <div className="section-tight" style={{ maxWidth: '560px' }}>
          <SpecTable
            rows={widthsUsed.map((w) => ({
              label: w,
              value: WIDTH_LABEL[w].replace(`${w} — `, ''),
            }))}
          />
        </div>
      </section>

      <section className={styles.body}>
        <h2 className="t-display-2">How each last runs</h2>
        <p className={`t-body ${styles.lede}`}>
          Named lasts apply to the bench-made formals and boots. The rest of the range is built
          on standard factory lasts and runs true.
        </p>
        <div className={styles.cards}>
          {LASTS.map((p) => (
            <div key={p.last_code} className={styles.card}>
              <h3 className={`t-heading ${styles.cardTitle}`}>
                {p.last_name} <span className="t-spec c-secondary">{p.last_code}</span>
              </h3>
              <p className={styles.cardBody}>
                {(p.last_name && FIT_NOTES[p.last_name]) || p.break_in_notes}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.body}>
        <div className="prose">
          <h2>Measuring at home</h2>
          <p>
            Stand on a sheet of paper at the end of the day, in the sock you intend to wear.
            Mark the heel and the longest toe, measure the distance in centimetres, and send it
            to us on WhatsApp with the style you are looking at. We will tell you the size and
            the width, and we would rather do that than take a return.
          </p>
        </div>
      </section>
    </div>
  );
}

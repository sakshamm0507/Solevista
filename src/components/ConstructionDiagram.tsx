import type { Construction } from '@/data/types.ts';
import styles from './ConstructionDiagram.module.css';

/* ============================================================================
   SIGNATURE ELEMENT — section 9.

   A flat, line-only longitudinal cross-section of the shoe's layers, drawn once
   in SVG at hairline weight and styled per context. The layers relevant to a
   given construction are drawn in --accent; the rest sit at 30% opacity. A
   Blake-stitched shoe and a Goodyear-welted shoe render visibly different
   diagrams from the same component.

   It encodes the actual thing the customer is paying a premium for. Never
   animated on scroll.
   ========================================================================= */

export type Layer =
  | 'upper' | 'lining' | 'insole' | 'welt'
  | 'cork-bed' | 'midsole' | 'outsole' | 'heel-stack';

const ALL_LAYERS: Layer[] = ['upper', 'lining', 'insole', 'welt', 'cork-bed', 'midsole', 'outsole', 'heel-stack'];

/* Which layers a construction actually has, and what makes it that construction. */
export const CONSTRUCTION_LAYERS: Record<Construction, Layer[]> = {
  goodyear_welt:    ['insole', 'welt', 'cork-bed', 'outsole', 'heel-stack'],
  blake:            ['insole', 'outsole'],
  blake_rapid:      ['insole', 'midsole', 'outsole'],
  hand_sewn:        ['insole', 'welt', 'cork-bed', 'outsole'],
  norwegian:        ['upper', 'welt', 'midsole', 'outsole'],
  stitchdown:       ['upper', 'welt', 'midsole', 'outsole'],
  cemented:         ['insole', 'outsole'],
  vulcanised:       ['upper', 'midsole', 'outsole'],
  direct_injection: ['midsole', 'outsole'],
  strobel:          ['insole', 'midsole', 'outsole'],
  moulded:          ['outsole'],
};

export const CONSTRUCTION_NOTE: Record<Construction, string> = {
  goodyear_welt:
    'A canvas rib is cemented to the underside of the insole. The upper, the lining and the welt are stitched to that rib, the cavity is filled with cork, and the outsole is stitched to the welt alone. Nothing that holds the shoe together passes through the insole, which is why it can be resoled indefinitely.',
  blake:
    'A single stitch passes through the insole, the upper and the outsole in one pass, from inside the shoe. There is no welt and no cork. The result is a closer waist and a more flexible forepart, at the cost of a sole change that needs a Blake machine.',
  blake_rapid:
    'An inner Blake stitch joins upper, insole and midsole; a second outer stitch joins midsole to outsole. Two stitches, two chances to resole, and more weather resistance than a plain Blake.',
  hand_sewn:
    'The welt is sewn to a hand-cut holdfast carved from the insole itself, rather than to a glued canvas rib. It takes a day per pair and produces a shoe that moulds to the foot more precisely than any machine welt.',
  norwegian:
    'The upper is turned outward and stitched through the welt and midsole in two visible rows. The most weather-resistant construction we make, and the most laborious.',
  stitchdown:
    'The upper is turned outward at the feather and stitched straight through the midsole. Wide, stable and resoleable, which is why it is the standard on a walking boot.',
  cemented:
    'Upper and sole bonded with adhesive. Light, flexible and cheap. Not resoleable — when the sole goes, the shoe goes.',
  vulcanised:
    'The rubber sidewall is bonded to the upper under heat rather than glue, which is why a vulcanised sneaker never peels at the toe. Not resoleable.',
  direct_injection:
    'Molten sole material is injected straight onto the lasted upper, so there is no bond line at all. The most durable non-resoleable construction, and the reason it is used on school shoes.',
  strobel:
    'A textile sock is stitched to the upper, then the midsole is bonded to that. It gives the flex a running shoe needs and weighs almost nothing.',
  moulded:
    'One piece of injected EVA or rubber, with no separate upper, insole or sole. Nothing to come apart, and nothing to repair.',
};

const LABELS: Record<Layer, string> = {
  upper: 'Upper',
  lining: 'Lining',
  insole: 'Insole',
  welt: 'Welt',
  'cork-bed': 'Cork bed',
  midsole: 'Midsole',
  outsole: 'Outsole',
  'heel-stack': 'Heel stack',
};

interface Props {
  construction?: Construction | null;
  /** Explicit layer override — used by the resoling page. */
  highlight?: Layer[];
  size?: 'inline' | 'hero';
  labelled?: boolean;
  title?: string;
}

/* Numbered key positions, so labels never collide with the layer bands. */
const KEY: { layer: Layer; n: number; x: number; y: number; tick?: string }[] = [
  { layer: 'upper',      n: 1, x: 352, y: 154, tick: 'M352 162 L352 182' },
  { layer: 'lining',     n: 2, x: 196, y: 252, tick: 'M196 244 L196 224' },
  { layer: 'insole',     n: 3, x: 356, y: 280 },
  { layer: 'welt',       n: 4, x: 100, y: 298 },
  { layer: 'cork-bed',   n: 5, x: 446, y: 298 },
  { layer: 'midsole',    n: 6, x: 300, y: 314 },
  { layer: 'outsole',    n: 7, x: 300, y: 332 },
  { layer: 'heel-stack', n: 8, x: 618, y: 370 },
];

export function ConstructionDiagram({
  construction,
  highlight,
  size = 'inline',
  labelled = true,
  title,
}: Props) {
  const active = new Set<Layer>(highlight ?? (construction ? CONSTRUCTION_LAYERS[construction] : ALL_LAYERS));
  const cls = (layer: Layer) => `${styles.layer} ${active.has(layer) ? styles.on : styles.off}`;
  const label = title ?? 'Construction cross-section';

  /* Unlabelled renders crop tight to the drawing; the key column is dropped. */
  const viewBox = labelled ? '0 118 1040 314' : '30 130 760 300';
  const ratio = labelled ? '1040 / 314' : '760 / 300';

  return (
    <figure className={`${styles.figure} ${size === 'hero' ? styles.hero : ''}`}>
      <svg viewBox={viewBox} className={styles.svg} style={{ aspectRatio: ratio }} role="img" aria-label={label}>
        <title>{label}</title>

        {/* ── Upper ───────────────────────────────────────────────────────── */}
        <g id="upper" className={cls('upper')}>
          <path d="M96 268 C102 240 138 220 198 208 C280 192 362 182 442 176 C520 170 590 170 638 178 C670 184 686 208 690 268" />
          <path d="M442 176 C476 187 520 192 566 192" />
          <path d="M232 200 C238 224 240 246 240 268" />
        </g>

        {/* ── Lining ──────────────────────────────────────────────────────── */}
        <g id="lining" className={cls('lining')}>
          <path d="M114 268 C122 246 156 230 210 218 C288 203 366 194 442 188 C514 182 580 182 624 190 C652 196 668 216 672 268" />
        </g>

        {/* ── Insole ──────────────────────────────────────────────────────── */}
        <g id="insole" className={cls('insole')}>
          <path d="M96 268 L690 268 L690 282 L96 282 Z" />
          {/* holdfast rib — what the welt is actually stitched to */}
          <path d="M150 282 L150 302 M636 282 L636 302" />
        </g>

        {/* ── Welt ────────────────────────────────────────────────────────── */}
        <g id="welt" className={cls('welt')}>
          <path d="M56 284 L150 284 L150 302 L56 302 Z" />
          <path d="M636 284 L730 284 L730 302 L636 302 Z" />
          <path d="M70 293 h11 M94 293 h11 M118 293 h11 M652 293 h11 M676 293 h11 M700 293 h11" className={styles.stitch} />
        </g>

        {/* ── Cork bed ────────────────────────────────────────────────────── */}
        <g id="cork-bed" className={cls('cork-bed')}>
          <path d="M150 282 L636 282 L636 302 L150 302 Z" />
          <path
            d="M168 292 q11 -6 22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0"
            className={styles.hatch}
          />
        </g>

        {/* ── Midsole ─────────────────────────────────────────────────────── */}
        <g id="midsole" className={cls('midsole')}>
          <path d="M72 302 L714 302 L714 316 L72 316 Z" />
        </g>

        {/* ── Outsole ─────────────────────────────────────────────────────── */}
        <g id="outsole" className={cls('outsole')}>
          <path d="M62 316 L722 316 L722 336 L62 336 C58 336 58 316 62 316 Z" />
          <path d="M92 326 h14 M124 326 h14 M156 326 h14 M188 326 h14 M220 326 h14 M252 326 h14 M284 326 h14 M316 326 h14"
                className={styles.stitch} />
        </g>

        {/* ── Heel stack ──────────────────────────────────────────────────── */}
        <g id="heel-stack" className={cls('heel-stack')}>
          <path d="M530 336 L716 336 L718 390 L532 390 Z" />
          <path d="M531 350 L717 350 M531 364 L717 364 M532 377 L718 377" className={styles.hatch} />
          <path d="M528 390 L720 390 L720 406 L528 406 Z" />
        </g>

        {/* Ground */}
        <path d="M40 406 L780 406" className={styles.ground} />

        {labelled && (
          <g className={styles.keys}>
            {KEY.map((k) => (
              <g key={k.n} className={active.has(k.layer) ? styles.keyOn : styles.keyOff}>
                {k.tick && <path d={k.tick} className={styles.leader} />}
                <rect x={k.x - 9} y={k.y - 14} width={18} height={19} className={styles.knockout} />
                <text x={k.x} y={k.y} textAnchor="middle">{k.n}</text>
              </g>
            ))}
            {KEY.map((k, i) => (
              <g key={`legend-${k.n}`} className={active.has(k.layer) ? styles.keyOn : styles.keyOff}>
                <text x={806} y={150 + i * 32} textAnchor="end">{k.n}</text>
                <text x={822} y={150 + i * 32}>
                  {LABELS[k.layer]}
                  {!active.has(k.layer) && (
                    <tspan className={styles.srOnly}> — not part of this construction</tspan>
                  )}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
    </figure>
  );
}

import { buildSizes } from './sizing.ts';
import type { Seed } from './seeds.ts';
import { loadSource } from './source.ts';
import { CATEGORY_BY_SLUG } from './taxonomy.ts';
import {
  IMAGE_ROLE_SEQUENCE,
  type Construction,
  type ImageRole,
  type Product,
  type UpperMaterial,
} from './types.ts';

export { CATEGORIES, CATEGORY_BY_SLUG, DEPARTMENTS, DEPARTMENT_BY_SLUG, categoriesIn } from './taxonomy.ts';

/* Constructions that hold the sole on with a stitch, and can therefore be
   taken apart and put back together. Everything else is bonded or moulded. */
const STITCHED: ReadonlySet<Construction> = new Set<Construction>([
  'goodyear_welt', 'blake', 'blake_rapid', 'hand_sewn', 'norwegian', 'stitchdown',
]);

const WELTED: ReadonlySet<Construction> = new Set<Construction>([
  'goodyear_welt', 'hand_sewn', 'norwegian', 'stitchdown',
]);

const MATERIAL_LABEL: Record<UpperMaterial, string> = {
  unknown: 'material to confirm',
  full_grain_calf: 'full-grain calf',
  shell_cordovan: 'shell cordovan',
  museum_calf: 'museum calf',
  suede: 'suede',
  nubuck: 'nubuck',
  pull_up: 'pull-up leather',
  scotch_grain: 'scotch grain',
  patent: 'patent leather',
  canvas: 'cotton canvas',
  knit_textile: 'engineered knit',
  mesh: 'mesh',
  synthetic: 'synthetic',
  pu_leather: 'PU leather',
  rubber: 'rubber',
  eva: 'moulded EVA',
  jute: 'jute and canvas',
  velvet: 'velvet',
};

/* Care advice belongs to the material, not to the style. */
const CARE_BY_MATERIAL: Record<UpperMaterial, string> = {
  unknown: 'Ask us for care advice for this article before using a cleaner or polish.',
  full_grain_calf: 'Cedar trees after every wear. Cream polish monthly, wax on the toe and heel only. Never dry near a radiator.',
  shell_cordovan: 'A deer bone or the back of a spoon for the ripples. Cordovan cream twice a year, no more.',
  museum_calf: 'Neutral cream only. Pigmented polish will flatten the hand-antiquing you paid for.',
  suede: 'A crepe brush in one direction and nothing else. Protector spray before the first wear and once a season after.',
  nubuck: 'Brush with a rubber-crepe block. Re-proof after any real soaking; do not use wax.',
  pull_up: 'Wax, never cream. Heat from a hairdryer will pull the colour back into a scuff.',
  scotch_grain: 'A horsehair brush does most of the work. Cream sparingly, worked into the grain with a welt brush.',
  patent: 'Wipe with a damp cloth. Petroleum jelly on scuffs. Nothing abrasive, ever.',
  canvas: 'Machine washable at 30°C in a bag, air dried. Do not tumble dry.',
  knit_textile: 'Hand wash cool, reshape while damp, dry away from direct sun.',
  mesh: 'Brush the dust out weekly — grit in a mesh upper abrades it from the inside.',
  synthetic: 'Damp cloth and mild soap. No solvents; they craze the surface permanently.',
  pu_leather: 'Damp cloth only. PU cracks if you feed it leather conditioner, so do not.',
  rubber: 'Soap and water. Rubber yellows in sunlight — store out of it.',
  eva: 'Rinse and air dry. EVA shrinks in real heat, so keep it out of a hot car.',
  jute: 'Jute darkens permanently when wet. Brush dry, spot clean, and never soak.',
  velvet: 'Brush with the nap. Water-mark it once and it is marked.',
};

/* Alt text names the angle and the material, never the SKU — section 12. */
const ROLE_ALT: Record<ImageRole, string> = {
  three_quarter_outer: 'Three-quarter view of the outer side, toe to the right, in {m}',
  profile_outer: 'Full profile of the outer side in {m}',
  top_down_pair: 'Top-down view of the pair, heels together, in {m}',
  heel_counter: 'Heel and back counter in {m}',
  sole_flat: 'Sole laid flat to camera',
  welt_macro: 'Macro detail of the sole edge and stitching',
  grain_macro: 'Macro detail of the {m} surface',
  on_foot: 'Worn on foot, mid-stride, in {m}',
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function specCopy(seed: Seed, construction: Construction | null): string {
  const parts: string[] = [];
  if (construction) parts.push(`${CONSTRUCTION_TEXT[construction]}.`);
  if (seed.upper !== 'unknown') parts.push(`${MATERIAL_LABEL[seed.upper]} upper.`);
  if (seed.sole !== 'unknown') parts.push(seed.soleMm
    ? `${seed.soleMm}mm ${SOLE_TEXT[seed.sole]} sole.`
    : `${SOLE_TEXT[seed.sole]} sole.`);
  if (seed.lining) parts.push(`${seed.lining}.`);
  return parts.join(' ');
}

const CONSTRUCTION_TEXT: Record<Construction, string> = {
  goodyear_welt: 'Goodyear welted',
  blake: 'Blake stitched',
  blake_rapid: 'Blake rapid stitched',
  hand_sewn: 'Hand-welted',
  norwegian: 'Norwegian welted',
  stitchdown: 'Stitchdown construction',
  cemented: 'Cemented construction',
  vulcanised: 'Vulcanised construction',
  direct_injection: 'Direct-injected sole',
  strobel: 'Strobel construction',
  moulded: 'One-piece moulded',
};

const SOLE_TEXT: Record<string, string> = {
  leather: 'leather', dainite: 'Dainite rubber', crepe: 'plantation crepe',
  commando: 'commando rubber', rubber: 'rubber', eva: 'EVA', phylon: 'Phylon',
  tpr: 'TPR', pu: 'polyurethane', cork: 'cork',
};

/* catalog/products.csv when it exists, the built-in placeholder styles when it
   does not. See catalog/README.md. */
export const SOURCE = loadSource();

export const PRODUCTS: Product[] = SOURCE.seeds.map((seed) => {
  const category = CATEGORY_BY_SLUG.get(seed.cat);
  if (!category) throw new Error(`Seed "${seed.name}" references unknown category "${seed.cat}"`);

  const sku = seed.sku ?? `SV-${seed.code}`;
  const construction = seed.construction;
  const widths = seed.widths ?? [];
  const material = `${seed.color.toLowerCase()} ${MATERIAL_LABEL[seed.upper]}`;

  return {
    sku,
    photo_folder: seed.photoFolder ?? `/photography/${sku}`,
    slug: slugify(`${seed.name} ${seed.color}`),
    style_name: seed.name,
    style_code: seed.code,

    department: category.department,
    category: category.slug,
    also_categories: seed.alsoCategories ?? [],
    size_profile: category.size_profile,

    construction,
    upper_material: seed.upper,
    lining: seed.lining ?? null,
    sole_material: seed.sole,
    sole_thickness_mm: seed.soleMm ?? null,
    welt_stitch_visible: construction ? WELTED.has(construction) : null,
    resoleable: construction ? STITCHED.has(construction) : null,

    last_name: seed.last?.[0] ?? null,
    last_code: seed.last?.[1] ?? null,
    tannery: seed.tannery ?? null,

    color_name: seed.color,
    color_family: seed.family,
    swatch_image_ref: `/api/swatch/${sku}`,

    country_of_make: SOURCE.origin === 'csv' ? null : 'Made in India',
    width_fittings: widths,
    sizes: buildSizes(sku, category.size_profile, widths, seed.sizes),

    price: seed.price * 100,
    mrp: seed.mrp ? seed.mrp * 100 : null,
    currency: 'INR',

    break_in_notes: seed.breakIn ?? null,
    patina_notes: seed.patina ?? null,
    care_notes: seed.care ?? CARE_BY_MATERIAL[seed.upper],

    images: IMAGE_ROLE_SEQUENCE.map((role) => ({
      ref: `/api/img/${sku}/${role}`,
      role,
      alt: SOURCE.origin === 'csv'
        ? `${seed.name}, ${role.replaceAll('_', ' ')}`
        : ROLE_ALT[role].replace('{m}', material),
    })),
    editorial_copy: seed.note,
    spec_copy: specCopy(seed, construction),
    released: seed.released,
  } satisfies Product;
});

/* Ingest validation. A missing image role fails; it does not render a gap. */
export function validateCatalog(products: Product[] = PRODUCTS): string[] {
  const errors: string[] = [];
  const seenSku = new Set<string>();
  const seenSlug = new Set<string>();

  for (const p of products) {
    if (seenSku.has(p.sku)) errors.push(`${p.sku}: duplicate SKU`);
    seenSku.add(p.sku);
    if (seenSlug.has(p.slug)) errors.push(`${p.sku}: duplicate slug "${p.slug}"`);
    seenSlug.add(p.slug);

    const roles = new Set(p.images.map((i) => i.role));
    for (const role of IMAGE_ROLE_SEQUENCE) {
      if (!roles.has(role)) errors.push(`${p.sku}: missing image role "${role}"`);
    }
    if (!p.sizes.length) errors.push(`${p.sku}: no size rows`);
    if (!p.care_notes.trim()) errors.push(`${p.sku}: care_notes is required`);

    /* Break-in and patina notes are required on welted leather, where they
       measurably reduce returns — and meaningless on a moulded slider. */
    const leather = ['full_grain_calf', 'shell_cordovan', 'museum_calf', 'suede', 'nubuck', 'pull_up', 'scotch_grain'];
    if (p.construction && STITCHED.has(p.construction) && leather.includes(p.upper_material)) {
      if (!p.break_in_notes) errors.push(`${p.sku}: stitched leather needs break_in_notes`);
      if (!p.patina_notes) errors.push(`${p.sku}: stitched leather needs patina_notes`);
    }

    const widths = new Set(p.sizes.map((s) => s.width));
    for (const w of p.width_fittings) {
      if (!widths.has(w)) errors.push(`${p.sku}: width ${w} declared but has no size rows`);
    }
  }
  return errors;
}

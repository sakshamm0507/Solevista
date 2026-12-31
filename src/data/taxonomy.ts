import type { Category, DepartmentInfo } from './types.ts';

/* Taxonomy taken from Trends Footwear's own department and category structure.

   Two judgement calls, both deliberate:

   · Accessories (handbags, sling bags, wallets) is dropped. Every page, filter
     and size control in this build assumes a shoe — a size run, a sole, a
     fitting. Bags would need a parallel schema and would dilute a catalogue the
     design spec defines as footwear. Easy to add later as its own department.

   · "Sports" is kept as a department even though it cuts across gender, because
     that is how the range is merchandised. Size runs come from size_profile,
     not from the department, so a unisex runner sizes correctly inside it. */

export const DEPARTMENTS: DepartmentInfo[] = [
  {
    slug: 'men',
    possessive: 'Men’s',
    name: 'Men',
    description:
      'Explore men’s shoes, sandals and traditional styles in the Solevista collection.',
    sort: 1,
  },
  {
    slug: 'women',
    possessive: 'Women’s',
    name: 'Women',
    description:
      'Ballerinas, flats, heels and trainers. Cut on a narrower last than the men’s range, so take your true UK size.',
    sort: 2,
  },
  {
    slug: 'kids',
    possessive: 'Kids’',
    name: 'Kids',
    description:
      'School shoes, sandals and sliders in UK 8 to 5. Sized with a thumb’s width of growing room already built in.',
    sort: 3,
  },
  {
    slug: 'sports',
    possessive: 'Sports',
    name: 'Sports',
    description:
      'Running, walking and training. Unisex size runs in UK 5 to 12, and nothing in here is meant to be resoled.',
    sort: 4,
  },
];

export const CATEGORIES: Category[] = [
  { slug: 'men-oxfords', department: 'men', name: 'Oxfords', size_profile: 'men', sort: 20,
    description: 'Oxford styles in the Solevista collection. Ask us about colours and fit before ordering.' },
  { slug: 'men-loafers', department: 'men', name: 'Loafers', size_profile: 'men', sort: 21,
    description: 'Slip-on loafer styles in the Solevista collection.' },
  { slug: 'men-mojri', department: 'men', name: 'Mojri', size_profile: 'men', sort: 22,
    description: 'Mojri styles in the Solevista collection.' },
  { slug: 'men-nagra', department: 'men', name: 'Nagra', size_profile: 'men', sort: 23,
    description: 'Nagra styles in the Solevista collection.' },
  { slug: 'men-kolhapuri', department: 'men', name: 'Kolhapuri', size_profile: 'men', sort: 24,
    description: 'Kolhapuri sandal styles in the Solevista collection.' },
  /* ── Men ──────────────────────────────────────────────────────────────── */
  { slug: 'men-formals', department: 'men', name: 'Formals', size_profile: 'men', sort: 1,
    description: 'Oxfords, derbies and a wholecut. The only part of the range that is welted, and the only part that can be resoled.' },
  { slug: 'men-casual', department: 'men', name: 'Casual', size_profile: 'men', sort: 2,
    description: 'Canvas, suede and loafers for days that are not formal but are not the gym either.' },
  { slug: 'men-boots', department: 'men', name: 'Boots', size_profile: 'men', sort: 3,
    description: 'Ankle boots in the Solevista collection. Ask us about fit, materials and availability.' },
  { slug: 'men-slip-on', department: 'men', name: 'Slip-on', size_profile: 'men', sort: 4,
    description: 'Easy-to-wear slip-on shoes in the Solevista collection.' },
  { slug: 'men-sandals', department: 'men', name: 'Sandals', size_profile: 'men', sort: 5,
    description: 'Open-toe and slip-on sandals in the Solevista collection.' },
  { slug: 'men-outdoor', department: 'men', name: 'Outdoor', size_profile: 'men', sort: 6,
    description: 'Trail shoes and hiking boots. Lugged soles, sealed seams, and grip that is the point.' },
  { slug: 'men-clogs', department: 'men', name: 'Clogs', size_profile: 'men', sort: 7,
    description: 'One-piece moulded EVA. Weightless, washable, and honest about what they are.' },
  { slug: 'men-slider', department: 'men', name: 'Slider', size_profile: 'men', sort: 8,
    description: 'A single band across the foot. The shoe you own for the ten metres to the gate.' },
  { slug: 'men-flip-flop', department: 'men', name: 'Flip flop', size_profile: 'men', sort: 9,
    description: 'Thongs in rubber and EVA. Cheap deliberately, because they live outdoors.' },

  /* ── Women ────────────────────────────────────────────────────────────── */
  { slug: 'women-heels', department: 'women', name: 'Heels', size_profile: 'women', sort: 1,
    description: 'Stilettos, block heels and a kitten heel. Padded footbeds on all of them, because a heel you cannot stand in is not a shoe.' },
  { slug: 'women-pumps', department: 'women', name: 'Pumps', size_profile: 'women', sort: 2,
    description: 'Closed courts with a low throat. The most formal thing in the women’s range.' },
  { slug: 'women-ballerina', department: 'women', name: 'Ballerina', size_profile: 'women', sort: 3,
    description: 'Flat, round-toed and unlined at the quarter. They soften to the foot in about a fortnight.' },
  { slug: 'women-flats', department: 'women', name: 'Flats', size_profile: 'women', sort: 4,
    description: 'Mules, woven uppers and open backs. Flat without being a ballerina.' },
  { slug: 'women-sneakers', department: 'women', name: 'Sneakers', size_profile: 'women', sort: 5,
    description: 'Court shapes and knit runners. Vulcanised where it should flex, cemented where it should hold.' },
  { slug: 'women-lifestyle', department: 'women', name: 'Lifestyle', size_profile: 'women', sort: 6,
    description: 'Retro and chunky trainers worn for the look rather than the run.' },
  { slug: 'women-wedges', department: 'women', name: 'Wedges', size_profile: 'women', sort: 7,
    description: 'Cork and espadrille wedges. Height without the pressure of a heel pin.' },
  { slug: 'women-clogs', department: 'women', name: 'Clogs', size_profile: 'women', sort: 8,
    description: 'Moulded EVA in colours the men’s range does not run to.' },
  { slug: 'women-slider', department: 'women', name: 'Slider', size_profile: 'women', sort: 9,
    description: 'Padded single-band sliders. Sized to run true, not small.' },
  { slug: 'women-flip-flop', department: 'women', name: 'Flip flop', size_profile: 'women', sort: 10,
    description: 'Braided and plain thongs, in EVA that does not harden after a season.' },

  /* ── Kids ─────────────────────────────────────────────────────────────── */
  { slug: 'kids-shoes', department: 'kids', name: 'Shoes', size_profile: 'kids', sort: 1,
    description: 'School shoes and velcro closures. Direct-injected soles, because a stitched sole on a child’s shoe is money you will not get back.' },
  { slug: 'kids-sandals', department: 'kids', name: 'Sandals', size_profile: 'kids', sort: 2,
    description: 'Buckles and hook-and-loop straps that a child can work unaided.' },
  { slug: 'kids-ballerina', department: 'kids', name: 'Ballerina', size_profile: 'kids', sort: 3,
    description: 'Flat party shoes with an elastic topline, so they stay on while running.' },
  { slug: 'kids-heels', department: 'kids', name: 'Heels', size_profile: 'kids', sort: 4,
    description: 'A low block heel, no more than 25mm. Party shoes, not grown-up shoes.' },
  { slug: 'kids-clogs', department: 'kids', name: 'Clogs', size_profile: 'kids', sort: 5,
    description: 'Washable moulded EVA. The only footwear that survives a monsoon playground.' },
  { slug: 'kids-slider', department: 'kids', name: 'Slider', size_profile: 'kids', sort: 6,
    description: 'One band, no fastening, nothing to lose.' },
  { slug: 'kids-flip-flop', department: 'kids', name: 'Flip flop', size_profile: 'kids', sort: 7,
    description: 'Thongs sized for small feet, in colours chosen by the people wearing them.' },

  /* ── Sports ───────────────────────────────────────────────────────────── */
  { slug: 'sports-running-shoes', department: 'sports', name: 'Running shoes', size_profile: 'unisex', sort: 1,
    description: 'Strobel-constructed with a Phylon or EVA midsole. Built to flex at the joint and nowhere else.' },
  { slug: 'sports-walking-shoes', department: 'sports', name: 'Walking shoes', size_profile: 'unisex', sort: 2,
    description: 'More cushioning under the heel, less flex than a runner. For distance at a walking pace.' },
  { slug: 'sports-activewear', department: 'sports', name: 'Activewear', size_profile: 'unisex', sort: 3,
    description: 'Training and gym footwear. Flat, stable platforms for lifting and lateral work rather than road miles.' },
  { slug: 'sports-sandals', department: 'sports', name: 'Sandals', size_profile: 'unisex', sort: 4,
    description: 'Strapped sports sandals that can get wet and dry out without hardening.' },
  { slug: 'sports-flip-flop', department: 'sports', name: 'Flip flop', size_profile: 'unisex', sort: 5,
    description: 'Recovery thongs with a deep footbed, for after the run rather than during it.' },
];

export const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));
export const DEPARTMENT_BY_SLUG = new Map(DEPARTMENTS.map((d) => [d.slug, d]));

export function categoriesIn(department: string): Category[] {
  return CATEGORIES.filter((c) => c.department === department).sort((a, b) => a.sort - b.sort);
}

/* URL shape is /men/formals, while the internal slug stays 'men-formals' so it
   is globally unique. These two functions are the only place that mapping
   lives. */
export function categorySegment(category: Category): string {
  return category.slug.slice(category.department.length + 1);
}

export function categoryHref(category: Category): string {
  return `/${category.department}/${categorySegment(category)}`;
}

export function findCategory(department: string, segment: string): Category | undefined {
  return CATEGORY_BY_SLUG.get(`${department}-${segment}`);
}

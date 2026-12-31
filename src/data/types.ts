/* Content model.

   The taxonomy is Trends Footwear's: four departments (men, women, kids,
   sports) and their category list. That range — a welted leather brogue and a
   kid's flip-flop in the same catalogue — is why almost every construction
   detail below is nullable. A flip-flop has no last, no welt and no patina, and
   the schema should say so rather than carry empty strings. */

export type Department = 'men' | 'women' | 'kids' | 'sports';

/** Size runs differ by who the shoe is for, not by which department sells it. */
export type SizeProfile = 'men' | 'women' | 'kids' | 'unisex';

export type Construction =
  /* stitched — these have a cross-section worth drawing */
  | 'goodyear_welt' | 'blake' | 'blake_rapid' | 'hand_sewn' | 'norwegian' | 'stitchdown'
  /* bonded and moulded — no welt, no resole */
  | 'cemented' | 'vulcanised' | 'direct_injection' | 'strobel' | 'moulded';

export type UpperMaterial =
  | 'unknown'
  /* leathers */
  | 'full_grain_calf' | 'shell_cordovan' | 'museum_calf' | 'suede' | 'nubuck'
  | 'pull_up' | 'scotch_grain' | 'patent'
  /* everything else the range actually uses */
  | 'canvas' | 'knit_textile' | 'mesh' | 'synthetic' | 'pu_leather'
  | 'rubber' | 'eva' | 'jute' | 'velvet';

export type SoleMaterial =
  | 'unknown' | 'leather' | 'dainite' | 'crepe' | 'commando' | 'rubber'
  | 'eva' | 'phylon' | 'tpr' | 'pu' | 'cork';

export type ColorFamily =
  | 'black' | 'brown' | 'tan' | 'oxblood' | 'grey' | 'white'
  | 'blue' | 'green' | 'red' | 'pink' | 'yellow' | 'metallic' | 'multi';

export type WidthFitting = 'D' | 'E' | 'EE' | 'F' | 'G';

/* Closed enum against the eight-angle sequence — section 6 of the design spec.
   Enforced at ingest: a missing role fails validation, it does not render a gap. */
export type ImageRole =
  | 'three_quarter_outer'
  | 'profile_outer'
  | 'top_down_pair'
  | 'heel_counter'
  | 'sole_flat'
  | 'welt_macro'
  | 'grain_macro'
  | 'on_foot';

export const IMAGE_ROLE_SEQUENCE: ImageRole[] = [
  'three_quarter_outer',
  'profile_outer',
  'top_down_pair',
  'heel_counter',
  'sole_flat',
  'welt_macro',
  'grain_macro',
  'on_foot',
];

export interface SizeRow {
  size_uk: string;        // '9', '8.5', '13' (kids) — a label, not a number
  size_us: string;
  size_eu: string;
  /** Explicit, because kids' UK 13 comes before UK 1. */
  sort: number;
  width: WidthFitting | null;
  stock: number;
}

export interface ProductImage {
  ref: string;
  role: ImageRole;
  alt: string;
}

export interface Product {
  sku: string;
  photo_folder: string;
  slug: string;
  style_name: string;
  style_code: string;

  department: Department;
  /** Category slug, e.g. 'men-formals'. */
  category: string;
  also_categories: string[];
  size_profile: SizeProfile;

  /* Construction. Null where the question does not apply. */
  construction: Construction | null;
  upper_material: UpperMaterial;
  lining: string | null;
  sole_material: SoleMaterial;
  sole_thickness_mm: number | null;
  welt_stitch_visible: boolean | null;
  resoleable: boolean | null;

  /* Lasts and tanneries are a bench-made concern only. */
  last_name: string | null;
  last_code: string | null;
  tannery: string | null;

  color_name: string;
  color_family: ColorFamily;
  swatch_image_ref: string;

  country_of_make: string | null;
  /** Empty when the style is cut on a single standard fitting. */
  width_fittings: WidthFitting[];
  sizes: SizeRow[];

  price: number;      // minor units
  mrp: number | null; // minor units, when the style is marked down
  currency: string;

  /* Required for welted footwear, meaningless for a slider. */
  break_in_notes: string | null;
  patina_notes: string | null;
  care_notes: string;

  images: ProductImage[];
  editorial_copy: string;
  spec_copy: string;
  released: string;   // ISO date, drives "new arrivals"
}

export interface Category {
  slug: string;
  department: Department;
  name: string;
  description: string;
  size_profile: SizeProfile;
  sort: number;
}

export interface DepartmentInfo {
  slug: Department;
  name: string;
  /** "Men’s", "Kids’", "Sports" — English possessives are not name + "'s". */
  possessive: string;
  description: string;
  sort: number;
}

/** Constructions the cross-section diagram can honestly represent. */
export const DIAGRAMMABLE: ReadonlySet<Construction> = new Set<Construction>([
  'goodyear_welt', 'blake', 'blake_rapid', 'hand_sewn', 'norwegian', 'stitchdown', 'cemented',
]);

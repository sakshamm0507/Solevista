import type {
  Construction, SoleMaterial, UpperMaterial, WidthFitting,
} from '../data/types.ts';

/* Indian numbering (lakh/crore grouping) and rupee symbol. */
export function formatPrice(minor: number, currency: string): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

export const CONSTRUCTION_LABEL: Record<Construction, string> = {
  goodyear_welt: 'Goodyear welted',
  blake: 'Blake stitched',
  blake_rapid: 'Blake rapid',
  hand_sewn: 'Hand-welted',
  norwegian: 'Norwegian welted',
  stitchdown: 'Stitchdown',
  cemented: 'Cemented',
  vulcanised: 'Vulcanised',
  direct_injection: 'Direct injected',
  strobel: 'Strobel',
  moulded: 'Moulded',
};

export const MATERIAL_LABEL: Record<UpperMaterial, string> = {
  unknown: 'Material to confirm',
  full_grain_calf: 'Full-grain calf',
  shell_cordovan: 'Shell cordovan',
  museum_calf: 'Museum calf',
  suede: 'Suede',
  nubuck: 'Nubuck',
  pull_up: 'Pull-up leather',
  scotch_grain: 'Scotch grain',
  patent: 'Patent',
  canvas: 'Cotton canvas',
  knit_textile: 'Engineered knit',
  mesh: 'Mesh',
  synthetic: 'Synthetic',
  pu_leather: 'PU leather',
  rubber: 'Rubber',
  eva: 'Moulded EVA',
  jute: 'Jute and canvas',
  velvet: 'Velvet',
};

export const SOLE_LABEL: Record<SoleMaterial, string> = {
  unknown: 'Sole material to confirm',
  leather: 'Leather',
  dainite: 'Dainite',
  crepe: 'Crepe',
  commando: 'Commando',
  rubber: 'Rubber',
  eva: 'EVA',
  phylon: 'Phylon',
  tpr: 'TPR',
  pu: 'Polyurethane',
  cork: 'Cork',
};

export const WIDTH_LABEL: Record<WidthFitting, string> = {
  D: 'D — narrow',
  E: 'E — standard',
  EE: 'EE — wide',
  F: 'F — wide',
  G: 'G — extra wide',
};

export const COLOR_FAMILY_LABEL: Record<string, string> = {
  black: 'Black', brown: 'Brown', tan: 'Tan', oxblood: 'Oxblood', grey: 'Grey',
  white: 'White', blue: 'Blue', green: 'Green', red: 'Red', pink: 'Pink',
  yellow: 'Yellow', metallic: 'Metallic', multi: 'Multicolour',
};

/** Leather uppers, for the pages that only make sense about leather. */
export const LEATHER_MATERIALS: UpperMaterial[] = [
  'full_grain_calf', 'shell_cordovan', 'museum_calf', 'suede',
  'nubuck', 'pull_up', 'scotch_grain', 'patent',
];

export function stockLabel(stock: number): { text: string; tone: 'in' | 'low' | 'out' } {
  if (stock <= 0) return { text: 'Sold out', tone: 'out' };
  if (stock <= 2) return { text: `Low stock — ${stock} left`, tone: 'low' };
  return { text: 'In stock', tone: 'in' };
}

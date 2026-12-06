import fs from 'node:fs';
import path from 'node:path';
import { IMAGE_ROLE_SEQUENCE, type ImageRole, type Product } from '../data/types.ts';

/* ============================================================================
   Photography resolution — section 6.

   Real photography lives in  public/photography/<SKU>/  and is resolved at
   request time. The catalog does not care how many photos a SKU actually has:

     8 photos  → the full fixed angle sequence, gallery and hover swap complete
     2–7       → whatever exists, in sequence order; gallery shows only those
     1         → hero and grid tile only; hover swap disabled, no dot indicator
     0         → generated plate placeholders so the layout stays reviewable
                 before the shoot, and the grid never renders a gap

   Filenames may be the role slug (`profile-outer.jpg`), numeric-prefixed
   (`2-profile-outer.jpg`), or anything at all — unrecognised names are assigned
   to the next free role in sequence order, sorted by filename. So dropping three
   loose JPEGs into a SKU folder produces a coherent gallery with no config.
   ========================================================================= */

const PHOTO_ROOT = path.join(process.cwd(), 'public', 'photography');
const EXTENSIONS = new Set(['.avif', '.webp', '.jpg', '.jpeg', '.png']);
const IS_DEV = process.env.NODE_ENV !== 'production';

export interface ResolvedImage {
  src: string;
  role: ImageRole;
  alt: string;
  /** true when this is a generated plate, not real photography */
  placeholder: boolean;
  /** 1:1 for the two macro roles, 4:5 for everything else — section 6 crops */
  ratio: '4/5' | '1/1';
}

export interface ResolvedGallery {
  images: ResolvedImage[];
  /** grid tile + PDP hero */
  primary: ResolvedImage;
  /** tile hover target; null when the SKU has a single photo */
  secondary: ResolvedImage | null;
  photographed: number;
  missing: ImageRole[];
  complete: boolean;
}

const MACRO_ROLES: ReadonlySet<ImageRole> = new Set(['welt_macro', 'grain_macro']);

function ratioFor(role: ImageRole): '4/5' | '1/1' {
  return MACRO_ROLES.has(role) ? '1/1' : '4/5';
}

/** `three_quarter_outer` → matches `three-quarter-outer`, `3-three_quarter_outer`, … */
function roleFromFilename(name: string): ImageRole | null {
  const stem = name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/^[0-9]+[-_ ]*/, '')
    .replace(/[^a-z]+/g, '_')
    .replace(/^_|_$/g, '');
  return (IMAGE_ROLE_SEQUENCE as string[]).includes(stem) ? (stem as ImageRole) : null;
}

interface ScanResult { byRole: Map<ImageRole, string>; loose: string[] }

const scanCache = new Map<string, ScanResult>();

function scanSku(sku: string): ScanResult {
  if (!IS_DEV) {
    const hit = scanCache.get(sku);
    if (hit) return hit;
  }
  const byRole = new Map<ImageRole, string>();
  const loose: string[] = [];
  const dir = path.join(PHOTO_ROOT, sku);

  let entries: string[] = [];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    entries = [];
  }

  for (const file of entries.sort()) {
    if (file.startsWith('.')) continue;
    if (!EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
    const role = roleFromFilename(file);
    if (role && !byRole.has(role)) byRole.set(role, file);
    else loose.push(file);
  }

  // Unrecognised filenames fill the remaining roles in the fixed sequence order.
  for (const file of loose) {
    const free = IMAGE_ROLE_SEQUENCE.find((r) => !byRole.has(r));
    if (!free) break;
    byRole.set(free, file);
  }

  const result = { byRole, loose };
  scanCache.set(sku, result);
  return result;
}

export function resolveGallery(product: Product): ResolvedGallery {
  const { byRole } = scanSku(product.sku);
  const altFor = new Map(product.images.map((i) => [i.role, i.alt]));

  const present: ResolvedImage[] = IMAGE_ROLE_SEQUENCE.filter((r) => byRole.has(r)).map((role) => ({
    src: `/photography/${encodeURIComponent(product.sku)}/${encodeURIComponent(byRole.get(role)!)}`,
    role,
    alt: altFor.get(role) ?? product.style_name,
    placeholder: false,
    ratio: ratioFor(role),
  }));

  const missing = IMAGE_ROLE_SEQUENCE.filter((r) => !byRole.has(r));

  // No photography yet: render the full sequence as plates so the page is
  // reviewable and the grid stays coherent. Never render a gap.
  const images: ResolvedImage[] = present.length
    ? present
    : IMAGE_ROLE_SEQUENCE.map((role) => ({
        src: `/api/img/${product.sku}/${role}`,
        role,
        alt: altFor.get(role) ?? product.style_name,
        placeholder: true,
        ratio: ratioFor(role),
      }));

  return {
    images,
    primary: images[0],
    secondary: images[1] ?? null,
    photographed: present.length,
    missing,
    complete: missing.length === 0,
  };
}

export function swatchSrc(product: Product): string {
  const { byRole } = scanSku(product.sku);
  // A real 48px crop of the grain macro is the correct swatch. Fall back to the
  // generated plate — never a CSS colour chip.
  const grain = byRole.get('grain_macro');
  return grain
    ? `/photography/${encodeURIComponent(product.sku)}/${encodeURIComponent(grain)}`
    : `/api/swatch/${product.sku}`;
}

/** Coverage report for `npm run photos:report`. */
export function photoReport(products: Product[]) {
  return products.map((p) => {
    const g = resolveGallery(p);
    return {
      sku: p.sku,
      style: p.style_name,
      photographed: g.photographed,
      missing: g.missing,
      usingPlaceholders: g.images[0]?.placeholder ?? true,
    };
  });
}

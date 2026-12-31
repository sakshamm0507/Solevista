import fs from 'node:fs';
import path from 'node:path';
import { parseCsv, type Row } from './csv.ts';
import { SEEDS, type Seed } from './seeds.ts';
import { CATEGORY_BY_SLUG } from './taxonomy.ts';
import type {
  ColorFamily, Construction, SoleMaterial, UpperMaterial, WidthFitting,
} from './types.ts';

/* ============================================================================
   Where the catalogue comes from.

   catalog/products.csv is the source of truth when it exists and has rows.
   Otherwise the built-in placeholder styles are used, so the site still runs
   with an empty repo. Same graceful-fallback shape as the photography folder:
   no import step, no migration moment, nothing to run.

   Edit the CSV in Excel, Numbers or Google Sheets, save over the file, reload.
   `npm run catalog:check` reports every problem with its row number.
   ========================================================================= */

/* products.csv only — products.example.csv is a template and is ignored, so
   cloning the repo shows the placeholder range rather than three demo rows. */
const CSV_PATH = path.join(process.cwd(), 'catalog', 'products.csv');

export interface RowIssue { row: number; sku: string; message: string }

const CONSTRUCTIONS: Construction[] = [
  'goodyear_welt', 'blake', 'blake_rapid', 'hand_sewn', 'norwegian', 'stitchdown',
  'cemented', 'vulcanised', 'direct_injection', 'strobel', 'moulded',
];
const MATERIALS: UpperMaterial[] = [
  'unknown',
  'full_grain_calf', 'shell_cordovan', 'museum_calf', 'suede', 'nubuck', 'pull_up',
  'scotch_grain', 'patent', 'canvas', 'knit_textile', 'mesh', 'synthetic',
  'pu_leather', 'rubber', 'eva', 'jute', 'velvet',
];
const SOLES: SoleMaterial[] = [
  'unknown',
  'leather', 'dainite', 'crepe', 'commando', 'rubber', 'eva', 'phylon', 'tpr', 'pu', 'cork',
];
const FAMILIES: ColorFamily[] = [
  'black', 'brown', 'tan', 'oxblood', 'grey', 'white', 'blue', 'green',
  'red', 'pink', 'yellow', 'metallic', 'multi',
];
const WIDTHS: WidthFitting[] = ['D', 'E', 'EE', 'F', 'G'];

function readCsv(): Row[] | null {
  try {
    const text = fs.readFileSync(CSV_PATH, 'utf8');
    const rows = parseCsv(text);
    return rows.length ? rows : null;
  } catch {
    return null;
  }
}

/** Turn one spreadsheet row into a Seed, collecting problems rather than throwing. */
function rowToSeed(row: Row, index: number, issues: RowIssue[]): Seed | null {
  const line = index + 2; // header is row 1
  const sku = row.model || row.sku || '';
  const fail = (message: string) => { issues.push({ row: line, sku, message }); };

  if (!sku) { fail('model is required — it is also the photo folder name'); return null; }
  if (!/^[A-Za-z0-9._-]+$/.test(sku)) {
    fail(`model "${sku}" must be letters, numbers, dot, dash or underscore only (it becomes a folder name)`);
    return null;
  }
  const photoFolder = row.photo_folder || `/photography/${sku}`;
  if (!/^\/photography\/[A-Za-z0-9._-]+\/?$/.test(photoFolder)) {
    fail('photo_folder must be /photography/<folder-name>');
    return null;
  }
  if (!row.name) { fail('name is required'); return null; }

  const category = row.category;
  if (!CATEGORY_BY_SLUG.has(category)) {
    fail(`category "${category}" is not one of: ${[...CATEGORY_BY_SLUG.keys()].join(', ')}`);
    return null;
  }
  const alsoCategories = (row.also_categories || '').split('|').map((value) => value.trim()).filter(Boolean);
  for (const extraCategory of alsoCategories) {
    if (!CATEGORY_BY_SLUG.has(extraCategory)) fail(`also_categories contains unknown category "${extraCategory}"`);
  }

  const price = row.price ? Number(row.price) : 0;
  if (!Number.isFinite(price) || price < 0) { fail(`price "${row.price}" must be a non-negative number in rupees`); return null; }
  const mrp = row.mrp ? Number(row.mrp) : undefined;
  if (row.mrp && (!Number.isFinite(mrp!) || mrp! < price)) {
    fail(`mrp "${row.mrp}" must be a number at or above price`);
  }

  const oneOf = <T extends string>(value: string, allowed: T[], field: string, fallback: T): T => {
    if (!value) return fallback;
    if ((allowed as string[]).includes(value)) return value as T;
    fail(`${field} "${value}" is not one of: ${allowed.join(', ')}`);
    return fallback;
  };

  const construction = row.construction
    ? oneOf(row.construction, CONSTRUCTIONS, 'construction', 'cemented')
    : null;

  const widths = (row.widths || '')
    .split(/[|,\s]+/)
    .filter(Boolean)
    .map((w) => w.toUpperCase())
    .filter((w) => {
      if ((WIDTHS as string[]).includes(w)) return true;
      fail(`width "${w}" is not one of: ${WIDTHS.join(', ')}`);
      return false;
    }) as WidthFitting[];

  const sizes = (row.sizes || '').split(/[|,\s]+/).filter(Boolean);
  if (sizes.some((size) => !/^\d+(?:\.5)?$/.test(size))) fail('sizes must be UK numbers separated by |');

  const soleMm = row.sole_mm ? Number(row.sole_mm) : undefined;
  if (row.sole_mm && !Number.isFinite(soleMm!)) fail(`sole_mm "${row.sole_mm}" must be a number`);

  const released = row.released || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(released)) fail(`released "${released}" must be YYYY-MM-DD`);

  return {
    cat: category,
    alsoCategories: alsoCategories.filter((value) => CATEGORY_BY_SLUG.has(value) && value !== category),
    name: row.name,
    code: sku,
    sku,
    photoFolder,
    color: row.colour || row.color || 'Natural',
    family: oneOf(row.colour_family || row.color_family, FAMILIES, 'colour_family', 'multi'),
    upper: oneOf(row.material, MATERIALS, 'material', 'unknown'),
    sole: oneOf(row.sole, SOLES, 'sole', 'unknown'),
    construction,
    price,
    ...(mrp ? { mrp } : {}),
    note: row.description || row.name,
    released,
    ...(row.last_name ? { last: [row.last_name, row.last_code || '—'] as [string, string] } : {}),
    ...(row.tannery ? { tannery: row.tannery } : {}),
    ...(widths.length ? { widths } : {}),
    ...(sizes.length ? { sizes } : {}),
    ...(soleMm ? { soleMm } : {}),
    ...(row.lining ? { lining: row.lining } : {}),
    ...(row.break_in ? { breakIn: row.break_in } : {}),
    ...(row.patina ? { patina: row.patina } : {}),
    ...(row.care ? { care: row.care } : {}),
  };
}

export interface SourceResult {
  seeds: Seed[];
  origin: 'csv' | 'placeholder';
  issues: RowIssue[];
  path: string;
}

export function loadSource(): SourceResult {
  const rows = readCsv();
  if (!rows) {
    return { seeds: SEEDS, origin: 'placeholder', issues: [], path: CSV_PATH };
  }

  const issues: RowIssue[] = [];
  const seeds = rows
    .map((row, i) => rowToSeed(row, i, issues))
    .filter((s): s is Seed => s !== null);

  /* A CSV that parses to nothing usable is a mistake worth surfacing, not a
     reason to silently show placeholder styles as if they were real stock. */
  if (!seeds.length) {
    issues.push({ row: 0, sku: '', message: 'No usable rows — showing placeholder styles instead.' });
    return { seeds: SEEDS, origin: 'placeholder', issues, path: CSV_PATH };
  }

  return { seeds, origin: 'csv', issues, path: CSV_PATH };
}

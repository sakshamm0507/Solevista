import type { SizeProfile, SizeRow, WidthFitting } from './types.ts';

/* Size runs by profile, not by department — a unisex runner sold under Sports
   still needs a unisex run. UK is the label we merchandise on; US and EU are
   locked tables rather than arithmetic, because the continental scale does not
   step evenly and kids' UK 13 is followed by UK 1. */

type Row = [uk: string, us: string, eu: string, sort: number];

const RUNS: Record<SizeProfile, Row[]> = {
  men: [
    ['6', '7', '39.5', 6], ['6.5', '7.5', '40', 6.5], ['7', '8', '41', 7],
    ['7.5', '8.5', '41.5', 7.5], ['8', '9', '42', 8], ['8.5', '9.5', '42.5', 8.5],
    ['9', '10', '43', 9], ['9.5', '10.5', '43.5', 9.5], ['10', '11', '44', 10],
    ['10.5', '11.5', '44.5', 10.5], ['11', '12', '45', 11], ['12', '13', '46', 12],
  ],
  women: [
    ['3', '5', '36', 3], ['3.5', '5.5', '36.5', 3.5], ['4', '6', '37', 4],
    ['4.5', '6.5', '37.5', 4.5], ['5', '7', '38', 5], ['5.5', '7.5', '38.5', 5.5],
    ['6', '8', '39', 6], ['6.5', '8.5', '40', 6.5], ['7', '9', '40.5', 7],
    ['7.5', '9.5', '41', 7.5], ['8', '10', '41.5', 8],
  ],
  /* Little kids run UK 8–13, then the scale restarts at UK 1 for older
     children. `sort` keeps 13 before 1 where a numeric compare would not. */
  kids: [
    ['8', '9', '25', 8], ['9', '10', '26.5', 9], ['10', '11', '28', 10],
    ['11', '12', '29', 11], ['12', '13', '30.5', 12], ['13', '1', '31.5', 13],
    ['1', '2', '33', 14], ['2', '3', '34', 15], ['3', '4', '35.5', 16],
    ['4', '5', '36.5', 17], ['5', '6', '38', 18],
  ],
  unisex: [
    ['5', '6', '38', 5], ['6', '7', '39.5', 6], ['7', '8', '41', 7],
    ['8', '9', '42', 8], ['9', '10', '43', 9], ['10', '11', '44', 10],
    ['11', '12', '45', 11], ['12', '13', '46', 12],
  ],
};

export function runFor(profile: SizeProfile): Row[] {
  return RUNS[profile];
}

/* Deterministic stock, so the catalogue is stable across rebuilds and the
   sold-out and low-stock states are reproducible in review. */
function stockFor(sku: string, uk: string, width: string): number {
  let h = 2166136261;
  for (const ch of `${sku}|${uk}|${width}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  const n = (h >>> 0) % 100;
  if (n < 12) return 0;
  if (n < 28) return 1 + (n % 2);
  return 3 + (n % 9);
}

/* One row per size *per width fitting*. A shoe available in 9E and 9F is two
   rows, and the UI has to reflect that or you will oversell. Styles cut on a
   single standard fitting get one row per size with width = null. */
export function buildSizes(
  sku: string,
  profile: SizeProfile,
  widths: WidthFitting[],
  selectedSizes?: string[],
): SizeRow[] {
  const fittings: (WidthFitting | null)[] = widths.length ? widths : [null];
  const rows: SizeRow[] = [];
  for (const width of fittings) {
    for (const [uk, us, eu, sort] of runFor(profile).filter(([uk]) => !selectedSizes || selectedSizes.includes(uk))) {
      rows.push({
        size_uk: uk,
        size_us: us,
        size_eu: eu,
        sort,
        width,
        stock: stockFor(sku, uk, width ?? '-'),
      });
    }
  }
  return rows;
}

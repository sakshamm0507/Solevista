/* Catalog + photography coverage report.
   Run: npm run catalog:check   (alias: npm run photos:report) */

import { PRODUCTS, SOURCE, validateCatalog } from '../src/data/catalog.ts';
import { CATEGORY_BY_SLUG } from '../src/data/taxonomy.ts';
import { photoReport } from '../src/lib/photos.ts';
import { platePlaceholder, swatchPlaceholder } from '../src/lib/placeholder.ts';
import { IMAGE_ROLE_SEQUENCE } from '../src/data/types.ts';

const errors = validateCatalog();
const report = photoReport(PRODUCTS);

const pad = (s: string, n: number) => s.padEnd(n, ' ');

console.log('');
console.log('Source');
console.log('──────');
if (SOURCE.origin === 'csv') {
  console.log(`  catalog/products.csv — ${PRODUCTS.length} styles read from the spreadsheet.`);
} else {
  console.log('  Built-in placeholder styles. Create catalog/products.csv to replace them.');
  console.log('  See catalog/README.md for the columns.');
}
if (SOURCE.issues.length) {
  console.log(`  ${SOURCE.issues.length} row problem${SOURCE.issues.length === 1 ? '' : 's'}:`);
  for (const issue of SOURCE.issues.slice(0, 20)) {
    console.log(`    row ${issue.row}${issue.sku ? ` (${issue.sku})` : ''}: ${issue.message}`);
  }
  if (SOURCE.issues.length > 20) console.log(`    …and ${SOURCE.issues.length - 20} more`);
}

console.log('');
console.log('Catalog');
console.log('───────');
console.log(`  ${PRODUCTS.length} styles · ${PRODUCTS.reduce((n, p) => n + p.sizes.length, 0)} size rows`);
const byDept = new Map<string, number>();
for (const p of PRODUCTS) byDept.set(p.department, (byDept.get(p.department) ?? 0) + 1);
console.log(`  ${[...byDept.entries()].map(([d, n]) => `${d} ${n}`).join(' · ')}`);
const emptyCategories = [...CATEGORY_BY_SLUG.values()].filter(
  (c) => !PRODUCTS.some((p) => p.category === c.slug),
);
if (emptyCategories.length) {
  console.log(`  ${emptyCategories.length} categories have no products and will render an empty state:`);
  console.log(`    ${emptyCategories.map((c) => c.slug).join(', ')}`);
}
console.log(errors.length ? `  ${errors.length} schema errors:` : '  Schema valid.');
for (const e of errors) console.log(`    · ${e}`);

/* A duplicate attribute is legal in HTML but makes an SVG unparseable when it
   is loaded through <img>, and the image then silently has no intrinsic size.
   Cheap to check, and it has already caught one regression. */
console.log('');
console.log('Generated plates');
console.log('───────────────');
const svgErrors: string[] = [];
for (const product of PRODUCTS) {
  const candidates: [string, string][] = [
    ...IMAGE_ROLE_SEQUENCE.map((role) => [`${product.sku}/${role}`, platePlaceholder(product, role)] as [string, string]),
    [`${product.sku}/swatch`, swatchPlaceholder(product)],
  ];
  for (const [name, svg] of candidates) {
    const attrs = svg.matchAll(/<(?:path|g|rect|circle|text)\s([^>]*)>/g);
    for (const tag of attrs) {
      const names = [...tag[1].matchAll(/([a-zA-Z-]+)=/g)].map((m) => m[1]);
      const dupe = names.find((n, i) => names.indexOf(n) !== i);
      if (dupe) svgErrors.push(`${name}: duplicate attribute "${dupe}"`);
    }
  }
}
console.log(
  svgErrors.length
    ? `  ${svgErrors.length} malformed:`
    : `  ${PRODUCTS.length * (IMAGE_ROLE_SEQUENCE.length + 1)} plates well-formed.`,
);
for (const e of svgErrors.slice(0, 8)) console.log(`    · ${e}`);

console.log('');
console.log('Photography coverage');
console.log('────────────────────');
console.log(`  ${pad('SKU', 14)} ${pad('shot', 6)} missing roles`);

let complete = 0;
let none = 0;
for (const row of report) {
  if (row.missing.length === 0) complete++;
  if (row.photographed === 0) none++;
  const missing = row.photographed === 0
    ? 'all — using generated plates'
    : row.missing.length
      ? row.missing.join(', ')
      : '—';
  console.log(`  ${pad(row.sku, 14)} ${pad(`${row.photographed}/${IMAGE_ROLE_SEQUENCE.length}`, 6)} ${missing}`);
}

console.log('');
console.log(`  ${complete} of ${report.length} styles have the full eight-angle sequence.`);
if (none) {
  console.log(`  ${none} have no photography at all and are rendering placeholder plates.`);
  console.log('  Create these folders and drop images in — nothing to import:');
  for (const row of report.filter((r) => r.photographed === 0).slice(0, 8)) {
    console.log(`    public/photography/${row.sku}/`);
  }
  if (none > 8) console.log(`    …and ${none - 8} more`);
}
console.log('');

process.exit(errors.length || svgErrors.length || SOURCE.issues.length ? 1 : 0);

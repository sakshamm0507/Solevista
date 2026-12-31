import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const sourceRoot = process.argv[2];
if (!sourceRoot) {
  console.error('Usage: node scripts/import-footwear-photos.mjs "D:\\footwear photos\\Final categories"');
  process.exit(1);
}

const categories = {
  Boot: ['men-boots', 'Boot'],
  Kolhapuri: ['men-kolhapuri', 'Kolhapuri sandal'],
  Lofer: ['men-loafers', 'Loafer'],
  Mojri: ['men-mojri', 'Mojri'],
  Nagra: ['men-nagra', 'Nagra'],
  Oxford: ['men-oxfords', 'Oxford'],
  Sandal: ['men-sandals', 'Sandal'],
};

// Visual descriptions only: materials and construction need confirmation from
// the business, since an image cannot establish either one.
const listingDetails = {
  'sv-5001': ['Cap-toe lace-up boot', 'An ankle-high lace-up boot with a stitched cap toe and a padded collar.'],
  'sv-4001': ['Patterned Kolhapuri sandal', 'An open Kolhapuri-style sandal with a decorated upper and toe loop.'],
  'sv-4002': ['Braided Kolhapuri sandal', 'A toe-loop sandal with braided detailing across the upper and a second slim strap.'],
  'sv-525': ['Plain-vamp loafer', 'A slip-on shoe with a clean vamp, rounded toe and contrast edge around the sole.'],
  'sv-504': ['Cross-band slip-on', 'A closed-toe slip-on with overlapping bands across the vamp.'],
  'sv-501': ['Plain-vamp slip-on', 'A closed-toe slip-on with a simple vamp and low-profile sole, photographed in white.'],
  'sv-502': ['Round-toe slip-on', 'A closed-toe slip-on with a simple vamp, rounded toe and low-profile sole, photographed in black.'],
  'sv-526': ['Seam-front Nagra slip-on', 'A slip-on shoe with a central seam running down the front of the toe.'],
  'svo-901': ['Cap-toe Oxford', 'A lace-up Oxford with a stitched cap toe and curved stitching along the side.'],
  'sv-902': ['Brogue-detail Oxford', 'A lace-up Oxford with perforated trim around the cap toe and side seam.'],
  'sv-1101': ['Wide-band backstrap sandal', 'An open-toe sandal with a broad front band, side cutouts and a rear strap.'],
  'sv-1102': ['Multi-strap toe-loop slide', 'An open-back slide with layered straps and a toe loop.'],
  'sv-1103': ['Double-band toe-loop sandal', 'An open-back sandal with two broad upper bands, a toe loop and decorative stitching.'],
  'sv-1104': ['Woven-strap backstrap sandal', 'An open-toe sandal with woven front straps and an adjustable rear strap.'],
  'sv-1105': ['V-strap toe-post slide', 'A simple open-back slide with layered V-shaped straps and a toe post.'],
  'sv-1106': ['Buckle toe-loop sandal', 'An open-back toe-loop sandal with crossed straps and a side buckle.'],
  'sv-1107': ['Cross-strap backstrap sandal', 'An open-toe sandal with overlapping front straps and a rear strap.'],
  'sv-1108': ['Wide-band toe-post slide', 'An open-back slide with a wide upper band and toe post.'],
  'sv-1109': ['Pleated-band toe-loop slide', 'An open-back sandal with a pleated broad band and toe loop.'],
  'sv-1110': ['Textured buckle toe-post slide', 'An open-back toe-post sandal with a patterned upper and side buckle.'],
  'sv-1111': ['Woven-band toe-loop slide', 'An open-back sandal with a woven upper and toe loop.'],
  'sv-1112': ['Patterned-band toe-loop slide', 'An open-back sandal with a geometric patterned band and toe loop.'],
  'sv-1113': ['Multi-strap closed-front sandal', 'A sandal with narrow parallel straps, a covered toe edge and an open heel.'],
};
const additionalCategories = {
  'sv-501': 'men-slip-on',
  'sv-502': 'men-slip-on',
  'sv-504': 'men-slip-on|men-loafers',
};

const angles = {
  1: 'three-quarter-outer',
  2: 'profile-outer',
  3: 'inner-side',
  4: 'straight-front',
  5: 'heel-counter',
  6: 'top-down-pair',
  7: 'sole-flat',
  8: 'grain-macro',
  9: 'aesthetic-pair',
  10: 'on-foot',
};

const csv = (value) => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

async function filesUnder(root) {
  const result = [];
  for (const entry of await fs.readdir(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) result.push(...await filesUnder(full));
    else if (entry.isFile()) result.push(full);
  }
  return result;
}

const allFiles = await filesUnder(sourceRoot);
const textFiles = allFiles.filter((file) => file.toLowerCase().endsWith('.txt'));
const outputRoot = path.resolve('public/photography');
const rows = [];
const jobs = [];
const seen = new Set();

for (const textFile of textFiles) {
  const categoryName = path.relative(sourceRoot, textFile).split(path.sep)[0];
  const category = categories[categoryName];
  if (!category) throw new Error(`Unknown category: ${categoryName}`);
  const lines = (await fs.readFile(textFile, 'utf8')).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const sku = lines[0].toLowerCase();
  if (!/^[a-z0-9-]+$/.test(sku) || seen.has(sku)) throw new Error(`Invalid or duplicate article: ${sku}`);
  seen.add(sku);
  const colourLine = lines.find((line) => /^colou?r\s*[-:]/i.test(line));
  const sizeLine = lines.find((line) => /^sizes?\s*[-:]/i.test(line));
  if (!colourLine || !sizeLine) throw new Error(`Missing colour or size: ${textFile}`);
  const colours = colourLine.replace(/^colou?r\s*[-:]\s*/i, '').replace(/,\s*$/, '').split(',').map((c) => c.trim()).filter(Boolean);
  const sizeText = sizeLine.replace(/^sizes?\s*[-:]\s*/i, '').trim();
  const range = sizeText.match(/^(\d+)\s*-\s*(\d+)$/);
  const sizes = range
    ? Array.from({ length: Number(range[2]) - Number(range[1]) + 1 }, (_, i) => String(Number(range[1]) + i))
    : sizeText.split(/[,|\s]+/).filter(Boolean);
  if (!sizes.length || sizes.some((size) => !/^\d+(?:\.5)?$/.test(size))) throw new Error(`Invalid sizes: ${textFile}`);

  const listing = listingDetails[sku];
  const name = `${listing?.[0] ?? category[1]} ${sku.toUpperCase()}`;
  const colourText = colours.join(', ');
  const description = `${listing?.[1] ?? `${category[1]} from the Solevista collection.`} Available colours: ${colourText}. Select your UK size and enquire for availability.`;
  rows.push({
    model: sku, name, category: category[0], colour: colourText,
    colour_family: colours.length === 1 ? colours[0].toLowerCase() : 'multi',
    material: 'unknown', sole: 'unknown', construction: '', price: '',
    description, released: '2026-12-31', care: '', sizes: sizes.join('|'),
    photo_folder: `/photography/${sku}`,
    also_categories: additionalCategories[sku] ?? '',
  });

  // The final photos are normally in imageN/final; only use that article's subtree.
  const photoFiles = allFiles.filter((file) => {
    const rel = path.relative(path.dirname(textFile), file);
    return !rel.startsWith('..') && !path.isAbsolute(rel) && file.toLowerCase().endsWith('.png');
  });
  if (photoFiles.length === 0) throw new Error(`No images for ${sku}`);
  for (const file of photoFiles) {
    const angle = Number(path.basename(file).match(/^(\d+)\./)?.[1]);
    if (!angles[angle]) throw new Error(`Unknown angle: ${file}`);
    jobs.push({ file, dest: path.join(outputRoot, sku, `${String(angle).padStart(2, '0')}-${angles[angle]}.webp`) });
  }
}

if (rows.length !== textFiles.length || !rows.length) throw new Error('No complete article records found');
const destinations = new Set(jobs.map((job) => job.dest));
if (destinations.size !== jobs.length) throw new Error('Duplicate photo angle in an article');

let cursor = 0;
async function worker() {
  while (cursor < jobs.length) {
    const job = jobs[cursor++];
    await fs.mkdir(path.dirname(job.dest), { recursive: true });
    await sharp(job.file).rotate().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 }).toFile(job.dest);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

rows.sort((a, b) => a.model.localeCompare(b.model, undefined, { numeric: true }));
const headers = ['model', 'name', 'category', 'also_categories', 'colour', 'colour_family', 'material', 'sole', 'construction', 'price', 'description', 'released', 'care', 'sizes', 'photo_folder'];
const output = [headers.join(','), ...rows.map((row) => headers.map((key) => csv(row[key])).join(','))].join('\n') + '\n';
await fs.writeFile(path.resolve('catalog/products.csv'), output);

const bytes = (await Promise.all(jobs.map((job) => fs.stat(job.dest)))).reduce((sum, stat) => sum + stat.size, 0);
console.log(`Imported ${rows.length} articles and ${jobs.length} photos (${(bytes / 1024 / 1024).toFixed(1)} MiB).`);

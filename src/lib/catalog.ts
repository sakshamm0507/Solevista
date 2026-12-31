import {
  CATEGORIES, CATEGORY_BY_SLUG, DEPARTMENTS, DEPARTMENT_BY_SLUG, PRODUCTS, categoriesIn,
  SOURCE,
} from '../data/catalog.ts';
import { categoryHref, categorySegment, findCategory } from '../data/taxonomy.ts';
import type { Category, DepartmentInfo, Product } from '../data/types.ts';

export {
  CATEGORIES, CATEGORY_BY_SLUG, DEPARTMENTS, DEPARTMENT_BY_SLUG, PRODUCTS, SOURCE,
  categoriesIn, categoryHref, categorySegment, findCategory,
};

/* 1200+ goes 4-up only when the catalogue is large enough to fill it.
   Otherwise stay 3-up — section 4. */
export const GRID_DENSITY: 3 | 4 = PRODUCTS.length > 30 ? 4 : 3;

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getCategory(slug: string): Category | undefined {
  return CATEGORY_BY_SLUG.get(slug);
}

export function getDepartment(slug: string): DepartmentInfo | undefined {
  return DEPARTMENT_BY_SLUG.get(slug as DepartmentInfo['slug']);
}

export function productsIn(categorySlug: string): Product[] {
  return PRODUCTS.filter((p) => p.category === categorySlug || p.also_categories.includes(categorySlug));
}

export function productsInDepartment(department: string): Product[] {
  return PRODUCTS.filter((p) => p.department === department);
}

export function newArrivals(count = 4): Product[] {
  return [...PRODUCTS].sort((a, b) => b.released.localeCompare(a.released)).slice(0, count);
}

/* Nearest neighbours: same category first, then same department, then anything. */
export function relatedTo(product: Product, count = 4): Product[] {
  const seen = new Set([product.sku]);
  const take = (pool: Product[]) => pool.filter((p) => !seen.has(p.sku) && (seen.add(p.sku), true));
  return [
    ...take(productsIn(product.category)),
    ...take(productsInDepartment(product.department)),
    ...take(PRODUCTS),
  ].slice(0, count);
}

export function totalStock(product: Product): number {
  return product.sizes.reduce((sum, s) => sum + s.stock, 0);
}

/* ── Filtering & sorting ─────────────────────────────────────────────────── */

export type SortKey = 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'name';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Alphabetical' },
];

/* Price bands in minor units. Chosen for an Indian mass-market range, where the
   spread is 349 to 5999 rupees rather than a few hundred pounds. */
export const PRICE_BANDS: { value: string; label: string; min: number; max: number }[] = [
  { value: 'u1000', label: 'Under ₹1,000', min: 0, max: 99_999 },
  { value: '1000-2000', label: '₹1,000 – ₹1,999', min: 100_000, max: 199_999 },
  { value: '2000-3000', label: '₹2,000 – ₹2,999', min: 200_000, max: 299_999 },
  { value: 'o3000', label: '₹3,000 and above', min: 300_000, max: Number.MAX_SAFE_INTEGER },
];

export interface Filters {
  category: string[];
  construction: string[];
  material: string[];
  color: string[];
  sole: string[];
  price: string[];
  inStock: boolean;
}

export const EMPTY_FILTERS: Filters = {
  category: [], construction: [], material: [], color: [], sole: [], price: [], inStock: false,
};

export const FILTER_KEYS = ['category', 'construction', 'material', 'color', 'sole', 'price'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const list = (k: string): string[] => {
    const v = sp[k];
    if (!v) return [];
    return (Array.isArray(v) ? v : v.split(',')).filter(Boolean);
  };
  return {
    category: list('category'),
    construction: list('construction'),
    material: list('material'),
    color: list('color'),
    sole: list('sole'),
    price: list('price'),
    inStock: sp.stock === 'in',
  };
}

export function activeFilterCount(f: Filters): number {
  return FILTER_KEYS.reduce((n, k) => n + f[k].length, 0) + (f.inStock ? 1 : 0);
}

function inBand(price: number, band: string): boolean {
  const b = PRICE_BANDS.find((x) => x.value === band);
  return b ? price >= b.min && price <= b.max : true;
}

export function applyFilters(products: Product[], f: Filters): Product[] {
  return products.filter((p) => {
    if (f.category.length && !f.category.some((category) => p.category === category || p.also_categories.includes(category))) return false;
    if (f.construction.length && !f.construction.includes(p.construction ?? 'none')) return false;
    if (f.material.length && !f.material.includes(p.upper_material)) return false;
    if (f.color.length && !f.color.includes(p.color_family)) return false;
    if (f.sole.length && !f.sole.includes(p.sole_material)) return false;
    if (f.price.length && !f.price.some((b) => inBand(p.price, b))) return false;
    if (f.inStock && totalStock(p) === 0) return false;
    return true;
  });
}

export function applySort(products: Product[], sort: SortKey): Product[] {
  const list = [...products];
  switch (sort) {
    case 'newest': return list.sort((a, b) => b.released.localeCompare(a.released));
    case 'price_asc': return list.sort((a, b) => a.price - b.price);
    case 'price_desc': return list.sort((a, b) => b.price - a.price);
    case 'name': return list.sort((a, b) => a.style_name.localeCompare(b.style_name));
    default: return list;
  }
}

/** Facet counts computed against the *other* active filters, so a facet never
    offers a combination that returns nothing. */
export function facetCounts(products: Product[], f: Filters, key: FilterKey): Map<string, number> {
  const pool = applyFilters(products, { ...f, [key]: [] });
  const counts = new Map<string, number>();
  const bump = (v: string) => counts.set(v, (counts.get(v) ?? 0) + 1);

  for (const p of pool) {
    switch (key) {
      case 'category': [p.category, ...p.also_categories].forEach(bump); break;
      case 'construction': if (p.construction) bump(p.construction); break;
      case 'material': bump(p.upper_material); break;
      case 'color': bump(p.color_family); break;
      case 'sole': bump(p.sole_material); break;
      case 'price': {
        const band = PRICE_BANDS.find((b) => p.price >= b.min && p.price <= b.max);
        if (band) bump(band.value);
        break;
      }
    }
  }
  return counts;
}

/* ── Search ──────────────────────────────────────────────────────────────── */

export function searchProducts(query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);

  const scored = PRODUCTS.map((p) => {
    const category = CATEGORY_BY_SLUG.get(p.category);
    const haystack = [
      p.style_name, p.color_name, p.color_family, p.sku, p.style_code,
      p.department, category?.name ?? '', p.construction ?? '', p.upper_material,
      p.sole_material, p.last_name ?? '', p.tannery ?? '', p.editorial_copy,
    ].join(' ').toLowerCase();

    let score = 0;
    for (const t of terms) {
      if (!haystack.includes(t)) return { p, score: -1 };
      if (p.style_name.toLowerCase().includes(t)) score += 3;
      if ((category?.name ?? '').toLowerCase().includes(t)) score += 2;
      if (p.color_name.toLowerCase().includes(t)) score += 2;
      score += 1;
    }
    return { p, score };
  });

  return scored.filter((s) => s.score >= 0).sort((a, b) => b.score - a.score).map((s) => s.p);
}

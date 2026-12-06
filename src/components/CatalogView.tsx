import type { Product } from '@/data/types.ts';
import {
  applyFilters, applySort, CATEGORIES, facetCounts, GRID_DENSITY, parseFilters,
  PRICE_BANDS, SORT_OPTIONS, type FilterKey, type Filters, type SortKey,
} from '@/lib/catalog.ts';
import {
  COLOR_FAMILY_LABEL, CONSTRUCTION_LABEL, MATERIAL_LABEL, SOLE_LABEL,
} from '@/lib/format.ts';
import { CatalogControls, type FacetGroup } from './CatalogControls.tsx';
import { EmptyState } from './EmptyState.tsx';
import { LoadMore } from './LoadMore.tsx';
import { ProductGrid } from './ProductGrid.tsx';

const PAGE_SIZE = 9;

export type SearchParams = Record<string, string | string[] | undefined>;

const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c.name]),
);
const PRICE_LABEL: Record<string, string> = Object.fromEntries(
  PRICE_BANDS.map((b) => [b.value, b.label]),
);

function buildGroups(pool: Product[], filters: Filters): FacetGroup[] {
  const group = (
    key: FilterKey,
    label: string,
    labels: Record<string, string>,
    /** Price bands read low-to-high, not alphabetically. */
    order?: string[],
  ): FacetGroup => {
    const counts = facetCounts(pool, filters, key);
    const entries = [...counts.entries()];
    entries.sort((a, b) =>
      order
        ? order.indexOf(a[0]) - order.indexOf(b[0])
        : (labels[a[0]] ?? a[0]).localeCompare(labels[b[0]] ?? b[0]),
    );
    return {
      key,
      label,
      options: entries.map(([value, count]) => ({ value, label: labels[value] ?? value, count })),
    };
  };

  return [
    group('category', 'Category', CATEGORY_LABEL),
    group('price', 'Price', PRICE_LABEL, PRICE_BANDS.map((b) => b.value)),
    group('color', 'Colour', COLOR_FAMILY_LABEL),
    group('material', 'Material', MATERIAL_LABEL),
    group('sole', 'Sole', SOLE_LABEL),
    group('construction', 'Construction', CONSTRUCTION_LABEL),
  ].filter((g) => g.options.length > 1);
}

export function CatalogView({
  pool, searchParams, basePath,
}: { pool: Product[]; searchParams: SearchParams; basePath: string }) {
  const filters = parseFilters(searchParams);
  const sort = (typeof searchParams.sort === 'string' ? searchParams.sort : 'featured') as SortKey;
  const shown = Number(searchParams.show) || PAGE_SIZE;

  const filtered = applySort(applyFilters(pool, filters), sort);
  const visible = filtered.slice(0, shown);
  const remaining = filtered.length - visible.length;

  const nextParams = new URLSearchParams(
    Object.entries(searchParams).flatMap(([k, v]) =>
      v === undefined || k === 'show' ? [] : [[k, Array.isArray(v) ? v.join(',') : v]] as [string, string][],
    ),
  );
  nextParams.set('show', String(shown + PAGE_SIZE));

  return (
    <>
      <CatalogControls
        groups={buildGroups(pool, filters)}
        sortOptions={SORT_OPTIONS}
        activeSort={sort}
        resultCount={filtered.length}
        totalCount={pool.length}
        basePath={basePath}
      />

      <div className="section-tight">
        {visible.length === 0 ? (
          <EmptyState
            title="No shoes match those filters."
            body="Widen the width fitting or clear the leather filter — most styles are cut on two lasts only."
            action={{ href: basePath, label: 'Reset filters' }}
          />
        ) : (
          <>
            <ProductGrid products={visible} columns={GRID_DENSITY} eagerCount={GRID_DENSITY} />
            {remaining > 0 && (
              <LoadMore href={`${basePath}?${nextParams.toString()}`} remaining={remaining} />
            )}
          </>
        )}
      </div>
    </>
  );
}

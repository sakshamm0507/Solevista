import { PRODUCTS } from '@/data/catalog.ts';
import { swatchPlaceholder } from '@/lib/placeholder.ts';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ sku: p.sku }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  const product = PRODUCTS.find((p) => p.sku === sku);
  if (!product) return new Response('Not found', { status: 404 });
  return new Response(swatchPlaceholder(product), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      /* Not immutable: these plates are generated from application code, so the
         bytes at a given URL change whenever the generator does. Caching them
         forever means a fixed plate never reaches a browser that saw the broken
         one. Real photography goes through next/image on content-hashed URLs
         and is cached properly. */
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
    },
  });
}

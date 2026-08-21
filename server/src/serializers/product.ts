import type { Prisma } from '@prisma/client';

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: { world: true; variants: true; images: true };
}>;

export const productInclude = {
  world: true,
  variants: true,
  images: true,
} satisfies Prisma.ProductInclude;

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'One Size'];

/** Map a DB product (+ relations) into the shape the front-end already consumes. */
export function serializeProduct(p: ProductWithRelations) {
  const sizes: string[] = [];
  for (const v of p.variants) if (!sizes.includes(v.size)) sizes.push(v.size);
  sizes.sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b));

  const colors = new Map<string, { name: string; hex: string }>();
  for (const v of p.variants) {
    if (!colors.has(v.colorName)) colors.set(v.colorName, { name: v.colorName, hex: v.colorHex });
  }

  const images = [...p.images].sort((a, b) => a.position - b.position).map((i) => i.url);

  return {
    id: p.slug,
    name: p.name,
    category: p.category,
    world: p.world.slug,
    worldName: p.world.name,
    price: p.basePrice / 100,
    originalPrice: p.originalPrice != null ? p.originalPrice / 100 : undefined,
    images,
    description: p.description,
    details: JSON.parse(p.details) as string[],
    sizes,
    colors: [...colors.values()],
    badge: p.badge ?? undefined,
    featured: p.featured,
  };
}

export function serializeWorld(w: {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
}) {
  return {
    slug: w.slug,
    name: w.name,
    tagline: w.tagline,
    description: w.description,
    image: w.image,
  };
}

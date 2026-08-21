import { PrismaClient } from '@prisma/client';
// Seed straight from the front-end catalog — a single source of truth.
// (products.ts only type-imports, which tsx/esbuild strips at runtime.)
import { products, worlds } from '../../src/data/products';

const prisma = new PrismaClient();

const toCents = (n: number) => Math.round(n * 100);
const skuOf = (productId: string, size: string, color: string) =>
  `${productId}-${size}-${color}`.toUpperCase().replace(/[^A-Z0-9]+/g, '-');

async function main() {
  console.log('🌱 Seeding VAMPGEN database…');

  // Idempotent reseed — clear in FK-safe order (keep users/orders).
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.review.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.world.deleteMany();

  // Worlds
  for (const w of worlds) {
    await prisma.world.create({
      data: {
        slug: w.slug,
        name: w.name,
        tagline: w.tagline,
        description: w.description,
        image: w.image,
      },
    });
  }
  const worldRows = await prisma.world.findMany();
  const worldIdBySlug = new Map(worldRows.map((w) => [w.slug, w.id]));

  // Products → images + variants (cartesian of sizes × colours)
  for (const p of products) {
    const worldId = worldIdBySlug.get(p.world);
    if (!worldId) throw new Error(`Unknown world "${p.world}" for product ${p.id}`);

    const product = await prisma.product.create({
      data: {
        slug: p.id,
        name: p.name,
        description: p.description,
        details: JSON.stringify(p.details), // stored as JSON string
        category: p.category,
        worldId,
        basePrice: toCents(p.price),
        originalPrice: p.originalPrice ? toCents(p.originalPrice) : null,
        badge: p.badge ?? null,
        featured: p.featured ?? false,
        images: {
          create: p.images.map((url, i) => ({ url, alt: p.name, position: i })),
        },
        variants: {
          create: p.sizes.flatMap((size) =>
            p.colors.map((color) => ({
              size,
              colorName: color.name,
              colorHex: color.hex,
              sku: skuOf(p.id, size, color.name),
              stock: 8 + Math.floor(Math.random() * 30),
            }))
          ),
        },
      },
      include: { variants: true },
    });
    console.log(`  ✓ ${product.name} — ${product.variants.length} variants`);
  }

  const counts = {
    worlds: await prisma.world.count(),
    products: await prisma.product.count(),
    variants: await prisma.variant.count(),
    images: await prisma.productImage.count(),
  };
  console.log('✅ Seed complete:', counts);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error('❌ Seed failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });

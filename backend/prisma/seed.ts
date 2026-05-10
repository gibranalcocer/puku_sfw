import "dotenv/config";
import { PrismaClient, Role, ProductStatus } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

const IMG = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

// ── V3 Bi-niche categories ────────────────────────────────────────────────────
const categories = [
  {
    slug: "prints",
    name: "3D Line Art",
    tagline: "Gallery-quality. No compromise.",
    description:
      "Archival 3D line art prints on 300gsm cotton rag. Precise, minimal, architectural — curated for discerning walls.",
    coverImage: IMG("photo-1541961017774-22349e4a1262"),
    accent: "#c9a84c",
    sortOrder: 0,
  },
  {
    slug: "nsfw",
    name: "3D Models",
    tagline: "Bold form. Boundary-pushing.",
    description:
      "Expressive 3D model prints for private spaces. Same archival quality — zero artistic restraint.",
    coverImage: IMG("photo-1558618666-fcd25c85cd64"),
    accent: "#9b6bae",
    sortOrder: 1,
  },
];

// ── Sample products ───────────────────────────────────────────────────────────
const products: Array<{
  slug: string;
  name: string;
  category: string;
  priceCents: number;
  compareAtCents?: number;
  description: string;
  image?: string;
  tags?: string[];
}> = [
  // prints
  {
    slug: "void-study-i",
    name: "Void Study I",
    category: "prints",
    priceCents: 349900,
    description: "Deep-field abstract in carbon and silver. 50×70cm, 300gsm cotton rag.",
    image: IMG("photo-1541961017774-22349e4a1262"),
    tags: ["bestseller"],
  },
  {
    slug: "rift-series-ii",
    name: "Rift Series II",
    category: "prints",
    priceCents: 249900,
    compareAtCents: 299900,
    description: "Layered geological study. Cool slate tones, razor-sharp detail.",
    image: IMG("photo-1567359781514-3b964e2b04d6"),
    tags: ["sale"],
  },
  {
    slug: "aurelius",
    name: "Aurelius Portrait",
    category: "prints",
    priceCents: 449900,
    description: "Gold-leaf editorial portrait. Museum archival inks, limited to 50 prints.",
    image: IMG("photo-1578662996442-48f60103fc96"),
    tags: ["limited"],
  },
  {
    slug: "nocturne-iv",
    name: "Nocturne IV",
    category: "prints",
    priceCents: 199900,
    description: "Night cityscape abstraction. Matte finish on fine-art paper.",
    image: IMG("photo-1480714378408-67cf0d13bc1b"),
    tags: ["new"],
  },
  // nsfw
  {
    slug: "velvet-no1",
    name: "Velvet No.1",
    category: "nsfw",
    priceCents: 399900,
    description: "Intimate figure study in warm shadow. 50×70cm, discreet packaging.",
    image: IMG("photo-1558618666-fcd25c85cd64"),
    tags: ["bestseller"],
  },
  {
    slug: "crimson-study",
    name: "Crimson Study",
    category: "nsfw",
    priceCents: 299900,
    description: "Dramatic chiaroscuro figure. Deep crimson and obsidian tones.",
    image: IMG("photo-1516483638261-f4dbaf036963"),
    tags: ["new"],
  },
  {
    slug: "midnight-form",
    name: "Midnight Form",
    category: "nsfw",
    priceCents: 349900,
    compareAtCents: 399900,
    description: "Abstract figurative — negative space on satin-matte paper.",
    image: IMG("photo-1557053910-d9eadeed1c58"),
    tags: ["sale"],
  },
  {
    slug: "aureole",
    name: "Aureole",
    category: "nsfw",
    priceCents: 499900,
    description: "Gold-tone figurative study. Limited to 25 prints, signed.",
    image: IMG("photo-1578662996442-48f60103fc96"),
    tags: ["limited"],
  },
];

async function main() {
  console.log("→ seeding tenant: puku");

  const tenant = await prisma.tenant.upsert({
    where: { slug: "puku" },
    update: {
      name: "Puku Prints",
      theme: {
        primary: "#0a0a0b",
        accent: "#c9a84c",
        background: "#0a0a0b",
        font: "Cormorant Garamond + Inter",
        tagline: "Art without limits.",
      },
    },
    create: {
      slug: "puku",
      name: "Puku Prints",
      domain: "puku.localhost",
      theme: {
        primary: "#0a0a0b",
        accent: "#c9a84c",
        background: "#0a0a0b",
        font: "Cormorant Garamond + Inter",
        tagline: "Art without limits.",
      },
    },
  });

  console.log("→ seeding V3 bi-niche categories");
  const categoryRows = await Promise.all(
    categories.map((c) =>
      prisma.category.upsert({
        where: { tenantId_slug: { tenantId: tenant.id, slug: c.slug } },
        update: {
          name: c.name,
          tagline: c.tagline,
          description: c.description,
          coverImage: c.coverImage,
          accent: c.accent,
          sortOrder: c.sortOrder,
        },
        create: {
          tenantId: tenant.id,
          slug: c.slug,
          name: c.name,
          tagline: c.tagline,
          description: c.description,
          coverImage: c.coverImage,
          accent: c.accent,
          sortOrder: c.sortOrder,
        },
      }),
    ),
  );
  const categoryBySlug = new Map(categoryRows.map((c) => [c.slug, c]));

  console.log("→ seeding V3 products");
  for (const p of products) {
    const cat = categoryBySlug.get(p.category);
    if (!cat) continue;
    await prisma.product.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: p.slug } },
      update: {
        name: p.name,
        description: p.description,
        priceCents: p.priceCents,
        compareAtCents: p.compareAtCents ?? null,
        images: [{ url: p.image ?? "", alt: p.name }],
        attributes: { tags: p.tags ?? [] },
        categoryId: cat.id,
      },
      create: {
        tenantId: tenant.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        priceCents: p.priceCents,
        compareAtCents: p.compareAtCents ?? null,
        currency: "INR",
        images: [{ url: p.image ?? "", alt: p.name }],
        attributes: { tags: p.tags ?? [] },
        status: ProductStatus.ACTIVE,
        inventory: 50,
        categoryId: cat.id,
      },
    });
  }

  console.log("→ seeding admin user");
  const adminPassword = await argon2.hash("Admin12345!", { type: argon2.argon2id });
  const admin = await prisma.user.upsert({
    where: { email: "admin@puku.test" },
    update: { passwordHash: adminPassword },
    create: { email: "admin@puku.test", passwordHash: adminPassword, name: "Puku Admin" },
  });

  await prisma.membership.upsert({
    where: { userId_tenantId: { userId: admin.id, tenantId: tenant.id } },
    update: { role: Role.SUPERADMIN },
    create: { userId: admin.id, tenantId: tenant.id, role: Role.SUPERADMIN },
  });

  console.log("✓ V3 seed complete");
  console.log(`  tenant: ${tenant.slug}`);
  console.log(`  categories: ${categoryRows.length} (prints, nsfw)`);
  console.log(`  products: ${products.length}`);
  console.log(`  admin: admin@puku.test / Admin12345!`);
}

main()
  .catch((err) => { console.error(err); process.exit(1); })
  .finally(() => prisma.$disconnect());

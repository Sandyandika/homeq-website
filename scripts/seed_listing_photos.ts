import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORY_PHOTO_POOLS: Record<string, string[]> = {
  Rumah: [
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1540518614846-7ede433c4ef0?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1400&q=85",
  ],
  Apartemen: [
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=85",
  ],
  Ruko: [
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1400&q=85",
  ],
  Kavling: [
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
  ],
};

async function main() {
  const listings = await prisma.listing.findMany({
    select: {
      id: true,
      listingCode: true,
      propertyCategory: true,
      _count: { select: { photos: true } },
    },
    orderBy: { id: "asc" },
  });

  let updatedCount = 0;
  let totalPhotosAdded = 0;

  for (let i = 0; i < listings.length; i++) {
    const listing = listings[i];
    if (listing._count.photos > 0) continue;

    const pool =
      CATEGORY_PHOTO_POOLS[listing.propertyCategory] ||
      CATEGORY_PHOTO_POOLS.Rumah;
    const count = Math.min(6, pool.length);
    const photosData = [];
    for (let j = 0; j < count; j++) {
      photosData.push({
        listingId: listing.id,
        photoUrl: pool[(i + j) % pool.length],
        sortOrder: j + 1,
      });
    }

    await prisma.listingPhoto.createMany({ data: photosData });
    updatedCount += 1;
    totalPhotosAdded += photosData.length;
  }

  console.log(
    `Selesai: ${totalPhotosAdded} foto ditambahkan untuk ${updatedCount} listing.`
  );
}

main()
  .catch((error) => {
    console.error("Gagal seed foto listing:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import {
  PrismaClient,
  AdminListingStatus,
  AvailabilityStatus,
  BankProjectScope,
  RankingCategory,
  RentPeriod,
  TransactionType,
  UserRole,
} from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const agentPassword = process.env.SEED_AGENT_PASSWORD;
  if (!adminPassword || !agentPassword) {
    throw new Error(
      "SEED_ADMIN_PASSWORD and SEED_AGENT_PASSWORD must be set before seeding."
    );
  }

  // 1. Seed Admin & sample Agent/Member users
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@homeq.id" },
    update: {
      passwordHash: hashPassword(adminPassword),
      isActive: true,
    },
    create: {
      name: "Super Admin HomeQ",
      email: "admin@homeq.id",
      phone: "081100000001",
      passwordHash: hashPassword(adminPassword),
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  const agentUser1 = await prisma.user.upsert({
    where: { email: "agent1@homeq.id" },
    update: {
      passwordHash: hashPassword(agentPassword),
      isActive: true,
    },
    create: {
      name: "Rizky Pratama",
      email: "agent1@homeq.id",
      phone: "081260001101",
      passwordHash: hashPassword(agentPassword),
      role: UserRole.AGENT,
      isActive: true,
    },
  });

  // 2. Seed Program Suku Bunga Bank (BCA & BRI)
  const existingBanks = await prisma.bankKprProgram.count();
  if (existingBanks === 0) {
    await prisma.bankKprProgram.createMany({
      data: [
        {
          bankName: "BCA",
          programName: "BCA KPR Fix 3 Tahun",
          projectScope: BankProjectScope.GENERAL,
          fixedRatePercent: 4.5,
          fixedYears: 3,
          floatingRatePercent: 11.0,
          minTenorYears: 5,
          maxTenorYears: 25,
          isActive: true,
        },
        {
          bankName: "BCA",
          programName: "BCA KPR Fix 5 Tahun",
          projectScope: BankProjectScope.GENERAL,
          fixedRatePercent: 5.75,
          fixedYears: 5,
          floatingRatePercent: 11.0,
          minTenorYears: 8,
          maxTenorYears: 25,
          isActive: true,
        },
        {
          bankName: "BRI",
          programName: "BRI KPR Reguler Fix 3 Tahun",
          projectScope: BankProjectScope.GENERAL,
          fixedRatePercent: 4.75,
          fixedYears: 3,
          floatingRatePercent: 11.25,
          minTenorYears: 5,
          maxTenorYears: 25,
          isActive: true,
        },
        {
          bankName: "BRI",
          programName: "BRI KPR Khusus Developer Rekanan (Ciputra / Agung Sedayu / Podomoro)",
          projectScope: BankProjectScope.SPECIAL,
          fixedRatePercent: 3.99,
          fixedYears: 3,
          floatingRatePercent: 10.75,
          minTenorYears: 5,
          maxTenorYears: 30,
          isActive: true,
        },
      ],
    });
  }

  // 3. Seed 5 Master Agen
  const agentsSeed = [
    {
      agentCode: "TP-AG01",
      fullName: "Rizky Pratama",
      teamName: "Times Property Alpha",
      whatsappNumber: "6281260001101",
      userId: agentUser1.id,
    },
    {
      agentCode: "TP-AG02",
      fullName: "Nadia Kusuma",
      teamName: "Times Property Elite",
      whatsappNumber: "6281260001102",
      userId: null,
    },
    {
      agentCode: "TP-AG03",
      fullName: "Hendrik Wijaya",
      teamName: "Times Property Medan",
      whatsappNumber: "6281260001103",
      userId: null,
    },
    {
      agentCode: "TP-AG04",
      fullName: "Siti Rahmawati",
      teamName: "Times Property Jabodetabek",
      whatsappNumber: "6281260001104",
      userId: null,
    },
    {
      agentCode: "TP-AG05",
      fullName: "Daniel Tanoto",
      teamName: "Times Property Commercial",
      whatsappNumber: "6281260001105",
      userId: null,
    },
  ];

  const agents = [];
  for (const ag of agentsSeed) {
    const saved = await prisma.agentProfile.upsert({
      where: { agentCode: ag.agentCode },
      update: {
        fullName: ag.fullName,
        teamName: ag.teamName,
        whatsappNumber: ag.whatsappNumber,
      },
      create: ag,
    });
    agents.push(saved);
  }

  // 4. Seed Proyek & Cluster
  const projectsData = [
    {
      name: "CitraLand Gama City",
      developerName: "Ciputra Group",
      location: "Medan",
      clusters: ["Dempsey", "Cumberland", "Vireo"],
    },
    {
      name: "Podomoro City Deli",
      developerName: "Agung Podomoro Land",
      location: "Medan",
      clusters: ["Liberty", "Tribeca"],
    },
    {
      name: "Summarecon Serpong",
      developerName: "Summarecon Agung",
      location: "Tangerang",
      clusters: ["Maxwell", "Tesla", "Carson"],
    },
    {
      name: "PIK 2 Sedayu Indo City",
      developerName: "Agung Sedayu Group",
      location: "Jakarta Utara",
      clusters: ["Osaka", "Manhattan", "Pantai Pasir Putih"],
    },
    {
      name: "Pakuwon City",
      developerName: "Pakuwon Jati",
      location: "Surabaya",
      clusters: ["Long Beach", "Grand Island"],
    },
    {
      name: "Kota Baru Parahyangan",
      developerName: "Belaputra Intiland",
      location: "Bandung Barat",
      clusters: ["Tatar Wangsakerta", "Tatar Nayapati"],
    },
  ];

  const clusterMap = new Map<string, { projectId: number; clusterId: number }>();
  for (const p of projectsData) {
    const project = await prisma.project.upsert({
      where: { name: p.name },
      update: { location: p.location, developerName: p.developerName },
      create: {
        name: p.name,
        developerName: p.developerName,
        location: p.location,
        description: `Kawasan hunian dan komersial unggulan ${p.name} di ${p.location}.`,
      },
    });
    for (const cName of p.clusters) {
      const cluster = await prisma.cluster.upsert({
        where: { projectId_name: { projectId: project.id, name: cName } },
        update: {},
        create: { projectId: project.id, name: cName },
      });
      clusterMap.set(`${p.name}::${cName}`, {
        projectId: project.id,
        clusterId: cluster.id,
      });
    }
  }

  // 5. Seed 30 Data Listing (Tanpa Gambar)
  const listingsSeed: {
    code: string;
    project: string;
    cluster: string;
    titleType: string;
    typeCode: string;
    category: string;
    tx: TransactionType;
    rentPeriod: RentPeriod | null;
    dim: string;
    lt: number;
    lb: number;
    floors: number;
    kt: number;
    km: number;
    price: number;
    minDp: number;
    status: AdminListingStatus;
    avail: AvailabilityStatus;
    promo: boolean;
    promoText: string | null;
    agentIdx: number;
  }[] = [
    { code: "HQ-SEED-01", project: "CitraLand Gama City", cluster: "Dempsey", titleType: "Tipe Amethyst 8x15", typeCode: "AMY-815", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "8x15", lt: 120, lb: 145, floors: 2, kt: 3, km: 2, price: 2150000000, minDp: 215000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Free BPHTB & Smart Door Lock", agentIdx: 0 },
    { code: "HQ-SEED-02", project: "CitraLand Gama City", cluster: "Dempsey", titleType: "Tipe Sapphire 9x16", typeCode: "SAP-916", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "9x16", lt: 144, lb: 180, floors: 2, kt: 4, km: 3, price: 2680000000, minDp: 268000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 1 },
    { code: "HQ-SEED-03", project: "CitraLand Gama City", cluster: "Cumberland", titleType: "Tipe Emerald 10x18", typeCode: "EMR-1018", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "10x18", lt: 180, lb: 230, floors: 2, kt: 4, km: 4, price: 3450000000, minDp: 345000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Subsidi KPR 1% + Canopy", agentIdx: 2 },
    { code: "HQ-SEED-04", project: "CitraLand Gama City", cluster: "Vireo", titleType: "Tipe Compact 6x12", typeCode: "VIR-612", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "6x12", lt: 72, lb: 85, floors: 2, kt: 3, km: 2, price: 1250000000, minDp: 125000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 0 },
    { code: "HQ-SEED-05", project: "CitraLand Gama City", cluster: "Vireo", titleType: "Ruko Boulevard 5x15", typeCode: "RUK-515", category: "Ruko", tx: "SALE", rentPeriod: null, dim: "5x15", lt: 75, lb: 210, floors: 3, kt: 0, km: 3, price: 2950000000, minDp: 450000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Cashback 50 Juta", agentIdx: 4 },
    { code: "HQ-SEED-06", project: "Podomoro City Deli", cluster: "Liberty", titleType: "Apartemen 1BR City View", typeCode: "LIB-1BR", category: "Apartemen", tx: "SALE", rentPeriod: null, dim: "6x7", lt: 42, lb: 42, floors: 1, kt: 1, km: 1, price: 980000000, minDp: 98000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Fully Furnished Ready Huni", agentIdx: 2 },
    { code: "HQ-SEED-07", project: "Podomoro City Deli", cluster: "Liberty", titleType: "Apartemen 2BR Corner", typeCode: "LIB-2BR", category: "Apartemen", tx: "RENT", rentPeriod: "YEARLY", dim: "8x9", lt: 72, lb: 72, floors: 1, kt: 2, km: 1, price: 85000000, minDp: 15000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 2 },
    { code: "HQ-SEED-08", project: "Podomoro City Deli", cluster: "Tribeca", titleType: "Apartemen 3BR Executive", typeCode: "TRB-3BR", category: "Apartemen", tx: "SALE", rentPeriod: null, dim: "10x11", lt: 110, lb: 110, floors: 1, kt: 3, km: 2, price: 2450000000, minDp: 245000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 1 },
    { code: "HQ-SEED-09", project: "Podomoro City Deli", cluster: "Tribeca", titleType: "Studio Modern High Floor", typeCode: "TRB-STD", category: "Apartemen", tx: "RENT", rentPeriod: "MONTHLY", dim: "5x6", lt: 30, lb: 30, floors: 1, kt: 1, km: 1, price: 6500000, minDp: 6500000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 3 },
    { code: "HQ-SEED-10", project: "Summarecon Serpong", cluster: "Maxwell", titleType: "Tipe L7x12 Modern", typeCode: "MXW-712", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "7x12", lt: 84, lb: 105, floors: 2, kt: 3, km: 2, price: 1850000000, minDp: 185000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Free Biaya Akad & AJB", agentIdx: 3 },
    { code: "HQ-SEED-11", project: "Summarecon Serpong", cluster: "Maxwell", titleType: "Tipe L8x14 Hoek", typeCode: "MXW-814", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "8x14", lt: 112, lb: 148, floors: 2, kt: 4, km: 3, price: 2520000000, minDp: 252000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 3 },
    { code: "HQ-SEED-12", project: "Summarecon Serpong", cluster: "Tesla", titleType: "Tipe 6x12 Minimalis", typeCode: "TSL-612", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "6x12", lt: 72, lb: 79, floors: 2, kt: 2, km: 2, price: 1420000000, minDp: 142000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "DP 5% Langsung Akad", agentIdx: 1 },
    { code: "HQ-SEED-13", project: "Summarecon Serpong", cluster: "Tesla", titleType: "Tipe 7x12 Sewa Tahunan", typeCode: "TSL-712R", category: "Rumah", tx: "RENT", rentPeriod: "YEARLY", dim: "7x12", lt: 84, lb: 95, floors: 2, kt: 3, km: 2, price: 68000000, minDp: 10000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 3 },
    { code: "HQ-SEED-14", project: "Summarecon Serpong", cluster: "Carson", titleType: "Tipe 9x16 Luxury", typeCode: "CRS-916", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "9x16", lt: 144, lb: 192, floors: 2, kt: 4, km: 4, price: 3250000000, minDp: 325000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 0 },
    { code: "HQ-SEED-15", project: "PIK 2 Sedayu Indo City", cluster: "Osaka", titleType: "Tipe 4.5x10 Millennial", typeCode: "OSK-4510", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "4.5x10", lt: 45, lb: 68, floors: 2, kt: 2, km: 2, price: 1180000000, minDp: 118000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Cicilan Mulai 7 Jutaan/bln", agentIdx: 3 },
    { code: "HQ-SEED-16", project: "PIK 2 Sedayu Indo City", cluster: "Osaka", titleType: "Tipe 6x12 Garden", typeCode: "OSK-612", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "6x12", lt: 72, lb: 105, floors: 2, kt: 3, km: 2, price: 1790000000, minDp: 179000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 4 },
    { code: "HQ-SEED-17", project: "PIK 2 Sedayu Indo City", cluster: "Manhattan", titleType: "Ruko SOHO 5x16", typeCode: "MNH-516", category: "Ruko", tx: "SALE", rentPeriod: null, dim: "5x16", lt: 80, lb: 280, floors: 4, kt: 0, km: 4, price: 4850000000, minDp: 725000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Gratis IPKL 1 Tahun", agentIdx: 4 },
    { code: "HQ-SEED-18", project: "PIK 2 Sedayu Indo City", cluster: "Pantai Pasir Putih", titleType: "Kavling Siap Bangun 10x20", typeCode: "PPP-1020", category: "Kavling", tx: "SALE", rentPeriod: null, dim: "10x20", lt: 200, lb: 0, floors: 0, kt: 0, km: 0, price: 3600000000, minDp: 540000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 1 },
    { code: "HQ-SEED-19", project: "Pakuwon City", cluster: "Long Beach", titleType: "Tipe 8x15 Classic", typeCode: "LGB-815", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "8x15", lt: 120, lb: 155, floors: 2, kt: 3, km: 3, price: 2350000000, minDp: 235000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 1 },
    { code: "HQ-SEED-20", project: "Pakuwon City", cluster: "Grand Island", titleType: "Tipe 10x20 Waterfront", typeCode: "GRI-1020", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "10x20", lt: 200, lb: 265, floors: 2, kt: 4, km: 4, price: 4650000000, minDp: 465000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Bonus AC Setiap Kamar", agentIdx: 2 },
    { code: "HQ-SEED-21", project: "Kota Baru Parahyangan", cluster: "Tatar Wangsakerta", titleType: "Tipe 8x16 Asri", typeCode: "TWK-816", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "8x16", lt: 128, lb: 140, floors: 2, kt: 3, km: 2, price: 1950000000, minDp: 195000000, status: "PUBLISHED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 0 },
    { code: "HQ-SEED-22", project: "Kota Baru Parahyangan", cluster: "Tatar Nayapati", titleType: "Tipe 9x18 Villa", typeCode: "TNP-918", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "9x18", lt: 162, lb: 205, floors: 2, kt: 4, km: 3, price: 2890000000, minDp: 289000000, status: "PUBLISHED", avail: "AVAILABLE", promo: true, promoText: "Free Solar Water Heater", agentIdx: 3 },
    // Non-PUBLISHED items for testing Admin workflow (APPROVED, DRAFT, ARCHIVED)
    { code: "HQ-SEED-23", project: "CitraLand Gama City", cluster: "Dempsey", titleType: "Tipe Ruby 7x15 (Pending Publish)", typeCode: "RBY-715", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "7x15", lt: 105, lb: 125, floors: 2, kt: 3, km: 2, price: 1890000000, minDp: 189000000, status: "APPROVED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 0 },
    { code: "HQ-SEED-24", project: "Summarecon Serpong", cluster: "Maxwell", titleType: "Tipe L9x15 (Approved)", typeCode: "MXW-915", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "9x15", lt: 135, lb: 175, floors: 2, kt: 4, km: 3, price: 2790000000, minDp: 279000000, status: "APPROVED", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 3 },
    { code: "HQ-SEED-25", project: "PIK 2 Sedayu Indo City", cluster: "Manhattan", titleType: "Ruko Waterfront 6x15", typeCode: "MNH-615", category: "Ruko", tx: "SALE", rentPeriod: null, dim: "6x15", lt: 90, lb: 300, floors: 4, kt: 0, km: 4, price: 5200000000, minDp: 780000000, status: "APPROVED", avail: "AVAILABLE", promo: true, promoText: "Promo Launching", agentIdx: 4 },
    { code: "HQ-SEED-26", project: "Pakuwon City", cluster: "Long Beach", titleType: "Tipe 6x15 Draft", typeCode: "LGB-615", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "6x15", lt: 90, lb: 110, floors: 2, kt: 3, km: 2, price: 1650000000, minDp: 165000000, status: "DRAFT", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 1 },
    { code: "HQ-SEED-27", project: "Kota Baru Parahyangan", cluster: "Tatar Wangsakerta", titleType: "Kavling Sudut 12x20 Draft", typeCode: "TWK-1220", category: "Kavling", tx: "SALE", rentPeriod: null, dim: "12x20", lt: 240, lb: 0, floors: 0, kt: 0, km: 0, price: 2400000000, minDp: 360000000, status: "DRAFT", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 2 },
    { code: "HQ-SEED-28", project: "Podomoro City Deli", cluster: "Liberty", titleType: "Apartemen Penthouse Draft", typeCode: "LIB-PH", category: "Apartemen", tx: "SALE", rentPeriod: null, dim: "12x15", lt: 180, lb: 180, floors: 1, kt: 3, km: 3, price: 4200000000, minDp: 630000000, status: "DRAFT", avail: "AVAILABLE", promo: false, promoText: null, agentIdx: 2 },
    { code: "HQ-SEED-29", project: "CitraLand Gama City", cluster: "Cumberland", titleType: "Tipe Old Stock 8x15 (Sold)", typeCode: "CMB-815", category: "Rumah", tx: "SALE", rentPeriod: null, dim: "8x15", lt: 120, lb: 140, floors: 2, kt: 3, km: 2, price: 1990000000, minDp: 199000000, status: "ARCHIVED", avail: "SOLD", promo: false, promoText: null, agentIdx: 0 },
    { code: "HQ-SEED-30", project: "Summarecon Serpong", cluster: "Carson", titleType: "Tipe Lama 7x12 (Rented)", typeCode: "CRS-712", category: "Rumah", tx: "RENT", rentPeriod: "YEARLY", dim: "7x12", lt: 84, lb: 98, floors: 2, kt: 3, km: 2, price: 72000000, minDp: 10000000, status: "ARCHIVED", avail: "RENTED", promo: false, promoText: null, agentIdx: 3 },
  ];

  const createdListings = [];
  for (const item of listingsSeed) {
    const loc = clusterMap.get(`${item.project}::${item.cluster}`);
    if (!loc) continue;
    const saved = await prisma.listing.upsert({
      where: { listingCode: item.code },
      update: {},
      create: {
        listingCode: item.code,
        projectId: loc.projectId,
        clusterId: loc.clusterId,
        agentId: agents[item.agentIdx].id,
        titleType: item.titleType,
        typeCode: item.typeCode,
        propertyCategory: item.category,
        transactionType: item.tx,
        rentPeriod: item.rentPeriod,
        landDimension: item.dim,
        landArea: item.lt,
        buildingArea: item.lb,
        floors: item.floors,
        bedrooms: item.kt,
        bathrooms: item.km,
        facilities: ["One Gate System", "Security 24 Jam", "Clubhouse"],
        basePrice: item.price,
        minDp: item.minDp,
        priceSource: "Developer Pricelist 2026",
        isPriceConfirmed: item.status !== "DRAFT",
        availabilityStatus: item.avail,
        adminStatus: item.status,
        paymentMethods: item.tx === "RENT" ? ["CASH"] : ["CASH", "KPR", "INSTALLMENT"],
        installmentTenor: item.tx === "RENT" ? null : 24,
        installmentDp: item.tx === "RENT" ? null : item.minDp,
        isPromo: item.promo,
        promoDetails: item.promoText,
        notes: "Data seed untuk pengujian tanpa foto.",
      },
    });
    createdListings.push(saved);
  }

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

  // 5b. Seed beberapa foto galeri per listing jika listing belum memiliki foto
  for (let i = 0; i < createdListings.length; i++) {
    const listing = createdListings[i];
    const existingPhotos = await prisma.listingPhoto.count({
      where: { listingId: listing.id },
    });
    if (existingPhotos > 0) continue;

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
  }

  // 6. Seed 4 Highlight aktif dari listing PUBLISHED
  const existingHighlights = await prisma.listingHighlight.count();
  if (existingHighlights === 0) {
    const publishedPromos = createdListings
      .filter((l) => l.adminStatus === "PUBLISHED" && l.isPromo)
      .slice(0, 4);
    const today = new Date();
    const nextMonth = new Date(today);
    nextMonth.setDate(today.getDate() + 30);

    for (let i = 0; i < publishedPromos.length; i++) {
      await prisma.listingHighlight.create({
        data: {
          listingId: publishedPromos[i].id,
          startDate: today,
          endDate: nextMonth,
          sortOrder: i + 1,
          isActive: true,
        },
      });
    }
  }

  // 7. Seed sample Peringkat Agent (4 kategori terpisah)
  const existingRankings = await prisma.agentRanking.count();
  if (existingRankings === 0) {
    const today = new Date();
    const categories: RankingCategory[] = [
      "BEST_LISTING",
      "BEST_UNIT",
      "BEST_ACHIEVEMENT",
      "BEST_SELLING",
    ];
    for (let i = 0; i < agents.length; i++) {
      for (const cat of categories) {
        await prisma.agentRanking.create({
          data: {
            agentId: agents[i].id,
            category: cat,
            metricValue: 10 + (agents.length - i) * 5,
            periodLabel: "Desember 2026",
            recordedDate: today,
            createdById: adminUser.id,
          },
        });
      }
    }
  }

  // 8. Seed sample Report Kerja Admin
  const existingReports = await prisma.adminWorkReport.count();
  if (existingReports === 0) {
    const today = new Date();
    await prisma.adminWorkReport.createMany({
      data: [
        {
          reportDate: today,
          taskTitle: "Verifikasi pricelist developer CitraLand Gama City",
          status: "Selesai",
          isCompleted: true,
          adminId: adminUser.id,
        },
        {
          reportDate: today,
          taskTitle: "Upload foto WebP untuk 30 listing seed awal",
          status: "Belum dikerjakan",
          isCompleted: false,
          adminId: adminUser.id,
        },
        {
          reportDate: today,
          taskTitle: "Update suku bunga promo KPR akhir tahun",
          status: "Selesai",
          isCompleted: true,
          adminId: adminUser.id,
        },
      ],
    });
  }

  console.log(`Seed HomeQ selesai: ${createdListings.length} listing, ${agents.length} agen.`);
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

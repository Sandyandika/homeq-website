import {
  AdminListingStatus,
  AvailabilityStatus,
  TransactionType,
  UserRole,
} from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createListingSchema = z.object({
  projectId: z.coerce.number().int().positive("Pilih proyek terlebih dahulu."),
  titleType: z.string().trim().min(2, "Judul/tipe properti wajib diisi.").max(180),
  propertyCategory: z.string().trim().min(2, "Kategori wajib diisi.").max(60),
  transactionType: z.nativeEnum(TransactionType).default(TransactionType.SALE),
  basePrice: z.coerce.number().positive("Harga dasar harus lebih dari 0."),
  landArea: z.coerce.number().nonnegative().optional(),
  buildingArea: z.coerce.number().nonnegative().optional(),
  bedrooms: z.coerce.number().int().nonnegative().optional(),
  bathrooms: z.coerce.number().int().nonnegative().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function GET() {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const [agentProfile, projects] = await Promise.all([
      prisma.agentProfile.findUnique({
        where: { userId: guard.user.id },
        select: { id: true },
      }),
      prisma.project.findMany({
        select: { id: true, name: true, location: true },
        orderBy: { name: "asc" },
      }),
    ]);

    if (!agentProfile) {
      return NextResponse.json({ listings: [], projects, hasProfile: false });
    }

    const listings = await prisma.listing.findMany({
      where: { agentId: agentProfile.id },
      orderBy: [{ updatedAt: "desc" }],
      select: {
        id: true,
        listingCode: true,
        titleType: true,
        propertyCategory: true,
        transactionType: true,
        basePrice: true,
        landArea: true,
        buildingArea: true,
        bedrooms: true,
        bathrooms: true,
        availabilityStatus: true,
        adminStatus: true,
        notes: true,
        updatedAt: true,
        project: {
          select: { id: true, name: true, location: true },
        },
      },
    });

    return NextResponse.json({
      hasProfile: true,
      projects,
      listings: listings.map((item) => ({
        ...item,
        basePrice: Number(item.basePrice),
        landArea: item.landArea ? Number(item.landArea) : null,
        buildingArea: item.buildingArea ? Number(item.buildingArea) : null,
      })),
    });
  } catch (error) {
    console.error("[api/agent/listings GET]", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar listing." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const agentProfile = await prisma.agentProfile.findUnique({
      where: { userId: guard.user.id },
      select: { id: true, agentCode: true },
    });

    if (!agentProfile) {
      return NextResponse.json(
        { error: "Akun Anda belum terhubung dengan profil agen." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data listing tidak valid." },
        { status: 400 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: parsed.data.projectId },
      select: { id: true },
    });
    if (!project) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    const listingCode = `AGT-${agentProfile.agentCode}-${Date.now().toString(36).toUpperCase()}`.slice(0, 60);

    const created = await prisma.listing.create({
      data: {
        listingCode,
        projectId: parsed.data.projectId,
        agentId: agentProfile.id,
        titleType: parsed.data.titleType,
        propertyCategory: parsed.data.propertyCategory,
        transactionType: parsed.data.transactionType,
        basePrice: parsed.data.basePrice,
        landArea: parsed.data.landArea,
        buildingArea: parsed.data.buildingArea,
        bedrooms: parsed.data.bedrooms,
        bathrooms: parsed.data.bathrooms,
        notes: parsed.data.notes || null,
        availabilityStatus: AvailabilityStatus.AVAILABLE,
        adminStatus: AdminListingStatus.DRAFT,
        paymentMethods: ["Cash", "KPR"],
      },
      select: {
        id: true,
        listingCode: true,
        titleType: true,
        propertyCategory: true,
        transactionType: true,
        basePrice: true,
        landArea: true,
        buildingArea: true,
        bedrooms: true,
        bathrooms: true,
        availabilityStatus: true,
        adminStatus: true,
        notes: true,
        updatedAt: true,
        project: {
          select: { id: true, name: true, location: true },
        },
      },
    });

    return NextResponse.json(
      {
        listing: {
          ...created,
          basePrice: Number(created.basePrice),
          landArea: created.landArea ? Number(created.landArea) : null,
          buildingArea: created.buildingArea ? Number(created.buildingArea) : null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[api/agent/listings POST]", error);
    return NextResponse.json(
      { error: "Gagal menambahkan listing." },
      { status: 500 }
    );
  }
}

import { AvailabilityStatus, UserRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchListingSchema = z.object({
  availabilityStatus: z.nativeEnum(AvailabilityStatus).optional(),
  basePrice: z.coerce.number().positive("Harga dasar harus lebih dari 0.").optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const listingId = Number(id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
      return NextResponse.json(
        { error: "ID listing tidak valid." },
        { status: 400 }
      );
    }

    const agentProfile = await prisma.agentProfile.findUnique({
      where: { userId: guard.user.id },
      select: { id: true },
    });

    if (!agentProfile) {
      return NextResponse.json(
        { error: "Akun Anda belum terhubung dengan profil agen." },
        { status: 403 }
      );
    }

    const existing = await prisma.listing.findFirst({
      where: { id: listingId, agentId: agentProfile.id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Listing tidak ditemukan atau bukan milik Anda." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = patchListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pembaruan tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.listing.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.availabilityStatus
          ? { availabilityStatus: parsed.data.availabilityStatus }
          : {}),
        ...(parsed.data.basePrice !== undefined
          ? { basePrice: parsed.data.basePrice }
          : {}),
        ...(parsed.data.notes !== undefined
          ? { notes: parsed.data.notes || null }
          : {}),
      },
      select: {
        id: true,
        availabilityStatus: true,
        basePrice: true,
        notes: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      listing: {
        ...updated,
        basePrice: Number(updated.basePrice),
      },
    });
  } catch (error) {
    console.error("[api/agent/listings/[id] PATCH]", error);
    return NextResponse.json(
      { error: "Gagal memperbarui listing." },
      { status: 500 }
    );
  }
}

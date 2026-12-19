import { UserRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(150),
  teamName: z.string().trim().min(2, "Nama tim minimal 2 karakter.").max(120),
  whatsappNumber: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp tidak valid.")
    .max(30),
  photoUrl: z
    .string()
    .trim()
    .url("URL foto harus valid.")
    .max(500)
    .optional()
    .or(z.literal("")),
});

export async function GET() {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const profile = await prisma.agentProfile.findUnique({
      where: { userId: guard.user.id },
      select: {
        id: true,
        agentCode: true,
        fullName: true,
        teamName: true,
        whatsappNumber: true,
        photoUrl: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("[api/agent/profile GET]", error);
    return NextResponse.json(
      { error: "Gagal memuat profil agen." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data profil tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.agentProfile.findUnique({
      where: { userId: guard.user.id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Akun Anda belum terhubung dengan profil agen." },
        { status: 404 }
      );
    }

    const updated = await prisma.agentProfile.update({
      where: { id: existing.id },
      data: {
        fullName: parsed.data.fullName,
        teamName: parsed.data.teamName,
        whatsappNumber: parsed.data.whatsappNumber,
        photoUrl: parsed.data.photoUrl ? parsed.data.photoUrl : null,
      },
      select: {
        id: true,
        agentCode: true,
        fullName: true,
        teamName: true,
        whatsappNumber: true,
        photoUrl: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ profile: updated });
  } catch (error) {
    console.error("[api/agent/profile PATCH]", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil agen." },
      { status: 500 }
    );
  }
}

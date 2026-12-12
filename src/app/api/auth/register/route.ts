import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";

function generateReferralCode(): string {
  return `HQ${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const phone = String(body?.phone || "").trim();
    const password = String(body?.password || "");
    const referredByCodeInput = String(body?.referredByCode || "")
      .trim()
      .toUpperCase();

    if (!name || !email || !phone || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Nama, email, nomor WhatsApp, dan password (minimal 6 karakter) wajib diisi.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 }
      );
    }

    let validReferrerId: number | null = null;
    if (referredByCodeInput) {
      const referrer = await prisma.memberProfile.findUnique({
        where: { referralCode: referredByCodeInput },
        select: { id: true },
      });
      if (referrer) {
        validReferrerId = referrer.id;
      }
    }

    // Generate unique referral code
    let referralCode = generateReferralCode();
    for (let i = 0; i < 5; i++) {
      const clash = await prisma.memberProfile.findUnique({
        where: { referralCode },
        select: { id: true },
      });
      if (!clash) break;
      referralCode = generateReferralCode();
    }

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash: hashPassword(password),
          role: UserRole.MEMBER,
          isActive: true,
          memberProfile: {
            create: {
              referralCode,
              referredByCode: validReferrerId ? referredByCodeInput : null,
            },
          },
        },
        include: {
          memberProfile: true,
        },
      });

      if (validReferrerId) {
        await tx.memberProfile.update({
          where: { id: validReferrerId },
          data: {
            validReferralsCount: { increment: 1 },
            lotteryTickets: { increment: 1 },
          },
        });
      }

      return user;
    });

    const token = await signSessionToken({
      id: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      role: createdUser.role,
    });

    const response = NextResponse.json(
      {
        user: {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
          referralCode: createdUser.memberProfile?.referralCode,
        },
        redirectTo: "/rewards",
      },
      { status: 201 }
    );

    return attachSessionCookie(response, token);
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat pendaftaran member." },
      { status: 500 }
    );
  }
}

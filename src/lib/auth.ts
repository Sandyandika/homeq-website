import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "@prisma/client";
import { getRoleGuardStatus } from "@/lib/role-access";

export const SESSION_COOKIE_NAME = "homeq_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production.");
  }
  return new TextEncoder().encode(
    secret || "dev-only-homeq-secret-change-in-prod"
  );
}

/**
 * Menandatangani JWT sesi pengguna menggunakan HS256.
 */
export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Memverifikasi JWT sesi dan mengembalikan SessionUser atau null jika tidak valid.
 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.id !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}

/**
 * Mengambil sesi user aktif dari HTTP-only cookie di Server Components / Route Handlers.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

/**
 * Menyematkan cookie sesi HTTP-only pada NextResponse.
 */
export function attachSessionCookie(
  response: NextResponse,
  token: string
): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}

/**
 * Menghapus cookie sesi pada NextResponse.
 */
export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export type RoleGuardResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export function getRoleGuardResponse(
  role: null,
  allowedRoles: UserRole[]
): NextResponse;
export function getRoleGuardResponse(
  role: UserRole,
  allowedRoles: UserRole[]
): NextResponse | null;
export function getRoleGuardResponse(
  role: UserRole | null,
  allowedRoles: UserRole[]
): NextResponse | null {
  const status = getRoleGuardStatus(role, allowedRoles);
  if (status === null) return null;

  return NextResponse.json(
    {
      error:
        status === 401
          ? "Unauthorized: Silakan login terlebih dahulu."
          : "Forbidden: Anda tidak memiliki hak akses untuk aksi ini.",
    },
    { status }
  );
}

/**
 * Guard RBAC sisi server untuk API Route Handlers.
 * Mengembalikan 401 jika belum login, dan 403 Forbidden jika role tidak diizinkan.
 */
export async function requireRole(
  allowedRoles: UserRole[]
): Promise<RoleGuardResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: getRoleGuardResponse(null, allowedRoles),
    };
  }

  const response = getRoleGuardResponse(user.role, allowedRoles);
  if (response) {
    return {
      ok: false,
      response,
    };
  }

  return { ok: true, user };
}

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  // Proteksi endpoint API Admin
  if (pathname.startsWith("/api/admin")) {
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized: Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Hanya Admin yang dapat mengakses endpoint ini." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  // Proteksi endpoint API Agent Portal
  if (pathname.startsWith("/api/agent")) {
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized: Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }
    if (user.role !== "AGENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Akses khusus Agen dan Admin." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  // Proteksi halaman UI /admin
  if (pathname.startsWith("/admin")) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user.role !== "ADMIN") {
      const target = user.role === "AGENT" ? "/agent" : "/rewards";
      return NextResponse.redirect(new URL(target, request.url));
    }
  }

  // Proteksi halaman UI /agent
  if (pathname.startsWith("/agent")) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user.role !== "AGENT" && user.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/rewards", request.url));
    }
  }

  // Proteksi halaman UI /rewards
  if (pathname.startsWith("/rewards")) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user.role !== "MEMBER") {
      const target = user.role === "ADMIN" ? "/admin" : "/agent";
      return NextResponse.redirect(new URL(target, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/agent/:path*",
    "/rewards/:path*",
    "/api/admin/:path*",
    "/api/agent/:path*",
  ],
};

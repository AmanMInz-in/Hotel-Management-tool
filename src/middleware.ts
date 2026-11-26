import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySignedToken } from "@/lib/auth-token";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow static files, assets, auth endpoints, manifest, and login page
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/manifest") ||
    pathname.startsWith("/favicon.ico") ||
    pathname === "/login"
  ) {
    return NextResponse.next();
  }

  const userCookie = req.cookies.get("pos_user");
  // Verify cryptographic HMAC signature to prevent client-side cookie tampering (CWE-565)
  const user = userCookie?.value ? await verifySignedToken(userCookie.value) : null;

  // Not authenticated: redirect to login
  if (!user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Admin route security (lockdown)
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (user.role !== "ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden: Admin role required" }, { status: 403 });
      }
      // Waiter or Kitchen trying to sneak into Admin -> bounce back to their portal
      const target = user.role === "KITCHEN" ? "/kds" : "/pos";
      return NextResponse.redirect(new URL(target, req.url));
    }
  }

  // KDS Kitchen queue security: Waiters cannot access kitchen screen
  if (pathname.startsWith("/kds")) {
    if (user.role === "WAITER") {
      return NextResponse.redirect(new URL("/pos", req.url));
    }
  }

  // POS Waiter floor security: Kitchen staff cannot access waiter POS
  if (pathname.startsWith("/pos")) {
    if (user.role === "KITCHEN") {
      return NextResponse.redirect(new URL("/kds", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/kds/:path*",
    "/pos/:path*",
    "/api/admin/:path*",
  ],
};

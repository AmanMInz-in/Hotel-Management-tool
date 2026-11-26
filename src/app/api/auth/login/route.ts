import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSignedToken } from "@/lib/auth-token";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limiter";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local_client";
    const rateCheck = checkRateLimit(`login:${ip}`, 8, 5 * 60 * 1000);

    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Too many failed attempts. Security lockout active for ${rateCheck.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { email, password, pin, quickRole } = body;

    let user = null;

    if (quickRole) {
      // One-click demo sign-in by role
      user = await db.user.findFirst({
        where: { role: quickRole, isActive: true },
      });
    } else if (email && password) {
      user = await db.user.findFirst({
        where: { email: email.trim().toLowerCase(), passwordHash: password, isActive: true },
      });
    } else if (pin) {
      user = await db.user.findFirst({
        where: { pin: pin.trim(), isActive: true },
      });
    }

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials or PIN" }, { status: 401 });
    }

    // Success: reset rate limiter for this client
    resetRateLimit(`login:${ip}`);

    const userData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as "ADMIN" | "WAITER" | "KITCHEN",
    };

    // Determine target redirect by RBAC
    const redirectUrl = {
      ADMIN: "/admin",
      WAITER: "/pos",
      KITCHEN: "/kds",
    }[user.role] || "/pos";

    const response = NextResponse.json({
      success: true,
      user: userData,
      redirectUrl,
    });

    // Generate cryptographically signed HMAC-SHA256 token (CWE-565 mitigation)
    const token = await createSignedToken(userData);

    // Set tamper-proof HTTP-only cookie
    response.cookies.set("pos_user", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}

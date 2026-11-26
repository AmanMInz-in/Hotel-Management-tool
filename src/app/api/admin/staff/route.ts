import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const staff = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        pin: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ staff });
  } catch (err) {
    console.error("Failed to fetch staff:", err);
    return NextResponse.json({ error: "Failed to load staff list" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, loginId, role, password, pin } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Staff Name is required" }, { status: 400 });
    }
    if (!loginId || !loginId.trim()) {
      return NextResponse.json({ error: "Login ID is required" }, { status: 400 });
    }
    if (!password || !password.trim()) {
      return NextResponse.json({ error: "Password is required" }, { status: 400 });
    }
    if (!["WAITER", "KITCHEN", "ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Role must be WAITER or KITCHEN" }, { status: 400 });
    }

    const cleanEmail = loginId.trim().toLowerCase();

    // Check if login ID already taken
    const existing = await db.user.findFirst({
      where: { email: cleanEmail },
    });

    if (existing) {
      return NextResponse.json({ error: `Login ID '${cleanEmail}' is already taken` }, { status: 409 });
    }

    const newUser = await db.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        passwordHash: password.trim(),
        role,
        pin: pin && pin.trim() ? pin.trim() : null,
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        pin: newUser.pin,
        isActive: newUser.isActive,
      },
    });
  } catch (err) {
    console.error("Failed to create staff:", err);
    return NextResponse.json({ error: "Failed to create staff user" }, { status: 500 });
  }
}

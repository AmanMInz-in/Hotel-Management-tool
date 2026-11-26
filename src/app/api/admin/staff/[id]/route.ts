import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json();
    const { name, role, password, pin, isActive } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (role !== undefined) data.role = role;
    if (password && password.trim()) data.passwordHash = password.trim();
    if (pin !== undefined) data.pin = pin && pin.trim() ? pin.trim() : null;
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await db.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        pin: true,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (err) {
    console.error("Failed to update staff:", err);
    return NextResponse.json({ error: "Failed to update staff user" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Don't delete master admin
    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (target.role === "ADMIN") {
      return NextResponse.json({ error: "Cannot delete Master Admin account" }, { status: 400 });
    }

    // Soft delete / deactivate
    await db.user.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Failed to deactivate staff:", err);
    return NextResponse.json({ error: "Failed to deactivate staff user" }, { status: 500 });
  }
}

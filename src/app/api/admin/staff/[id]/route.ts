import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json();
    const { name, role, password, isActive } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (role !== undefined) data.role = role;
    if (password && password.trim()) data.passwordHash = password.trim();
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await db.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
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
    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (target.email === "fastnfresh") {
      return NextResponse.json({ error: "Cannot delete primary Admin account" }, { status: 400 });
    }

    const fallbackAdmin = await db.user.findFirst({ where: { email: "fastnfresh" } });
    const fallbackId = fallbackAdmin?.id || target.id;

    // Safely reassign any foreign key dependencies before deleting user
    await db.$transaction([
      db.order.updateMany({ where: { waiterId: id }, data: { waiterId: fallbackId } }),
      db.bill.updateMany({ where: { cashierId: id }, data: { cashierId: fallbackId } }),
      db.voidLog.deleteMany({ where: { authorizedById: id } }),
      db.orderItem.updateMany({ where: { voidedById: id }, data: { voidedById: null } }),
      db.user.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Failed to delete staff:", err);
    return NextResponse.json({ error: "Failed to delete staff user" }, { status: 500 });
  }
}

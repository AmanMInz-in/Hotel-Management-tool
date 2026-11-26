import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSocketIO } from "@/server/socketServer";
import { SOCKET_ROOMS, SOCKET_EVENTS } from "@/server/events";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    const { reason = "Cancelled by waiter" } = await req.json().catch(() => ({}));

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { table: true, items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.status !== "ACTIVE") {
      return NextResponse.json(
        { error: `Cannot cancel order with status ${order.status}` },
        { status: 400 }
      );
    }

    const admin = await db.user.findFirst({ where: { role: "ADMIN" } });

    await db.$transaction([
      db.order.update({
        where: { id: orderId },
        data: {
          status: "CANCELLED",
          notes: order.notes ? `${order.notes} | CANCELLED: ${reason}` : `CANCELLED: ${reason}`,
        },
      }),
      db.orderItem.updateMany({
        where: { orderId, status: { not: "VOIDED" } },
        data: {
          status: "VOIDED",
          voidReason: reason,
          voidedById: admin?.id,
          voidedAt: new Date(),
        },
      }),
      ...(order.tableId
        ? [
            db.restaurantTable.update({
              where: { id: order.tableId },
              data: {
                status: "AVAILABLE",
                activeOrderId: null,
              },
            }),
          ]
        : []),
    ]);

    const io = getSocketIO();
    if (io) {
      if (order.tableId && order.table) {
        io.to(SOCKET_ROOMS.RESTAURANT).emit(SOCKET_EVENTS.TABLE_STATUS_CHANGED, {
          tableId: order.tableId,
          tableNumber: order.table.tableNumber,
          status: "AVAILABLE",
        });
      }
      const bumpPayload = {
        orderId: order.id,
        tableNumber: order.table?.tableNumber || "",
        completedAt: new Date().toISOString(),
      };
      io.to(SOCKET_ROOMS.KDS).emit(SOCKET_EVENTS.KDS_TICKET_BUMPED, bumpPayload);
      io.to(SOCKET_ROOMS.WAITERS).emit(SOCKET_EVENTS.KDS_TICKET_BUMPED, bumpPayload);
    }

    return NextResponse.json({ success: true, message: "Order cancelled successfully" });
  } catch (err) {
    console.error("Order cancellation error:", err);
    return NextResponse.json({ error: "Failed to cancel order" }, { status: 500 });
  }
}

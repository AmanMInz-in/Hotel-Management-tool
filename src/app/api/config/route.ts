import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSocketIO } from "@/server/socketServer";
import { SOCKET_ROOMS, SOCKET_EVENTS } from "@/server/events";

// In-memory cache for sub-millisecond response time
let cachedConfig: any = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 minute cache

export async function GET() {
  try {
    const now = Date.now();
    if (cachedConfig && now - lastFetchTime < CACHE_TTL_MS) {
      return NextResponse.json({ config: cachedConfig, cached: true });
    }

    let config = await db.restaurantConfig.findUnique({
      where: { id: "default" },
    });

    if (!config) {
      config = await db.restaurantConfig.create({
        data: {
          id: "default",
          name: "Fast N Fresh Cafe",
          tagline: "Fresh Food & Beverages",
          upiId: "fastnfresh@okicici",
          upiName: "Fast N Fresh Cafe",
          gstin: "07AAAAA0000A1Z5",
          phone: "9876543210",
          address: "Main Market, Food Street",
        },
      });
    }

    cachedConfig = config;
    lastFetchTime = now;

    return NextResponse.json({ config });
  } catch (err) {
    console.error("Failed to load restaurant config:", err);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { name, tagline, upiId, upiName, gstin, phone, address } = body;

    if (!upiId || !upiId.trim()) {
      return NextResponse.json({ error: "UPI ID is required" }, { status: 400 });
    }

    const updated = await db.restaurantConfig.upsert({
      where: { id: "default" },
      update: {
        ...(name && { name: name.trim() }),
        ...(tagline && { tagline: tagline.trim() }),
        upiId: upiId.trim(),
        upiName: (upiName && upiName.trim()) || name || "Fast N Fresh Cafe",
        ...(gstin && { gstin: gstin.trim() }),
        ...(phone && { phone: phone.trim() }),
        ...(address && { address: address.trim() }),
      },
      create: {
        id: "default",
        name: name?.trim() || "Fast N Fresh Cafe",
        tagline: tagline?.trim() || "Fresh Food & Beverages",
        upiId: upiId.trim(),
        upiName: upiName?.trim() || name?.trim() || "Fast N Fresh Cafe",
        gstin: gstin?.trim() || "07AAAAA0000A1Z5",
        phone: phone?.trim() || "9876543210",
        address: address?.trim() || "Main Market, Food Street",
      },
    });

    cachedConfig = updated;
    lastFetchTime = Date.now();

    // Broadcast live update to all waiter POS and KDS screens
    const io = getSocketIO();
    if (io) {
      io.to(SOCKET_ROOMS.RESTAURANT).emit(SOCKET_EVENTS.CONFIG_UPDATED, updated);
    }

    return NextResponse.json({ success: true, config: updated });
  } catch (err) {
    console.error("Failed to update config:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

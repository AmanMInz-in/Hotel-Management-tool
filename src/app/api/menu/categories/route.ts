import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// In-memory cache to eliminate repeated 300ms network round-trips for static menu data
let cachedCategories: any = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

function invalidateMenuCache() {
  cachedCategories = null;
  cacheExpiry = 0;
}

export async function GET() {
  try {
    const now = Date.now();
    if (cachedCategories && now < cacheExpiry) {
      return NextResponse.json(
        { categories: cachedCategories },
        { headers: { "X-Cache": "HIT", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30" } }
      );
    }

    const categories = await db.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          orderBy: { name: "asc" },
        },
      },
    });

    cachedCategories = categories;
    cacheExpiry = now + CACHE_TTL_MS;

    return NextResponse.json(
      { categories },
      { headers: { "X-Cache": "MISS" } }
    );
  } catch (err) {
    console.error("Failed to fetch categories:", err);
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    invalidateMenuCache();
    const { name, sortOrder } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const category = await db.category.create({
      data: { name, slug, sortOrder: sortOrder || 0 },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("Failed to create category:", err);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySignedToken } from "@/lib/auth-token";

export async function GET() {
  try {
    const cookieStore = cookies();
    const userCookie = cookieStore.get("pos_user");

    if (!userCookie?.value) {
      return NextResponse.json({ user: null });
    }

    const user = await verifySignedToken(userCookie.value);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}

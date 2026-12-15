import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminAuth";

export async function GET() {
  const auth = await requireAdminUser();
  return NextResponse.json(
    {
      isAdmin: auth.ok,
      adminEmail: auth.ok ? auth.user.email : null,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

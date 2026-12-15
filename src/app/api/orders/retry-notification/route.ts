import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      sent: false,
      skipped: true,
      message:
        "Admin order email notifications are disabled. Manage orders in /admin.",
    },
    { status: 200 }
  );
}

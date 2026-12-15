import { NextResponse } from "next/server";
import {
  checkAdminRateLimit,
  requireAdminUser,
  verifySameOriginRequest,
} from "@/lib/adminAuth";
import {
  evaluateOrderingSchedule,
  getOrderingScheduleConfig,
  saveOrderingScheduleConfig,
  validateOrderingSchedule,
} from "@/lib/orderingSchedule";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const config = await getOrderingScheduleConfig();
  const availability = evaluateOrderingSchedule(config);
  return NextResponse.json(
    { config, availability },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin admin requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!checkAdminRateLimit(auth.user.id)) {
    return NextResponse.json(
      { error: "Too many admin actions. Please wait a moment." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = (await request.json()) as unknown;
    const validated = validateOrderingSchedule(body);
    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const saved = await saveOrderingScheduleConfig(validated.config);
    if (!saved.ok) {
      return NextResponse.json(
        { error: saved.error },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }

    const availability = evaluateOrderingSchedule(validated.config);
    return NextResponse.json(
      {
        ok: true,
        message: "Ordering schedule updated successfully.",
        config: validated.config,
        availability,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid schedule request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}

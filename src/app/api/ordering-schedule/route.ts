import { NextResponse } from "next/server";
import {
  evaluateOrderingSchedule,
  getOrderingScheduleConfig,
} from "@/lib/orderingSchedule";

export async function GET() {
  const config = await getOrderingScheduleConfig();
  const availability = evaluateOrderingSchedule(config);
  return NextResponse.json(
    { config, availability },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

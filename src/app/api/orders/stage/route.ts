import { NextResponse } from "next/server";
import {
  advanceOrderStage,
  inspectOrderStageToken,
  type FulfillmentStage,
} from "@/lib/approvalTokens";
import { sendCustomerOrderStatusEmail } from "@/lib/emailService";

const VALID_STAGES = new Set<FulfillmentStage>([
  "PREPARING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const token = searchParams.get("token")?.trim() ?? "";

  if (!orderId || !token) {
    return NextResponse.json(
      { valid: false, message: "Missing orderId or token." },
      { status: 400 }
    );
  }

  const inspection = await inspectOrderStageToken(orderId, token);
  return NextResponse.json(inspection, { status: inspection.code });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderId?: string;
      token?: string;
      targetStatus?: string;
    };

    const orderId = body.orderId?.trim() ?? "";
    const token = body.token?.trim() ?? "";
    const targetStatus = (body.targetStatus?.trim() ?? "").toUpperCase() as FulfillmentStage;

    if (!orderId || !token || !VALID_STAGES.has(targetStatus)) {
      return NextResponse.json(
        { ok: false, message: "Missing or invalid orderId, token, or targetStatus." },
        { status: 400 }
      );
    }

    const result = await advanceOrderStage({
      orderId,
      token,
      targetStatus,
    });

    if (result.ok && result.order && result.order.order_status === "DELIVERED") {
      const originUrl = new URL(request.url).origin;
      await sendCustomerOrderStatusEmail({
        order: result.order,
        notificationType: "CUSTOMER_ORDER_DELIVERED",
        fallbackOrigin: originUrl,
      });
    }

    return NextResponse.json(result, { status: result.statusCode });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Unexpected error updating order stage.",
      },
      { status: 500 }
    );
  }
}

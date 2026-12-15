import { NextResponse } from "next/server";
import {
  checkAdminRateLimit,
  requireAdminUser,
  UUID_REGEX,
  verifySameOriginRequest,
} from "@/lib/adminAuth";
import { getNextFulfillmentStage } from "@/lib/approvalTokens";
import { sendCustomerOrderStatusEmail } from "@/lib/emailService";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { DatabaseOrder } from "@/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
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

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Server database is not configured." },
      { status: 503 }
    );
  }

  try {
    const { orderId } = await context.params;
    if (!orderId || !UUID_REGEX.test(orderId)) {
      return NextResponse.json(
        { error: "Invalid order identifier." },
        { status: 400 }
      );
    }

    const body = (await request.json()) as { targetStatus?: string };
    const targetStatus = body.targetStatus?.trim();

    const { data: currentOrder, error: fetchError } = await admin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (fetchError || !currentOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const typedCurrent = currentOrder as DatabaseOrder;
    const expectedNext = getNextFulfillmentStage(
      typedCurrent.order_type,
      typedCurrent.order_status
    );

    if (!expectedNext) {
      return NextResponse.json(
        {
          error: `Order ${typedCurrent.order_number} is currently ${typedCurrent.order_status} and cannot be advanced further.`,
        },
        { status: 409 }
      );
    }

    if (targetStatus && expectedNext.status !== targetStatus) {
      return NextResponse.json(
        {
          error: `Next valid stage for ${typedCurrent.order_number} is ${expectedNext.status}.`,
        },
        { status: 409 }
      );
    }

    const { data: updatedOrder, error: updateError } = await admin
      .from("orders")
      .update({
        order_status: expectedNext.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .eq("order_status", typedCurrent.order_status)
      .select("*")
      .single();

    if (updateError || !updatedOrder) {
      return NextResponse.json(
        {
          error:
            updateError?.message ??
            "Order status changed concurrently. Please refresh.",
        },
        { status: 409 }
      );
    }

    const typedUpdated = updatedOrder as DatabaseOrder;
    const originUrl = new URL(request.url).origin;

    if (typedUpdated.order_status === "DELIVERED") {
      await sendCustomerOrderStatusEmail({
        order: typedUpdated,
        notificationType: "CUSTOMER_ORDER_DELIVERED",
        fallbackOrigin: originUrl,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        message: `Order ${typedUpdated.order_number} moved to ${typedUpdated.order_status.replaceAll("_", " ")}.`,
        order: typedUpdated,
        nextStage: getNextFulfillmentStage(
          typedUpdated.order_type,
          typedUpdated.order_status
        ),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error while advancing order stage.",
      },
      { status: 500 }
    );
  }
}

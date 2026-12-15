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
import type { ApprovalAction, DatabaseOrder } from "@/types";

function normalizeAction(raw: string | undefined): ApprovalAction | null {
  const upper = (raw ?? "").trim().toUpperCase();
  if (upper === "APPROVE") return "APPROVE";
  if (upper === "REJECT") return "REJECT";
  return null;
}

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

    const body = (await request.json()) as {
      action?: string;
      rejectionReason?: string;
    };

    const action = normalizeAction(body.action);
    const rejectionReason = body.rejectionReason?.trim().slice(0, 500) || null;

    if (!action) {
      return NextResponse.json(
        { error: "Action must be APPROVE or REJECT." },
        { status: 400 }
      );
    }

    const { data: currentOrder, error: fetchError } = await admin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (fetchError || !currentOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const typedOrder = currentOrder as DatabaseOrder;
    const allowedStatuses =
      action === "APPROVE"
        ? ["PENDING", "PAYMENT_REVIEW"]
        : ["PENDING", "PENDING_PAYMENT", "PAYMENT_REVIEW"];

    if (!allowedStatuses.includes(typedOrder.order_status)) {
      return NextResponse.json(
        {
          error: `Order ${typedOrder.order_number} is currently ${typedOrder.order_status} and cannot be ${action === "APPROVE" ? "approved" : "rejected"}.`,
        },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const actor = auth.user.email ?? "admin_dashboard";
    const nextOrderStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
    const nextPaymentStatus = action === "APPROVE" ? "VERIFIED" : "REJECTED";

    const { data: updatedOrder, error: orderUpdateError } = await admin
      .from("orders")
      .update({
        order_status: nextOrderStatus,
        payment_status: nextPaymentStatus,
        approved_at: action === "APPROVE" ? nowIso : typedOrder.approved_at,
        rejected_at: action === "REJECT" ? nowIso : typedOrder.rejected_at,
        approved_by: actor,
        rejection_reason:
          action === "REJECT" ? rejectionReason : typedOrder.rejection_reason,
        updated_at: nowIso,
      })
      .eq("id", orderId)
      .eq("order_status", typedOrder.order_status)
      .select("*")
      .single();

    if (orderUpdateError || !updatedOrder) {
      return NextResponse.json(
        {
          error:
            orderUpdateError?.message ??
            "Order status changed concurrently. Please refresh.",
        },
        { status: 409 }
      );
    }

    const { data: latestPayment } = await admin
      .from("payments")
      .select("id")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestPayment?.id) {
      await admin
        .from("payments")
        .update({
          verification_status: nextPaymentStatus,
          verified_at: nowIso,
          verified_by: actor,
          rejection_reason: action === "REJECT" ? rejectionReason : null,
          updated_at: nowIso,
        })
        .eq("id", latestPayment.id);
    }

    // Invalidate any unused one-time email approval tokens for this order
    await admin
      .from("order_approval_tokens")
      .update({ used_at: nowIso })
      .eq("order_id", orderId)
      .is("used_at", null);

    const typedUpdated = updatedOrder as DatabaseOrder;
    const originUrl = new URL(request.url).origin;

    if (typedUpdated.order_status === "APPROVED") {
      await sendCustomerOrderStatusEmail({
        order: typedUpdated,
        notificationType: "CUSTOMER_ORDER_APPROVED",
        fallbackOrigin: originUrl,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          action === "APPROVE"
            ? `Payment verified and Order ${typedUpdated.order_number} approved.`
            : `Order ${typedUpdated.order_number} rejected.`,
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
            : "Unexpected error while updating payment verification.",
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import {
  createOrderStageManageToken,
  executeOrderApprovalToken,
  getNextFulfillmentStage,
  inspectOrderApprovalToken,
} from "@/lib/approvalTokens";
import {
  sendAdminOrderFulfillmentEmail,
  sendCustomerOrderStatusEmail,
  type EmailSendResult,
} from "@/lib/emailService";
import type { ApprovalAction } from "@/types";

function normalizeAction(rawAction: string | null | undefined): ApprovalAction | null {
  const upper = (rawAction ?? "").trim().toUpperCase();
  if (upper === "APPROVE") return "APPROVE";
  if (upper === "REJECT") return "REJECT";
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const token = searchParams.get("token")?.trim() ?? "";
  const action = normalizeAction(searchParams.get("action"));

  if (!orderId || !token || !action) {
    return NextResponse.json(
      {
        valid: false,
        message: "Missing or invalid orderId, action, or token.",
      },
      { status: 400 }
    );
  }

  const inspection = await inspectOrderApprovalToken(orderId, token, action);
  return NextResponse.json(inspection, { status: inspection.code });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderId?: string;
      action?: string;
      token?: string;
      rejectionReason?: string;
    };

    const orderId = body.orderId?.trim() ?? "";
    const token = body.token?.trim() ?? "";
    const action = normalizeAction(body.action);
    const rejectionReason = body.rejectionReason?.trim() ?? undefined;

    if (!orderId || !token || !action) {
      return NextResponse.json(
        {
          ok: false,
          message: "Missing or invalid orderId, action, or token.",
        },
        { status: 400 }
      );
    }

    const result = await executeOrderApprovalToken({
      orderId,
      rawToken: token,
      action,
      actor: "gmail_owner_confirmation",
      rejectionReason,
    });

    if (result.ok && result.order) {
      const originUrl = new URL(request.url).origin;
      let customerEmailNotification: EmailSendResult = {
        sent: false,
        skipped: true,
      };
      let stageManageToken: string | undefined;
      let nextStage: { status: string; label: string } | null = null;

      if (result.order.order_status === "APPROVED") {
        customerEmailNotification = await sendCustomerOrderStatusEmail({
          order: result.order,
          notificationType: "CUSTOMER_ORDER_APPROVED",
          fallbackOrigin: originUrl,
        });

        stageManageToken = createOrderStageManageToken(result.order.id);
        nextStage = getNextFulfillmentStage(
          result.order.order_type,
          result.order.order_status
        );
        await sendAdminOrderFulfillmentEmail({
          order: result.order,
          stageManageToken,
          fallbackOrigin: originUrl,
        });
      }

      return NextResponse.json(
        {
          ok: true,
          message: result.message,
          order: result.order,
          items: result.items ?? [],
          customerEmailNotification,
          stageManageToken,
          nextStage,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        message: result.message,
        order: result.order,
        items: result.items ?? [],
      },
      { status: result.statusCode }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Unexpected error while confirming order decision.",
      },
      { status: 500 }
    );
  }
}

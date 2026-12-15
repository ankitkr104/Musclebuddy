import crypto from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { DatabaseOrder, DatabaseOrderItem } from "@/types";

const WHATSAPP_API_VERSION = "v21.0";

export function getWhatsAppServerConfig() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN ?? "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
  const businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? "";
  const adminNumber = (
    process.env.WHATSAPP_ADMIN_NUMBER ?? "919958676923"
  ).replace(/\D/g, "");
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN ?? "";
  const appSecret = process.env.WHATSAPP_APP_SECRET ?? "";

  const isConfigured = Boolean(
    accessToken && phoneNumberId && adminNumber.length >= 10
  );

  return {
    accessToken,
    phoneNumberId,
    businessAccountId,
    adminNumber,
    verifyToken,
    appSecret,
    isConfigured,
  };
}

function getActionSigningSecret(): string | null {
  const secret =
    process.env.WHATSAPP_APP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return secret && secret.length >= 16 ? secret : null;
}

export function createSignedActionToken(payload: {
  orderNumber: string;
  decision: "APPROVED" | "REJECTED";
}): string | null {
  const secret = getActionSigningSecret();
  if (!secret) return null;

  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const data = Buffer.from(
    JSON.stringify({
      orderNumber: payload.orderNumber,
      decision: payload.decision,
      exp,
    })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64url");

  return `${data}.${sig}`;
}

export function verifySignedActionToken(token: string): {
  valid: boolean;
  orderNumber?: string;
  decision?: "APPROVED" | "REJECTED";
  error?: string;
} {
  const secret = getActionSigningSecret();
  if (!secret) {
    return { valid: false, error: "Server signing secret is not configured." };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, error: "Malformed action token." };
  }

  const [data, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, error: "Invalid action signature." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as {
      orderNumber?: string;
      decision?: "APPROVED" | "REJECTED";
      exp?: number;
    };
    if (!parsed.orderNumber || !parsed.decision || !parsed.exp) {
      return { valid: false, error: "Incomplete action payload." };
    }
    if (Date.now() > parsed.exp) {
      return { valid: false, error: "This approval link has expired." };
    }
    return {
      valid: true,
      orderNumber: parsed.orderNumber,
      decision: parsed.decision,
    };
  } catch {
    return { valid: false, error: "Corrupted action token." };
  }
}

export function verifyWhatsAppWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const { appSecret } = getWhatsAppServerConfig();
  if (!appSecret) {
    // Require app secret in production; if unset locally, reject unverified webhooks
    return false;
  }
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const providedHex = signatureHeader.slice("sha256=".length);
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const providedBuf = Buffer.from(providedHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function buildOrderNotificationText(
  order: DatabaseOrder,
  items: DatabaseOrderItem[],
  actionLinks?: { approveUrl?: string; rejectUrl?: string }
): string {
  const itemLines = items.map((item, idx) => {
    const variant = item.product_variant ? ` – ${item.product_variant}` : "";
    const customs =
      Array.isArray(item.customizations) && item.customizations.length > 0
        ? ` (${item.customizations.map((c) => c.label).join(", ")})`
        : "";
    return `${idx + 1}. ${item.product_name}${variant}${customs} × ${item.quantity}`;
  });

  const lines = [
    "MUSCLEBUDDY – NEW ORDER",
    "",
    `Order ID: ${order.order_number}`,
    "",
    "Customer Details:",
    `Name: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    "",
    "Order Details:",
    ...itemLines,
    "",
    `Subtotal: ₹${order.subtotal}`,
    `Delivery Charge: ₹${order.delivery_charge}`,
    `Total: ₹${order.total_amount}`,
    "",
    `Order Type: ${
      order.order_type === "pickup" ? "Kitchen Pickup" : "Home Delivery"
    }`,
    order.order_type === "delivery" && order.delivery_address
      ? `\nDelivery Address:\n${order.delivery_address}${
          order.landmark ? ` (${order.landmark})` : ""
        }`
      : null,
    order.order_instructions
      ? `\nOrder Instructions:\n${order.order_instructions}`
      : null,
    "",
    `Status: ${order.order_status === "PENDING" ? "PENDING APPROVAL" : order.order_status}`,
  ].filter((l): l is string => l !== null);

  if (actionLinks?.approveUrl && actionLinks?.rejectUrl) {
    lines.push(
      "",
      "Quick Action Links (single-use):",
      `Approve: ${actionLinks.approveUrl}`,
      `Reject: ${actionLinks.rejectUrl}`
    );
  }

  return lines.join("\n");
}

async function callWhatsAppMessagesApi(
  phoneNumberId: string,
  accessToken: string,
  body: Record<string, unknown>,
  maxRetries = 2
): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const url = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = (await response.json()) as {
        messages?: { id: string }[];
        error?: { message?: string };
      };

      if (response.ok && data.messages?.[0]?.id) {
        return { ok: true, messageId: data.messages[0].id };
      }

      const errMsg = data.error?.message ?? `WhatsApp API HTTP ${response.status}`;
      if (response.status >= 500 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return { ok: false, error: errMsg };
    } catch (err) {
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  }

  return { ok: false, error: "WhatsApp notification failed after retries." };
}

export async function sendNewOrderWhatsAppNotification(
  order: DatabaseOrder,
  items: DatabaseOrderItem[],
  originUrl?: string
): Promise<{
  status: "sent" | "already_sent" | "not_configured" | "failed";
  messageId?: string;
  error?: string;
}> {
  if (order.whatsapp_notified_at) {
    return { status: "already_sent", messageId: order.whatsapp_message_id ?? undefined };
  }

  const config = getWhatsAppServerConfig();
  if (!config.isConfigured) {
    return {
      status: "not_configured",
      error:
        "WhatsApp Business Cloud API credentials are not configured on the server.",
    };
  }

  let actionLinks: { approveUrl?: string; rejectUrl?: string } | undefined;
  if (originUrl) {
    const approveToken = createSignedActionToken({
      orderNumber: order.order_number,
      decision: "APPROVED",
    });
    const rejectToken = createSignedActionToken({
      orderNumber: order.order_number,
      decision: "REJECTED",
    });
    if (approveToken && rejectToken) {
      actionLinks = {
        approveUrl: `${originUrl}/api/orders/action?token=${encodeURIComponent(
          approveToken
        )}`,
        rejectUrl: `${originUrl}/api/orders/action?token=${encodeURIComponent(
          rejectToken
        )}`,
      };
    }
  }

  const bodyText = buildOrderNotificationText(order, items, actionLinks);

  // Send official WhatsApp Interactive Quick-Reply Buttons
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: config.adminNumber,
    type: "interactive",
    interactive: {
      type: "button",
      body: {
        text: bodyText.slice(0, 1024),
      },
      action: {
        buttons: [
          {
            type: "reply",
            reply: {
              id: `APPROVE_${order.order_number}`,
              title: "APPROVE ORDER",
            },
          },
          {
            type: "reply",
            reply: {
              id: `REJECT_${order.order_number}`,
              title: "REJECT ORDER",
            },
          },
        ],
      },
    },
  };

  const result = await callWhatsAppMessagesApi(
    config.phoneNumberId,
    config.accessToken,
    payload
  );

  if (result.ok && result.messageId) {
    const admin = getSupabaseAdmin();
    if (admin) {
      await admin
        .from("orders")
        .update({
          whatsapp_message_id: result.messageId,
          whatsapp_notified_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .is("whatsapp_notified_at", null);
    }
    return { status: "sent", messageId: result.messageId };
  }

  return { status: "failed", error: result.error };
}

export async function sendWhatsAppAdminReply(
  toNumber: string,
  text: string
): Promise<void> {
  const config = getWhatsAppServerConfig();
  if (!config.isConfigured) return;

  await callWhatsAppMessagesApi(
    config.phoneNumberId,
    config.accessToken,
    {
      messaging_product: "whatsapp",
      to: toNumber,
      type: "text",
      text: { body: text },
    },
    1
  );
}

export async function processOrderDecision(params: {
  orderNumber: string;
  decision: "APPROVED" | "REJECTED";
  actor: string;
  reason?: string;
}): Promise<{
  ok: boolean;
  statusCode: number;
  message: string;
  order?: DatabaseOrder;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      statusCode: 500,
      message: "Supabase admin client is not configured.",
    };
  }

  const normalizedOrderNumber = params.orderNumber.trim().toUpperCase();
  const { data: existing, error: fetchError } = await admin
    .from("orders")
    .select("*")
    .eq("order_number", normalizedOrderNumber)
    .maybeSingle();

  if (fetchError || !existing) {
    return {
      ok: false,
      statusCode: 404,
      message: `Order ${normalizedOrderNumber} was not found.`,
    };
  }

  if (existing.order_status !== "PENDING") {
    return {
      ok: false,
      statusCode: 409,
      message: `Order ${normalizedOrderNumber} has already been ${existing.order_status}.`,
      order: existing as DatabaseOrder,
    };
  }

  const now = new Date().toISOString();
  const updates =
    params.decision === "APPROVED"
      ? {
          order_status: "APPROVED",
          approved_at: now,
          approved_by: params.actor,
          updated_at: now,
        }
      : {
          order_status: "REJECTED",
          rejected_at: now,
          approved_by: params.actor,
          rejection_reason:
            params.reason?.trim() || "Order could not be accepted at this time.",
          updated_at: now,
        };

  const { data: updated, error: updateError } = await admin
    .from("orders")
    .update(updates)
    .eq("id", existing.id)
    .eq("order_status", "PENDING")
    .select("*")
    .single();

  if (updateError || !updated) {
    return {
      ok: false,
      statusCode: 409,
      message: `Could not update order ${normalizedOrderNumber}; it may have already been processed.`,
    };
  }

  return {
    ok: true,
    statusCode: 200,
    message: `Order ${normalizedOrderNumber} has been ${params.decision}.`,
    order: updated as DatabaseOrder,
  };
}

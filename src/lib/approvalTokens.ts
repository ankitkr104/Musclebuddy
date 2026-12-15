import crypto from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type {
  ApprovalAction,
  DatabaseOrder,
  DatabaseOrderItem,
  DatabasePayment,
  OrderStatus,
  OrderType,
} from "@/types";

const DEFAULT_TOKEN_TTL_HOURS = 24;

export function generateRawApprovalToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashApprovalToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export interface IssuedOrderTokens {
  approveToken: string;
  rejectToken: string;
  expiresAt: string;
}

/**
 * Generates and stores cryptographically secure, single-use hashed tokens
 * for approving or rejecting an order. Raw tokens are only returned to the
 * server-side email sender and never persisted in plaintext.
 */
export async function issueOrderApprovalTokens(
  orderId: string,
  ttlHours = DEFAULT_TOKEN_TTL_HOURS
): Promise<IssuedOrderTokens> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error("Supabase admin client is not configured.");
  }

  const approveToken = generateRawApprovalToken();
  const rejectToken = generateRawApprovalToken();
  const expiresAt = new Date(
    Date.now() + ttlHours * 60 * 60 * 1000
  ).toISOString();

  const { error } = await admin.from("order_approval_tokens").insert([
    {
      order_id: orderId,
      token_hash: hashApprovalToken(approveToken),
      action: "APPROVE" satisfies ApprovalAction,
      expires_at: expiresAt,
    },
    {
      order_id: orderId,
      token_hash: hashApprovalToken(rejectToken),
      action: "REJECT" satisfies ApprovalAction,
      expires_at: expiresAt,
    },
  ]);

  if (error) {
    throw new Error(`Failed to store order approval tokens: ${error.message}`);
  }

  return { approveToken, rejectToken, expiresAt };
}

export interface TokenInspectionResult {
  valid: boolean;
  code: number;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  payment?: DatabasePayment;
  screenshotSignedUrl?: string | null;
}

/**
 * Read-only validation of an approval/rejection token.
 * Never mutates order status or token state on GET so email security scanners
 * cannot accidentally approve or reject an order.
 */
export async function inspectOrderApprovalToken(
  orderId: string,
  rawToken: string,
  action: ApprovalAction
): Promise<TokenInspectionResult> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      valid: false,
      code: 503,
      message: "Server database is not configured.",
    };
  }

  if (!orderId || !rawToken || rawToken.length < 32) {
    return {
      valid: false,
      code: 400,
      message: "Invalid or incomplete approval link.",
    };
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError || !order) {
    return {
      valid: false,
      code: 404,
      message: "Order not found.",
    };
  }

  const { data: items } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });

  const { data: latestPayment } = await admin
    .from("payments")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let screenshotSignedUrl: string | null = null;
  if (latestPayment?.screenshot_path) {
    const { data: signedData } = await admin.storage
      .from("payment-screenshots")
      .createSignedUrl(latestPayment.screenshot_path, 60 * 60 * 24);
    screenshotSignedUrl = signedData?.signedUrl ?? null;
  }

  const tokenHash = hashApprovalToken(rawToken);
  const { data: tokenRow, error: tokenError } = await admin
    .from("order_approval_tokens")
    .select("*")
    .eq("order_id", orderId)
    .eq("token_hash", tokenHash)
    .eq("action", action)
    .maybeSingle();

  if (tokenError || !tokenRow) {
    return {
      valid: false,
      code: 403,
      message: "This approval link is invalid.",
      order: order as DatabaseOrder,
      items: (items ?? []) as DatabaseOrderItem[],
      payment: (latestPayment ?? undefined) as DatabasePayment | undefined,
      screenshotSignedUrl,
    };
  }

  if (
    order.order_status !== "PENDING" &&
    order.order_status !== "PAYMENT_REVIEW"
  ) {
    return {
      valid: false,
      code: 409,
      message: `Order ${order.order_number} has already been ${order.order_status
        .toLowerCase()
        .replaceAll("_", " ")}.`,
      order: order as DatabaseOrder,
      items: (items ?? []) as DatabaseOrderItem[],
      payment: (latestPayment ?? undefined) as DatabasePayment | undefined,
      screenshotSignedUrl,
    };
  }

  if (tokenRow.used_at) {
    return {
      valid: false,
      code: 409,
      message: "This approval link has already been used.",
      order: order as DatabaseOrder,
      items: (items ?? []) as DatabaseOrderItem[],
      payment: (latestPayment ?? undefined) as DatabasePayment | undefined,
      screenshotSignedUrl,
    };
  }

  if (new Date(tokenRow.expires_at).getTime() <= Date.now()) {
    return {
      valid: false,
      code: 410,
      message: "This approval link has expired.",
      order: order as DatabaseOrder,
      items: (items ?? []) as DatabaseOrderItem[],
      payment: (latestPayment ?? undefined) as DatabasePayment | undefined,
      screenshotSignedUrl,
    };
  }

  return {
    valid: true,
    code: 200,
    message: "Token is valid and awaiting explicit confirmation.",
    order: order as DatabaseOrder,
    items: (items ?? []) as DatabaseOrderItem[],
    payment: (latestPayment ?? undefined) as DatabasePayment | undefined,
    screenshotSignedUrl,
  };
}

export interface ExecuteApprovalResult {
  ok: boolean;
  statusCode: number;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
}

/**
 * Atomically verifies the token, marks all tokens for the order used,
 * and transitions the order from PENDING to APPROVED or REJECTED via RPC.
 */
export async function executeOrderApprovalToken(params: {
  orderId: string;
  rawToken: string;
  action: ApprovalAction;
  actor?: string;
  rejectionReason?: string;
}): Promise<ExecuteApprovalResult> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      statusCode: 503,
      message: "Server database is not configured.",
    };
  }

  if (!params.orderId || !params.rawToken || params.rawToken.length < 32) {
    return {
      ok: false,
      statusCode: 400,
      message: "Invalid or incomplete approval token.",
    };
  }

  const tokenHash = hashApprovalToken(params.rawToken);
  const { data: rpcResult, error: rpcError } = await admin.rpc(
    "process_order_approval_token",
    {
      p_order_id: params.orderId,
      p_token_hash: tokenHash,
      p_action: params.action,
      p_actor: params.actor ?? "gmail_owner_confirmation",
      p_rejection_reason: params.rejectionReason ?? null,
    }
  );

  if (rpcError) {
    return {
      ok: false,
      statusCode: 500,
      message: `Unable to process order decision: ${rpcError.message}`,
    };
  }

  const payload = rpcResult as {
    ok: boolean;
    status_code?: number;
    message?: string;
  };

  const { data: updatedOrder } = await admin
    .from("orders")
    .select("*")
    .eq("id", params.orderId)
    .maybeSingle();

  const { data: items } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", params.orderId)
    .order("created_at", { ascending: true });

  return {
    ok: Boolean(payload?.ok),
    statusCode: payload?.status_code ?? (payload?.ok ? 200 : 400),
    message:
      payload?.message ??
      (payload?.ok ? "Order updated." : "Unable to update order."),
    order: (updatedOrder ?? undefined) as DatabaseOrder | undefined,
    items: (items ?? []) as DatabaseOrderItem[],
  };
}

export type FulfillmentStage =
  | "PREPARING"
  | "READY_FOR_PICKUP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

export function getNextFulfillmentStage(
  orderType: OrderType,
  currentStatus: OrderStatus
): { status: FulfillmentStage; label: string } | null {
  if (currentStatus === "APPROVED") {
    return { status: "PREPARING", label: "Mark as Preparing" };
  }
  if (currentStatus === "PREPARING") {
    return orderType === "pickup"
      ? { status: "READY_FOR_PICKUP", label: "Mark Ready for Pickup" }
      : { status: "OUT_FOR_DELIVERY", label: "Mark Out for Delivery" };
  }
  if (
    currentStatus === "READY_FOR_PICKUP" ||
    currentStatus === "OUT_FOR_DELIVERY"
  ) {
    return { status: "DELIVERED", label: "Mark as Delivered" };
  }
  return null;
}

function getStageSigningSecret(): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  if (!secret) {
    throw new Error("Server signing secret is not configured.");
  }
  return secret;
}

/**
 * Generates an HMAC-signed, server-verified token for advancing an approved
 * order through fulfillment stages (PREPARING -> OUT_FOR_DELIVERY/READY_FOR_PICKUP -> DELIVERED).
 */
export function createOrderStageManageToken(
  orderId: string,
  ttlHours = DEFAULT_TOKEN_TTL_HOURS
): string {
  const exp = Date.now() + ttlHours * 60 * 60 * 1000;
  const payload = `${orderId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getStageSigningSecret())
    .update(payload)
    .digest("hex");
  return `${exp}.${sig}`;
}

export function verifyOrderStageManageToken(
  orderId: string,
  token: string
): { valid: boolean; message: string } {
  if (!orderId || !token) {
    return { valid: false, message: "Missing orderId or token." };
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, message: "Invalid stage management link." };
  }
  const [expStr, providedSig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) {
    return { valid: false, message: "This stage management link has expired." };
  }
  const payload = `${orderId}.${expStr}`;
  const expectedSig = crypto
    .createHmac("sha256", getStageSigningSecret())
    .update(payload)
    .digest("hex");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, message: "Invalid stage management token." };
  }

  return { valid: true, message: "Valid token." };
}

export async function inspectOrderStageToken(
  orderId: string,
  token: string
): Promise<{
  valid: boolean;
  code: number;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  nextStage?: { status: FulfillmentStage; label: string } | null;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      valid: false,
      code: 503,
      message: "Server database is not configured.",
    };
  }

  const verified = verifyOrderStageManageToken(orderId, token);
  if (!verified.valid) {
    return { valid: false, code: 403, message: verified.message };
  }

  const { data: order, error } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !order) {
    return { valid: false, code: 404, message: "Order not found." };
  }

  const { data: items } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });

  const typedOrder = order as DatabaseOrder;
  const nextStage = getNextFulfillmentStage(
    typedOrder.order_type,
    typedOrder.order_status
  );

  return {
    valid: true,
    code: 200,
    message: "Order loaded.",
    order: typedOrder,
    items: (items ?? []) as DatabaseOrderItem[],
    nextStage,
  };
}

export async function advanceOrderStage(params: {
  orderId: string;
  token: string;
  targetStatus: FulfillmentStage;
}): Promise<{
  ok: boolean;
  statusCode: number;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  nextStage?: { status: FulfillmentStage; label: string } | null;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      statusCode: 503,
      message: "Server database is not configured.",
    };
  }

  const verified = verifyOrderStageManageToken(params.orderId, params.token);
  if (!verified.valid) {
    return { ok: false, statusCode: 403, message: verified.message };
  }

  const { data: currentOrder, error: fetchError } = await admin
    .from("orders")
    .select("*")
    .eq("id", params.orderId)
    .maybeSingle();

  if (fetchError || !currentOrder) {
    return { ok: false, statusCode: 404, message: "Order not found." };
  }

  const typedCurrent = currentOrder as DatabaseOrder;
  const expectedNext = getNextFulfillmentStage(
    typedCurrent.order_type,
    typedCurrent.order_status
  );

  if (!expectedNext) {
    return {
      ok: false,
      statusCode: 409,
      message: `Order ${typedCurrent.order_number} is currently ${typedCurrent.order_status} and cannot be advanced further.`,
      order: typedCurrent,
      nextStage: null,
    };
  }

  if (expectedNext.status !== params.targetStatus) {
    return {
      ok: false,
      statusCode: 409,
      message: `Order ${typedCurrent.order_number} is ${typedCurrent.order_status}. Next valid step is ${expectedNext.status}.`,
      order: typedCurrent,
      nextStage: expectedNext,
    };
  }

  const { data: updatedOrder, error: updateError } = await admin
    .from("orders")
    .update({
      order_status: params.targetStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.orderId)
    .eq("order_status", typedCurrent.order_status)
    .select("*")
    .single();

  if (updateError || !updatedOrder) {
    return {
      ok: false,
      statusCode: 409,
      message:
        updateError?.message ??
        "Order status changed concurrently. Please refresh.",
    };
  }

  const { data: items } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", params.orderId)
    .order("created_at", { ascending: true });

  const typedUpdated = updatedOrder as DatabaseOrder;
  const nextStage = getNextFulfillmentStage(
    typedUpdated.order_type,
    typedUpdated.order_status
  );

  return {
    ok: true,
    statusCode: 200,
    message: `Order ${typedUpdated.order_number} updated to ${typedUpdated.order_status}.`,
    order: typedUpdated,
    items: (items ?? []) as DatabaseOrderItem[],
    nextStage,
  };
}

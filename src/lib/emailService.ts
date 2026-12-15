import nodemailer from "nodemailer";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type {
  DatabaseOrder,
  DatabaseOrderItem,
  DatabasePayment,
  EmailNotificationType,
} from "@/types";

export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

const DEFAULT_ADMIN_EMAIL = "Musclebuddy.in@gmail.com";

function getGmailConfig() {
  const user = process.env.GMAIL_USER?.trim() || DEFAULT_ADMIN_EMAIL;
  const pass = process.env.GMAIL_APP_PASSWORD?.trim() ?? "";
  const adminEmail =
    process.env.MUSCLEBUDDY_ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "").replace(
    /\/+$/,
    ""
  );

  return { user, pass, adminEmail, siteUrl };
}

function isLocalOrPrivateOrigin(rawUrl: string): boolean {
  if (!rawUrl) return true;
  try {
    const hostname = new URL(rawUrl).hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1"
    ) {
      return true;
    }
    if (
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function resolveEmailBaseUrl(
  siteUrl: string,
  fallbackOrigin?: string
): string {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const cleanFallback = (fallbackOrigin ?? "").trim().replace(/\/+$/, "");

  if (cleanSiteUrl && !isLocalOrPrivateOrigin(cleanSiteUrl)) {
    return cleanSiteUrl;
  }
  if (cleanFallback) {
    return cleanFallback;
  }
  return cleanSiteUrl || "http://localhost:3000";
}

export function isGmailConfigured(): boolean {
  const { user, pass, adminEmail } = getGmailConfig();
  return Boolean(user && pass && adminEmail);
}

function createGmailTransporter() {
  const { user, pass } = getGmailConfig();
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user,
      pass,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInr(amount: number): string {
  return `₹${Number(amount).toFixed(2).replace(/\.00$/, "")}`;
}

async function hasNotificationAlreadyBeenSent(
  orderId: string,
  notificationType: EmailNotificationType
): Promise<boolean> {
  const admin = getSupabaseAdmin();
  if (!admin) return false;

  const { data } = await admin
    .from("email_notifications")
    .select("id")
    .eq("order_id", orderId)
    .eq("notification_type", notificationType)
    .eq("delivery_status", "SENT")
    .maybeSingle();

  return Boolean(data);
}

async function recordEmailNotification(params: {
  orderId: string;
  recipientEmail: string;
  notificationType: EmailNotificationType;
  deliveryStatus: "SENT" | "FAILED";
  errorMessage?: string;
}) {
  const admin = getSupabaseAdmin();
  if (!admin) return;

  try {
    await admin.from("email_notifications").insert({
      order_id: params.orderId,
      recipient_email: params.recipientEmail,
      notification_type: params.notificationType,
      delivery_status: params.deliveryStatus,
      error_message: params.errorMessage ?? null,
      sent_at: params.deliveryStatus === "SENT" ? new Date().toISOString() : null,
    });
  } catch {
    // Do not block order/email flow if audit log insert fails
  }
}

function buildAdminOrderEmailHtml(params: {
  order: DatabaseOrder;
  items: DatabaseOrderItem[];
  payment?: DatabasePayment;
  screenshotSignedUrl?: string | null;
  approveUrl: string;
  rejectUrl: string;
}): string {
  const { order, items, payment, screenshotSignedUrl, approveUrl, rejectUrl } =
    params;

  const itemRowsHtml = items
    .map((item) => {
      const customizations =
        Array.isArray(item.customizations) && item.customizations.length > 0
          ? item.customizations.map((c) => escapeHtml(c.label)).join(", ")
          : "None";

      return `
        <tr>
          <td style="padding:12px 10px;border-bottom:1px solid #E2E5DD;vertical-align:top;">
            <div style="font-weight:700;color:#183D29;font-size:14px;">${escapeHtml(item.product_name)}</div>
            <div style="color:#555E57;font-size:12px;margin-top:3px;">
              Size: <strong>${escapeHtml(item.product_variant ?? "Standard")}</strong> &bull; Customizations: ${customizations}
            </div>
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #E2E5DD;text-align:center;color:#111714;font-size:14px;vertical-align:top;">
            ${item.quantity}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #E2E5DD;text-align:right;color:#555E57;font-size:14px;vertical-align:top;">
            ${formatInr(item.unit_price)}
          </td>
          <td style="padding:12px 10px;border-bottom:1px solid #E2E5DD;text-align:right;font-weight:700;color:#183D29;font-size:14px;vertical-align:top;">
            ${formatInr(item.item_total)}
          </td>
        </tr>
      `;
    })
    .join("");

  const deliveryMethodLabel =
    order.order_type === "pickup" ? "Kitchen Pickup" : "Home Delivery";
  const deliveryLocation =
    order.order_type === "pickup"
      ? CHECKOUT_CONFIG.pickupLocation
      : order.delivery_address || "Not provided";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New MuscleBuddy Order #${escapeHtml(order.order_number)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F5EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111714;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F5EA;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background-color:#FFFFFF;border:1px solid #DCE3D7;border-radius:18px;overflow:hidden;">
          <!-- Brand Header -->
          <tr>
            <td style="background-color:#183D29;padding:24px 28px;text-align:center;">
              <div style="font-size:24px;font-weight:800;letter-spacing:1.2px;color:#FFFFFF;">MUSCLEBUDDY</div>
              <div style="font-size:13px;color:#CFE3D3;margin-top:4px;">Choose Healthy &bull; Live Stronger</div>
            </td>
          </tr>

          <!-- Order Banner -->
          <tr>
            <td style="background-color:#EEF5E8;padding:18px 28px;border-bottom:1px solid #DCE3D7;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#286849;">NEW MUSCLEBUDDY ORDER &ndash; PAYMENT VERIFICATION REQUIRED</div>
                    <div style="font-size:22px;font-weight:800;color:#183D29;margin-top:4px;">Order ID: ${escapeHtml(order.order_number)}</div>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#FEF3C7;border:1px solid #F59E0B;color:#92400E;font-size:11px;font-weight:800;letter-spacing:0.6px;">
                      PAYMENT REVIEW
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:24px 28px;">
              <!-- Customer Details -->
              <div style="margin-bottom:22px;">
                <h2 style="margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:0.8px;color:#286849;border-bottom:1px solid #E8EBE4;padding-bottom:6px;">
                  Customer Details
                </h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;line-height:1.6;">
                  <tr>
                    <td style="color:#555E57;width:150px;padding:3px 0;">Customer Name:</td>
                    <td style="font-weight:700;color:#111714;padding:3px 0;">${escapeHtml(order.customer_name)}</td>
                  </tr>
                  <tr>
                    <td style="color:#555E57;padding:3px 0;">Customer Email:</td>
                    <td style="font-weight:600;color:#111714;padding:3px 0;">${
                      order.customer_email
                        ? `<a href="mailto:${escapeHtml(order.customer_email)}" style="color:#183D29;text-decoration:underline;">${escapeHtml(order.customer_email)}</a>`
                        : "Not provided"
                    }</td>
                  </tr>
                  <tr>
                    <td style="color:#555E57;padding:3px 0;">Phone Number:</td>
                    <td style="font-weight:700;color:#111714;padding:3px 0;">
                      <a href="tel:${escapeHtml(order.customer_phone)}" style="color:#183D29;text-decoration:underline;">${escapeHtml(order.customer_phone)}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="color:#555E57;padding:3px 0;">Order Placed At:</td>
                    <td style="color:#111714;padding:3px 0;">${escapeHtml(
                      new Date(order.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })
                    )}</td>
                  </tr>
                  <tr>
                    <td style="color:#555E57;padding:3px 0;">Customer ID:</td>
                    <td style="color:#555E57;font-size:12px;font-family:monospace;padding:3px 0;">${escapeHtml(order.user_id)}</td>
                  </tr>
                </table>
              </div>

              <!-- Order Details -->
              <div style="margin-bottom:22px;">
                <h2 style="margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:0.8px;color:#286849;border-bottom:1px solid #E8EBE4;padding-bottom:6px;">
                  Order Details
                </h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                  <thead>
                    <tr style="background-color:#F7F5EA;">
                      <th align="left" style="padding:10px;font-size:12px;color:#555E57;text-transform:uppercase;">Item</th>
                      <th align="center" style="padding:10px 8px;font-size:12px;color:#555E57;text-transform:uppercase;">Qty</th>
                      <th align="right" style="padding:10px 8px;font-size:12px;color:#555E57;text-transform:uppercase;">Unit</th>
                      <th align="right" style="padding:10px;font-size:12px;color:#555E57;text-transform:uppercase;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${itemRowsHtml}
                  </tbody>
                </table>
              </div>

              <!-- Order Summary -->
              <div style="margin-bottom:22px;background-color:#F7F5EA;border:1px solid #E2E5DD;border-radius:12px;padding:14px 16px;">
                <h2 style="margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:0.8px;color:#286849;">
                  Order Summary
                </h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">
                  <tr>
                    <td style="color:#555E57;padding:4px 0;">Subtotal</td>
                    <td align="right" style="font-weight:600;color:#111714;padding:4px 0;">${formatInr(order.subtotal)}</td>
                  </tr>
                  <tr>
                    <td style="color:#555E57;padding:4px 0;">Delivery Charge</td>
                    <td align="right" style="font-weight:600;color:#111714;padding:4px 0;">${order.delivery_charge === 0 ? "Free" : formatInr(order.delivery_charge)}</td>
                  </tr>
                  <tr>
                    <td style="padding-top:8px;border-top:1px solid #DCE3D7;font-weight:800;font-size:16px;color:#183D29;">Final Amount</td>
                    <td align="right" style="padding-top:8px;border-top:1px solid #DCE3D7;font-weight:800;font-size:18px;color:#183D29;">${formatInr(order.total_amount)}</td>
                  </tr>
                </table>
              </div>

              <!-- Delivery Details -->
              <div style="margin-bottom:26px;">
                <h2 style="margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:0.8px;color:#286849;border-bottom:1px solid #E8EBE4;padding-bottom:6px;">
                  Delivery Details
                </h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;line-height:1.6;">
                  <tr>
                    <td style="color:#555E57;width:150px;padding:3px 0;">Order Type:</td>
                    <td style="font-weight:700;color:#183D29;padding:3px 0;">${escapeHtml(deliveryMethodLabel)}</td>
                  </tr>
                  <tr>
                    <td style="color:#555E57;padding:3px 0;vertical-align:top;">${order.order_type === "pickup" ? "Pickup Location:" : "Delivery Address:"}</td>
                    <td style="color:#111714;padding:3px 0;">${escapeHtml(deliveryLocation)}</td>
                  </tr>
                  ${
                    order.landmark
                      ? `<tr><td style="color:#555E57;padding:3px 0;">Landmark:</td><td style="color:#111714;padding:3px 0;">${escapeHtml(order.landmark)}</td></tr>`
                      : ""
                  }
                  ${
                    order.order_instructions
                      ? `<tr><td style="color:#555E57;padding:3px 0;vertical-align:top;">Instructions:</td><td style="color:#111714;padding:3px 0;">${escapeHtml(order.order_instructions)}</td></tr>`
                      : ""
                  }
                </table>
              </div>

              <!-- UPI Payment Details -->
              ${
                payment
                  ? `<div style="margin-bottom:22px;background-color:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;padding:14px 16px;">
                <h2 style="margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:0.8px;color:#92400E;">
                  UPI Payment Verification Details
                </h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;line-height:1.6;">
                  <tr>
                    <td style="color:#78350F;width:170px;padding:3px 0;">Payment Method:</td>
                    <td style="font-weight:700;color:#111714;padding:3px 0;">UPI QR (${escapeHtml(CHECKOUT_CONFIG.upiId)})</td>
                  </tr>
                  <tr>
                    <td style="color:#78350F;padding:3px 0;">UPI Transaction ID / UTR:</td>
                    <td style="font-weight:800;font-family:monospace;font-size:15px;color:#183D29;padding:3px 0;">${escapeHtml(payment.utr_number)}</td>
                  </tr>
                  <tr>
                    <td style="color:#78350F;padding:3px 0;">Amount Claimed:</td>
                    <td style="font-weight:800;color:#183D29;padding:3px 0;">${formatInr(payment.amount)}</td>
                  </tr>
                  <tr>
                    <td style="color:#78350F;padding:3px 0;">Payment Submitted At:</td>
                    <td style="color:#111714;padding:3px 0;">${escapeHtml(
                      new Date(payment.payment_timestamp).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })
                    )}</td>
                  </tr>
                  ${
                    screenshotSignedUrl
                      ? `<tr>
                    <td style="color:#78350F;padding:6px 0 3px;">Payment Screenshot:</td>
                    <td style="padding:6px 0 3px;">
                      <a href="${escapeHtml(screenshotSignedUrl)}" target="_blank" rel="noopener noreferrer"
                         style="display:inline-block;padding:6px 12px;background-color:#183D29;color:#FFFFFF;font-size:12px;font-weight:700;text-decoration:none;border-radius:8px;">
                        View Payment Screenshot &rarr;
                      </a>
                    </td>
                  </tr>`
                      : `<tr><td style="color:#78350F;padding:3px 0;">Payment Screenshot:</td><td style="color:#78350F;padding:3px 0;">Not uploaded</td></tr>`
                  }
                </table>
              </div>`
                  : ""
              }

              <!-- Current Status + Action Buttons -->
              <div style="text-align:center;padding:20px 16px;background-color:#EEF5E8;border:1px solid #CBE0C7;border-radius:14px;">
                <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#286849;margin-bottom:14px;">
                  Verify UTR in your PhonePe / Bank App before approving
                </div>
                <table role="presentation" cellspacing="0" cellpadding="0" align="center">
                  <tr>
                    <td style="padding:6px;">
                      <a href="${escapeHtml(approveUrl)}" target="_blank" rel="noopener noreferrer"
                         style="display:inline-block;padding:13px 26px;background-color:#183D29;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none;border-radius:999px;">
                        &#10003; Review &amp; Approve Order
                      </a>
                    </td>
                    <td style="padding:6px;">
                      <a href="${escapeHtml(rejectUrl)}" target="_blank" rel="noopener noreferrer"
                         style="display:inline-block;padding:13px 26px;background-color:#B42318;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none;border-radius:999px;">
                        &#10005; Reject Order
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:12px 0 0;font-size:12px;color:#555E57;">
                  Clicking an action opens a secure MuscleBuddy confirmation page. Links are single-use and expire in 24 hours.
                </p>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendAdminOrderNotificationEmail(params: {
  order: DatabaseOrder;
  items: DatabaseOrderItem[];
  payment?: DatabasePayment;
  screenshotSignedUrl?: string | null;
  approveToken: string;
  rejectToken: string;
  fallbackOrigin?: string;
}): Promise<EmailSendResult> {
  const {
    order,
    items,
    payment,
    screenshotSignedUrl,
    approveToken,
    rejectToken,
    fallbackOrigin,
  } = params;
  const { user, pass, adminEmail, siteUrl } = getGmailConfig();
  const baseUrl = resolveEmailBaseUrl(siteUrl, fallbackOrigin);

  if (await hasNotificationAlreadyBeenSent(order.id, "ADMIN_NEW_ORDER")) {
    return { sent: true, skipped: true };
  }

  if (!user || !pass || !adminEmail) {
    const errorMessage =
      "Gmail SMTP credentials (GMAIL_USER, GMAIL_APP_PASSWORD, MUSCLEBUDDY_ADMIN_EMAIL) are not configured.";
    await recordEmailNotification({
      orderId: order.id,
      recipientEmail: adminEmail || "unconfigured",
      notificationType: "ADMIN_NEW_ORDER",
      deliveryStatus: "FAILED",
      errorMessage,
    });
    return { sent: false, error: errorMessage };
  }

  const approveUrl = `${baseUrl}/orders/decision?orderId=${encodeURIComponent(
    order.id
  )}&action=approve&token=${encodeURIComponent(approveToken)}`;
  const rejectUrl = `${baseUrl}/orders/decision?orderId=${encodeURIComponent(
    order.id
  )}&action=reject&token=${encodeURIComponent(rejectToken)}`;

  try {
    const transporter = createGmailTransporter();
    await transporter.sendMail({
      from: `"MuscleBuddy Orders" <${user}>`,
      to: adminEmail,
      replyTo: order.customer_email || undefined,
      subject: `New MuscleBuddy Order #${order.order_number} – Payment Verification Required`,
      html: buildAdminOrderEmailHtml({
        order,
        items,
        payment,
        screenshotSignedUrl,
        approveUrl,
        rejectUrl,
      }),
    });

    await recordEmailNotification({
      orderId: order.id,
      recipientEmail: adminEmail,
      notificationType: "ADMIN_NEW_ORDER",
      deliveryStatus: "SENT",
    });

    return { sent: true };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Failed to send Gmail notification.";
    await recordEmailNotification({
      orderId: order.id,
      recipientEmail: adminEmail,
      notificationType: "ADMIN_NEW_ORDER",
      deliveryStatus: "FAILED",
      errorMessage,
    });
    return { sent: false, error: errorMessage };
  }
}

export async function sendCustomerOrderStatusEmail(params: {
  order: DatabaseOrder;
  notificationType:
    | "CUSTOMER_ORDER_RECEIVED"
    | "CUSTOMER_ORDER_APPROVED"
    | "CUSTOMER_ORDER_REJECTED"
    | "CUSTOMER_ORDER_DELIVERED";
  fallbackOrigin?: string;
}): Promise<EmailSendResult> {
  const { order, notificationType, fallbackOrigin } = params;
  const recipient = order.customer_email?.trim();
  if (!recipient) {
    return { sent: false, skipped: true, error: "No customer email on order." };
  }

  if (await hasNotificationAlreadyBeenSent(order.id, notificationType)) {
    return { sent: true, skipped: true };
  }

  const { user, pass, siteUrl } = getGmailConfig();
  const baseUrl = resolveEmailBaseUrl(siteUrl, fallbackOrigin);
  if (!user || !pass) {
    return {
      sent: false,
      error: "Gmail SMTP credentials are not configured.",
    };
  }

  let subject = `MuscleBuddy – Order Received #${order.order_number}`;
  let heading = "We Have Received Your Order";
  let bodyText =
    "We have received your order. Your order is currently waiting for confirmation from MuscleBuddy.";
  let accent = "#92400E";

  if (notificationType === "CUSTOMER_ORDER_APPROVED") {
    subject = "MuscleBuddy – Your Order Is Confirmed!";
    heading = `Order #${order.order_number} Is Approved!`;
    bodyText =
      "Payment verified! Your MuscleBuddy order has been approved and is now confirmed. We will prepare your fresh meal shortly.";
    accent = "#183D29";
  } else if (notificationType === "CUSTOMER_ORDER_REJECTED") {
    subject = "MuscleBuddy – Order Update";
    heading = `Update on Order #${order.order_number}`;
    bodyText = order.rejection_reason
      ? `Sorry, your order could not be accepted. Reason: ${order.rejection_reason}`
      : "Sorry, your order could not be accepted at this time.";
    accent = "#B42318";
  } else if (notificationType === "CUSTOMER_ORDER_DELIVERED") {
    subject = `MuscleBuddy – Thank You for Your Order #${order.order_number}!`;
    heading = `Thank You for Ordering with MuscleBuddy!`;
    bodyText = `Your order #${order.order_number} has been delivered and completed. Thank you for choosing MuscleBuddy — enjoy your healthy meal and live stronger!`;
    accent = "#183D29";
  }

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#F7F5EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111714;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE3D7;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#183D29;padding:20px 24px;text-align:center;color:#FFFFFF;">
        <div style="font-size:20px;font-weight:800;letter-spacing:1px;">MUSCLEBUDDY</div>
        <div style="font-size:12px;color:#CFE3D3;margin-top:3px;">Choose Healthy &bull; Live Stronger</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <h1 style="margin:0 0 10px;font-size:20px;color:${accent};">${escapeHtml(heading)}</h1>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#333D36;">
          Hi ${escapeHtml(order.customer_name)},
        </p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#333D36;">
          ${escapeHtml(bodyText)}
        </p>
        <div style="background:#F7F5EA;border:1px solid #E2E5DD;border-radius:10px;padding:12px 14px;font-size:13px;color:#183D29;margin-bottom:20px;">
          <strong>Order Number:</strong> ${escapeHtml(order.order_number)}<br/>
          <strong>Total Amount:</strong> ${formatInr(order.total_amount)}<br/>
          <strong>Status:</strong> ${escapeHtml(order.order_status)}
        </div>
        <a href="${escapeHtml(baseUrl)}/orders" style="display:inline-block;padding:11px 22px;background:#183D29;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;border-radius:999px;">
          View My Orders
        </a>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const transporter = createGmailTransporter();
    await transporter.sendMail({
      from: `"MuscleBuddy" <${user}>`,
      to: recipient,
      subject,
      html,
    });

    await recordEmailNotification({
      orderId: order.id,
      recipientEmail: recipient,
      notificationType,
      deliveryStatus: "SENT",
    });

    return { sent: true };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Failed to send customer email.";
    await recordEmailNotification({
      orderId: order.id,
      recipientEmail: recipient,
      notificationType,
      deliveryStatus: "FAILED",
      errorMessage,
    });
    return { sent: false, error: errorMessage };
  }
}

export async function sendAdminOrderFulfillmentEmail(params: {
  order: DatabaseOrder;
  stageManageToken: string;
  fallbackOrigin?: string;
}): Promise<EmailSendResult> {
  const { order, stageManageToken, fallbackOrigin } = params;
  const { user, pass, adminEmail, siteUrl } = getGmailConfig();
  const baseUrl = resolveEmailBaseUrl(siteUrl, fallbackOrigin);

  if (!user || !pass || !adminEmail) {
    return {
      sent: false,
      error: "Gmail SMTP credentials are not configured.",
    };
  }

  const stageUrl = `${baseUrl}/orders/stage?orderId=${encodeURIComponent(
    order.id
  )}&token=${encodeURIComponent(stageManageToken)}`;

  const nextLabel =
    order.order_type === "pickup"
      ? "Preparing → Ready for Pickup → Delivered"
      : "Preparing → Out for Delivery → Delivered";

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#F7F5EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111714;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE3D7;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#183D29;padding:20px 24px;text-align:center;color:#FFFFFF;">
        <div style="font-size:20px;font-weight:800;letter-spacing:1px;">MUSCLEBUDDY</div>
        <div style="font-size:12px;color:#CFE3D3;margin-top:3px;">Order Fulfillment Link</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <h1 style="margin:0 0 10px;font-size:20px;color:#183D29;">Order ${escapeHtml(order.order_number)} Approved</h1>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#333D36;">
          Use the secure button below whenever you are ready to update the fulfillment progress (${escapeHtml(nextLabel)}) for <strong>${escapeHtml(order.customer_name)}</strong>.
        </p>
        <div style="background:#F7F5EA;border:1px solid #E2E5DD;border-radius:10px;padding:12px 14px;font-size:13px;color:#183D29;margin-bottom:20px;line-height:1.6;">
          <strong>Order Number:</strong> ${escapeHtml(order.order_number)}<br/>
          <strong>Customer:</strong> ${escapeHtml(order.customer_name)}<br/>
          <strong>Phone:</strong> <a href="tel:${escapeHtml(order.customer_phone)}" style="color:#183D29;">${escapeHtml(order.customer_phone)}</a><br/>
          ${order.customer_email ? `<strong>Email:</strong> <a href="mailto:${escapeHtml(order.customer_email)}" style="color:#183D29;">${escapeHtml(order.customer_email)}</a><br/>` : ""}
          <strong>${order.order_type === "pickup" ? "Pickup Location:" : "Delivery Address:"}</strong> ${escapeHtml(
            order.order_type === "pickup"
              ? CHECKOUT_CONFIG.pickupLocation
              : `${order.delivery_address ?? ""}${order.landmark ? ` (Landmark: ${order.landmark})` : ""}`
          )}<br/>
          <strong>Total Amount:</strong> ${formatInr(order.total_amount)}<br/>
          <strong>Current Status:</strong> ${escapeHtml(order.order_status)}
        </div>
        <a href="${escapeHtml(stageUrl)}" target="_blank" rel="noopener noreferrer"
           style="display:inline-block;padding:12px 24px;background:#183D29;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;border-radius:999px;">
          Update Fulfillment Status &rarr;
        </a>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const transporter = createGmailTransporter();
    await transporter.sendMail({
      from: `"MuscleBuddy Orders" <${user}>`,
      to: adminEmail,
      subject: `Order #${order.order_number} Approved – Update Fulfillment Status`,
      html,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error ? err.message : "Failed to send fulfillment email.",
    };
  }
}

export async function sendContactSupportEmail(params: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<EmailSendResult> {
  const { user, pass, adminEmail } = getGmailConfig();
  if (!user || !pass || !adminEmail) {
    return {
      sent: false,
      error:
        "Support email delivery is not configured on the server. Please contact us via WhatsApp or email directly.",
    };
  }

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#F7F5EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111714;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE3D7;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#183D29;padding:20px 24px;text-align:center;color:#FFFFFF;">
        <div style="font-size:20px;font-weight:800;letter-spacing:1px;">MUSCLEBUDDY</div>
        <div style="font-size:12px;color:#CFE3D3;margin-top:3px;">New Customer Support Message</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 14px;font-weight:700;color:#183D29;">Subject: ${escapeHtml(params.subject)}</p>
        <div style="background:#F7F5EA;border:1px solid #E2E5DD;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:13px;">
          <strong>From:</strong> ${escapeHtml(params.fullName)}<br/>
          <strong>Email:</strong> <a href="mailto:${escapeHtml(params.email)}" style="color:#183D29;">${escapeHtml(params.email)}</a><br/>
          <strong>Phone:</strong> ${params.phone ? `<a href="tel:${escapeHtml(params.phone)}" style="color:#183D29;">${escapeHtml(params.phone)}</a>` : "Not provided"}
        </div>
        <div style="white-space:pre-wrap;color:#111714;background:#FAFBF8;border:1px solid #E8EBE4;border-radius:10px;padding:14px;">${escapeHtml(params.message)}</div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const transporter = createGmailTransporter();
    await transporter.sendMail({
      from: `"MuscleBuddy Contact Form" <${user}>`,
      to: adminEmail,
      replyTo: params.email,
      subject: `[MuscleBuddy Contact] ${params.subject}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to send support message via Gmail.",
    };
  }
}

export async function sendAdminLoginOtpEmail(params: {
  recipientEmail: string;
  otp: string;
  expiresInMinutes?: number;
}): Promise<EmailSendResult> {
  const { user, pass } = getGmailConfig();
  const expiresMins = params.expiresInMinutes ?? 5;

  if (!user || !pass) {
    return {
      sent: false,
      error:
        "Gmail SMTP credentials (GMAIL_USER, GMAIL_APP_PASSWORD) are not configured.",
    };
  }

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;background:#F7F5EA;padding:24px;color:#1F2937;">
    <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E0D5;border-radius:16px;overflow:hidden;">
      <div style="background:#183D29;color:#FFFFFF;padding:20px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#83B85A;font-weight:700;">
          MuscleBuddy Admin Security
        </p>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;color:#FFFFFF;">
          Admin Login Verification Code
        </h1>
      </div>
      <div style="padding:24px;text-align:center;">
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#374151;">
          Use this one-time 6-digit code to complete your MuscleBuddy Admin Portal sign-in. It expires in <strong>${expiresMins} minutes</strong>.
        </p>
        <div style="display:inline-block;padding:14px 28px;background:#F7F5EA;border:2px dashed #183D29;border-radius:12px;font-family:monospace;font-size:28px;font-weight:800;letter-spacing:6px;color:#183D29;">
          ${escapeHtml(params.otp)}
        </div>
        <p style="margin:18px 0 0;font-size:12px;color:#6B7280;">
          If you did not request this code, ignore this email and change your admin password.
        </p>
      </div>
    </div>
  </div>`;

  try {
    const transporter = createGmailTransporter();
    await transporter.sendMail({
      from: `"MuscleBuddy Security" <${user}>`,
      to: params.recipientEmail,
      subject: `MuscleBuddy Admin OTP: ${params.otp}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to send admin login OTP email.",
    };
  }
}

export async function sendCustomerSignupOtpEmail(params: {
  recipientEmail: string;
  fullName: string;
  phone: string;
  otp: string;
  expiresInMinutes?: number;
}): Promise<EmailSendResult> {
  const { user, pass } = getGmailConfig();
  const expiresMins = params.expiresInMinutes ?? 5;

  if (!user || !pass) {
    return {
      sent: false,
      error:
        "Email OTP service is not configured. Please contact MuscleBuddy support.",
    };
  }

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;background:#F7F5EA;padding:24px;color:#1F2937;">
    <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E0D5;border-radius:16px;overflow:hidden;">
      <div style="background:#183D29;color:#FFFFFF;padding:20px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#83B85A;font-weight:700;">
          MuscleBuddy Account Verification
        </p>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;color:#FFFFFF;">
          Verify Your MuscleBuddy Profile
        </h1>
      </div>
      <div style="padding:24px;text-align:center;">
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#374151;">
          Hi <strong>${escapeHtml(params.fullName)}</strong>, use this 6-digit OTP to verify your email and mobile number (<strong>${escapeHtml(params.phone)}</strong>) and create your MuscleBuddy profile.
        </p>
        <div style="display:inline-block;padding:14px 28px;background:#F7F5EA;border:2px dashed #183D29;border-radius:12px;font-family:monospace;font-size:28px;font-weight:800;letter-spacing:6px;color:#183D29;margin:8px 0;">
          ${escapeHtml(params.otp)}
        </div>
        <p style="margin:14px 0 0;font-size:12px;color:#6B7280;">
          This code expires in <strong>${expiresMins} minutes</strong>. If you did not sign up for MuscleBuddy, you can ignore this email.
        </p>
      </div>
    </div>
  </div>`;

  try {
    const transporter = createGmailTransporter();
    await transporter.sendMail({
      from: `"MuscleBuddy" <${user}>`,
      to: params.recipientEmail,
      subject: `MuscleBuddy Verification OTP: ${params.otp}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to send verification OTP email.",
    };
  }
}

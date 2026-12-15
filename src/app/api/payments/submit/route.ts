import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { DatabaseOrder } from "@/types";
import { createClient } from "@/utils/supabase/server";

const ALLOWED_IMAGE_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

const UTR_REGEX = /^[A-Za-z0-9_-]{6,40}$/;

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in to submit payment details." },
        { status: 401 }
      );
    }

    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Server database is not configured." },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const orderId = String(formData.get("orderId") ?? "").trim();
    const utrNumber = String(formData.get("utrNumber") ?? "").trim();
    const paymentDateTimeRaw = String(
      formData.get("paymentDateTime") ?? ""
    ).trim();
    const customerNameInput = String(formData.get("customerName") ?? "").trim();
    const customerPhoneInput = String(
      formData.get("customerPhone") ?? ""
    ).replace(/\D/g, "");
    const confirmed = String(formData.get("confirmed") ?? "") === "true";
    const screenshotEntry = formData.get("screenshot");

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    if (!UTR_REGEX.test(utrNumber)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid UPI Transaction ID / UTR (6–40 letters or digits).",
        },
        { status: 400 }
      );
    }

    const parsedDate = paymentDateTimeRaw
      ? new Date(paymentDateTimeRaw)
      : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { error: "Please provide a valid payment date and time." },
        { status: 400 }
      );
    }

    if (!confirmed) {
      return NextResponse.json(
        {
          error:
            "Please confirm that you have completed the UPI payment and the submitted information is correct.",
        },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } = await admin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const typedOrder = order as DatabaseOrder;

    if (
      typedOrder.payment_status === "SUBMITTED" ||
      typedOrder.payment_status === "VERIFIED"
    ) {
      return NextResponse.json(
        {
          error:
            typedOrder.payment_status === "VERIFIED"
              ? "Payment for this order has already been verified."
              : "Payment details have already been submitted and are under verification.",
        },
        { status: 409 }
      );
    }

    // Validate and upload optional screenshot to private bucket
    let screenshotPath: string | null = null;
    if (screenshotEntry instanceof File && screenshotEntry.size > 0) {
      const ext = ALLOWED_IMAGE_MIME_TYPES.get(
        screenshotEntry.type.toLowerCase()
      );
      if (!ext) {
        return NextResponse.json(
          {
            error:
              "Invalid screenshot format. Please upload a JPG, JPEG, PNG, or WEBP image.",
          },
          { status: 400 }
        );
      }

      if (screenshotEntry.size > CHECKOUT_CONFIG.maxScreenshotBytes) {
        return NextResponse.json(
          {
            error: "Payment screenshot must be 3 MB or smaller.",
          },
          { status: 400 }
        );
      }

      // Ensure private bucket exists
      await admin.storage
        .createBucket("payment-screenshots", {
          public: false,
          fileSizeLimit: CHECKOUT_CONFIG.maxScreenshotBytes,
          allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
        })
        .catch(() => undefined);

      const filePath = `${user.id}/${typedOrder.id}/${Date.now()}.${ext}`;
      const arrayBuffer = await screenshotEntry.arrayBuffer();
      const { error: uploadError } = await admin.storage
        .from("payment-screenshots")
        .upload(filePath, Buffer.from(arrayBuffer), {
          contentType: screenshotEntry.type,
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json(
          {
            error: `Failed to upload payment screenshot: ${uploadError.message}`,
          },
          { status: 500 }
        );
      }
      screenshotPath = filePath;
    }

    const paymentCustomerName =
      customerNameInput.length >= 2
        ? customerNameInput
        : typedOrder.customer_name;
    const paymentCustomerPhone =
      customerPhoneInput.length >= 10
        ? customerPhoneInput
        : typedOrder.customer_phone;

    const { data: insertedPayment, error: paymentError } = await admin
      .from("payments")
      .insert({
        order_id: typedOrder.id,
        user_id: user.id,
        customer_name: paymentCustomerName,
        customer_phone: paymentCustomerPhone,
        amount: typedOrder.total_amount,
        payment_method: "UPI_QR",
        utr_number: utrNumber,
        payment_timestamp: parsedDate.toISOString(),
        screenshot_path: screenshotPath,
        verification_status: "SUBMITTED",
      })
      .select("*")
      .single();

    if (paymentError || !insertedPayment) {
      return NextResponse.json(
        {
          error:
            paymentError?.message ??
            "Could not save payment details. Please try again.",
        },
        { status: 500 }
      );
    }

    const { data: updatedOrder, error: orderUpdateError } = await admin
      .from("orders")
      .update({
        order_status: "PAYMENT_REVIEW",
        payment_status: "SUBMITTED",
        rejection_reason: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", typedOrder.id)
      .select("*")
      .single();

    if (orderUpdateError || !updatedOrder) {
      return NextResponse.json(
        {
          error:
            orderUpdateError?.message ?? "Could not update order payment status.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Payment details submitted successfully. Your payment is waiting for verification.",
        order: updatedOrder,
        payment: insertedPayment,
        adminEmailNotification: { sent: false, skipped: true },
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error submitting payment details.",
      },
      { status: 500 }
    );
  }
}

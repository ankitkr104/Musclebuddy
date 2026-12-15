import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import {
  getWhatsAppServerConfig,
  processOrderDecision,
  sendWhatsAppAdminReply,
  verifyWhatsAppWebhookSignature,
} from "@/lib/whatsappCloud";

interface WhatsAppWebhookPayload {
  entry?: {
    changes?: {
      value?: {
        messages?: {
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          interactive?: {
            type?: string;
            button_reply?: { id?: string; title?: string };
          };
        }[];
      };
    }[];
  }[];
}

/**
 * Official WhatsApp Webhook Verification (GET)
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const { verifyToken } = getWhatsAppServerConfig();
  if (mode === "subscribe" && verifyToken && token === verifyToken && challenge) {
    return new Response(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

function parseDecisionCommand(raw: string): {
  decision?: "APPROVED" | "REJECTED";
  orderNumber?: string;
  reason?: string;
} {
  const trimmed = raw.trim();
  const buttonMatch = trimmed.match(/^(APPROVE|REJECT)_(MB-\d+)$/i);
  if (buttonMatch) {
    return {
      decision:
        buttonMatch[1].toUpperCase() === "APPROVE" ? "APPROVED" : "REJECTED",
      orderNumber: buttonMatch[2].toUpperCase(),
    };
  }

  const textMatch = trimmed.match(
    /^(APPROVE|REJECT)\s+(MB-\d+)(?:\s+(.+))?$/i
  );
  if (textMatch) {
    return {
      decision:
        textMatch[1].toUpperCase() === "APPROVE" ? "APPROVED" : "REJECTED",
      orderNumber: textMatch[2].toUpperCase(),
      reason: textMatch[3]?.trim(),
    };
  }

  return {};
}

/**
 * Official WhatsApp Incoming Webhook Handler (POST)
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyWhatsAppWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: WhatsAppWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WhatsAppWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { adminNumber } = getWhatsAppServerConfig();

  const messages =
    payload.entry?.flatMap((e) =>
      e.changes?.flatMap((c) => c.value?.messages ?? []) ?? []
    ) ?? [];

  for (const msg of messages) {
    const eventId = msg.id;
    const senderDigits = (msg.from ?? "").replace(/\D/g, "");

    // Only accept approval/rejection commands from the configured MuscleBuddy admin number
    if (!senderDigits || !adminNumber || !senderDigits.endsWith(adminNumber.slice(-10))) {
      continue;
    }

    const commandInput =
      msg.interactive?.button_reply?.id ?? msg.text?.body ?? "";
    const parsed = parseDecisionCommand(commandInput);
    if (!parsed.decision || !parsed.orderNumber) {
      continue;
    }

    // Duplicate webhook event protection
    if (admin && eventId) {
      const { data: existingEvent } = await admin
        .from("whatsapp_webhook_events")
        .select("event_id")
        .eq("event_id", eventId)
        .maybeSingle();

      if (existingEvent) {
        continue;
      }

      await admin.from("whatsapp_webhook_events").insert({
        event_id: eventId,
        order_number: parsed.orderNumber,
        action: parsed.decision,
      });
    }

    const result = await processOrderDecision({
      orderNumber: parsed.orderNumber,
      decision: parsed.decision,
      actor: `whatsapp:${senderDigits}`,
      reason: parsed.reason,
    });

    await sendWhatsAppAdminReply(senderDigits, result.message);
  }

  return NextResponse.json({ received: true }, { status: 200 });
}

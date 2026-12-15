import {
  processOrderDecision,
  verifySignedActionToken,
} from "@/lib/whatsappCloud";

function renderHtmlResponse(title: string, message: string, isSuccess: boolean) {
  const accent = isSuccess ? "#183D29" : "#991b1b";
  const badgeBg = isSuccess ? "#EEF5E8" : "#fef2f2";
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} | MuscleBuddy</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #F7F5EA; color: #111714; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 20px; }
    .card { max-width: 440px; width: 100%; background: #fff; border: 1px solid #E2E5DD; border-radius: 20px; padding: 28px; text-align: center; box-shadow: 0 8px 24px rgba(24,61,41,0.08); }
    .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: ${badgeBg}; color: ${accent}; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; }
    h1 { color: ${accent}; font-size: 22px; margin: 14px 0 8px; }
    p { color: #555e57; font-size: 15px; line-height: 1.5; margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">MuscleBuddy Order Action</span>
    <h1>${title}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
  return new Response(html, {
    status: isSuccess ? 200 : 400,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const reason = searchParams.get("reason") ?? undefined;

  const verified = verifySignedActionToken(token);
  if (!verified.valid || !verified.orderNumber || !verified.decision) {
    return renderHtmlResponse(
      "Invalid or Expired Link",
      verified.error ?? "This order action link is not valid.",
      false
    );
  }

  const result = await processOrderDecision({
    orderNumber: verified.orderNumber,
    decision: verified.decision,
    actor: "whatsapp_signed_link",
    reason,
  });

  return renderHtmlResponse(
    result.ok ? `Order ${verified.decision}` : "Action Not Applied",
    result.message,
    result.ok
  );
}

import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminAuth";
import { getNextFulfillmentStage } from "@/lib/approvalTokens";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type {
  DatabaseOrder,
  DatabaseOrderItem,
  DatabasePayment,
} from "@/types";

export interface AdminOrderView extends DatabaseOrder {
  items: DatabaseOrderItem[];
  latestPayment: DatabasePayment | null;
  screenshotSignedUrl: string | null;
  nextStage: { status: string; label: string } | null;
}

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Server database is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: ordersData, error: ordersError } = await admin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (ordersError) {
    return NextResponse.json(
      { error: ordersError.message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const orders = (ordersData ?? []) as DatabaseOrder[];
  if (orders.length === 0) {
    return NextResponse.json(
      { adminEmail: auth.user.email ?? null, orders: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const orderIds = orders.map((o) => o.id);

  const [{ data: itemsData }, { data: paymentsData }] = await Promise.all([
    admin
      .from("order_items")
      .select("*")
      .in("order_id", orderIds)
      .order("created_at", { ascending: true }),
    admin
      .from("payments")
      .select("*")
      .in("order_id", orderIds)
      .order("created_at", { ascending: false }),
  ]);

  const itemsByOrder = new Map<string, DatabaseOrderItem[]>();
  for (const item of (itemsData ?? []) as DatabaseOrderItem[]) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  const latestPaymentByOrder = new Map<string, DatabasePayment>();
  for (const payment of (paymentsData ?? []) as DatabasePayment[]) {
    if (!latestPaymentByOrder.has(payment.order_id)) {
      latestPaymentByOrder.set(payment.order_id, payment);
    }
  }

  const screenshotPaths = Array.from(
    new Set(
      Array.from(latestPaymentByOrder.values())
        .map((p) => p.screenshot_path)
        .filter((p): p is string => Boolean(p))
    )
  );

  const signedUrlMap = new Map<string, string>();
  if (screenshotPaths.length > 0) {
    const { data: signedList } = await admin.storage
      .from("payment-screenshots")
      .createSignedUrls(screenshotPaths, 60 * 60);
    for (const entry of signedList ?? []) {
      if (entry.path && entry.signedUrl) {
        signedUrlMap.set(entry.path, entry.signedUrl);
      }
    }
  }

  const enrichedOrders: AdminOrderView[] = orders.map((order) => {
    const latestPayment = latestPaymentByOrder.get(order.id) ?? null;
    const screenshotSignedUrl = latestPayment?.screenshot_path
      ? signedUrlMap.get(latestPayment.screenshot_path) ?? null
      : null;

    return {
      ...order,
      items: itemsByOrder.get(order.id) ?? [],
      latestPayment,
      screenshotSignedUrl,
      nextStage: getNextFulfillmentStage(order.order_type, order.order_status),
    };
  });

  return NextResponse.json(
    {
      adminEmail: auth.user.email ?? null,
      orders: enrichedOrders,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

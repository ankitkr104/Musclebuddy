import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  CHECKOUT_CONFIG,
  calculateDeliveryFee,
} from "@/config/checkoutConfig";
import { MEALS } from "@/data/meals";
import {
  evaluateOrderingSchedule,
  getOrderingScheduleConfig,
} from "@/lib/orderingSchedule";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { SelectedCustomization } from "@/types";
import { createClient } from "@/utils/supabase/server";

interface IncomingCartItem {
  mealId: string;
  sizeId?: string;
  quantity: number;
  selectedOptionIds?: { groupId: string; optionId: string }[];
}

interface IncomingOrderRequest {
  items: IncomingCartItem[];
  customer: {
    fullName: string;
    phone: string;
    orderType: "pickup" | "delivery";
    deliveryAddress?: string;
    landmark?: string;
    orderInstructions?: string;
  };
}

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
        { error: "Please log in to your MuscleBuddy account to place an order." },
        { status: 401 }
      );
    }

    const scheduleConfig = await getOrderingScheduleConfig();
    const availability = evaluateOrderingSchedule(scheduleConfig);
    if (!availability.isOpen) {
      return NextResponse.json(
        { error: availability.message },
        { status: 403 }
      );
    }

    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        {
          error:
            "Server order database is not configured. Set SUPABASE_SERVICE_ROLE_KEY in .env.local and run supabase/orders_schema.sql.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as IncomingOrderRequest;
    if (!body?.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const customerName = body.customer?.fullName?.trim() ?? "";
    const customerPhone = (body.customer?.phone ?? "").replace(/\D/g, "");
    const orderType = body.customer?.orderType === "pickup" ? "pickup" : "delivery";
    const deliveryAddress = body.customer?.deliveryAddress?.trim() ?? "";
    const landmark = body.customer?.landmark?.trim() ?? "";
    const orderInstructions = body.customer?.orderInstructions?.trim() ?? "";

    if (customerName.length < 2) {
      return NextResponse.json(
        { error: "Please enter a valid customer name." },
        { status: 400 }
      );
    }
    if (customerPhone.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }
    if (orderType === "delivery" && deliveryAddress.length < 5) {
      return NextResponse.json(
        { error: "Please enter a valid delivery address." },
        { status: 400 }
      );
    }
    if (orderType === "delivery" && landmark.length < 2) {
      return NextResponse.json(
        { error: "Please enter a nearby landmark." },
        { status: 400 }
      );
    }

    // Recompute authoritative prices & snapshots strictly on the server
    const verifiedItems: {
      product_id: string;
      product_name: string;
      product_variant: string | null;
      quantity: number;
      unit_price: number;
      item_total: number;
      customizations: SelectedCustomization[];
    }[] = [];

    let subtotal = 0;

    for (const reqItem of body.items) {
      const meal = MEALS.find((m) => m.id === reqItem.mealId);
      if (!meal) {
        return NextResponse.json(
          { error: `Unknown product: ${reqItem.mealId}` },
          { status: 400 }
        );
      }

      const quantity = Number(reqItem.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return NextResponse.json(
          { error: `Invalid quantity for ${meal.name}.` },
          { status: 400 }
        );
      }

      let basePrice = meal.priceInr;
      let productVariant: string | null = null;
      if (meal.sizes && meal.sizes.length > 0) {
        const matchedSize =
          meal.sizes.find((s) => s.id === reqItem.sizeId) ?? meal.sizes[0];
        basePrice = matchedSize.priceInr;
        productVariant = matchedSize.label;
      }

      const customizations: SelectedCustomization[] = [];
      let customizationDelta = 0;

      if (Array.isArray(reqItem.selectedOptionIds) && meal.customizations) {
        for (const chosen of reqItem.selectedOptionIds) {
          const group = meal.customizations.find(
            (g) => g.id === chosen.groupId
          );
          const option = group?.options.find((o) => o.id === chosen.optionId);
          if (group && option) {
            customizations.push({
              groupId: group.id,
              groupTitle: group.title,
              optionId: option.id,
              label: option.label,
              priceDeltaInr: option.priceDeltaInr,
            });
            customizationDelta += option.priceDeltaInr;
          }
        }
      }

      const unitPrice = basePrice + customizationDelta;
      const itemTotal = unitPrice * quantity;
      subtotal += itemTotal;

      verifiedItems.push({
        product_id: meal.id,
        product_name: meal.name,
        product_variant: productVariant,
        quantity,
        unit_price: unitPrice,
        item_total: itemTotal,
        customizations,
      });
    }

    if (subtotal < CHECKOUT_CONFIG.minimumOrderInr) {
      return NextResponse.json(
        {
          error: `Minimum order amount is ₹${CHECKOUT_CONFIG.minimumOrderInr}.`,
        },
        { status: 400 }
      );
    }

    const deliveryCharge = calculateDeliveryFee(subtotal, orderType);
    const totalAmount = subtotal + deliveryCharge;

    const { data: insertedOrder, error: orderInsertError } = await admin
      .from("orders")
      .insert({
        user_id: user.id,
        customer_name: customerName,
        customer_email: user.email ?? null,
        customer_phone: customerPhone,
        delivery_address: orderType === "delivery" ? deliveryAddress : null,
        landmark: orderType === "delivery" && landmark ? landmark : null,
        order_instructions: orderInstructions || null,
        order_type: orderType,
        subtotal,
        delivery_charge: deliveryCharge,
        total_amount: totalAmount,
        order_status: "PENDING_PAYMENT",
        payment_status: "NOT_SUBMITTED",
      })
      .select("*")
      .single();

    if (orderInsertError || !insertedOrder) {
      return NextResponse.json(
        {
          error:
            orderInsertError?.message ??
            "Failed to save order in Supabase. Ensure supabase/orders_schema.sql has been run.",
        },
        { status: 500 }
      );
    }

    const itemRows = verifiedItems.map((item) => ({
      order_id: insertedOrder.id,
      ...item,
    }));

    const { data: insertedItems, error: itemsInsertError } = await admin
      .from("order_items")
      .insert(itemRows)
      .select("*");

    if (itemsInsertError) {
      return NextResponse.json(
        { error: itemsInsertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        order: insertedOrder,
        items: insertedItems ?? [],
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected server error.",
      },
      { status: 500 }
    );
  }
}

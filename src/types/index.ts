export type MealCategory =
  | "all"
  | "complete-meals"
  | "protein-rich"
  | "healthy-snacks";

export interface CategoryConfig {
  id: MealCategory;
  label: string;
  isAvailable: boolean;
}

export type DietaryPreference = "veg" | "non-veg";

export interface MealSizeOption {
  id: "half" | "full";
  label: "Half" | "Full";
  priceInr: number;
}

export interface EstimatedNutrition {
  protein: string;
  energy: string;
  carbs: string;
  energyLabel: "Calories" | "Energy";
  isEstimate: true;
}

export interface CustomizationOption {
  id: string;
  label: string;
  priceDeltaInr: number;
  isDefault?: boolean;
}

export interface CustomizationGroup {
  id: string;
  title: string;
  type: "single" | "multiple";
  required?: boolean;
  options: CustomizationOption[];
}

export interface Meal {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  additionalDescription?: string;
  shortDescription: string;
  fullDescription: string;
  servingSuggestion?: string;
  additionalFeature?: string;
  categories: Exclude<MealCategory, "all">[];
  dietary: DietaryPreference;
  /** Default price (or single price when `sizes` is not present) */
  priceInr: number;
  /** Present only for Half / Full products */
  sizes?: MealSizeOption[];
  imageUrl: string;
  badge?: "bestseller" | "new";
  nutrition: EstimatedNutrition;
  customizations?: CustomizationGroup[];
  tags: string[];
}

export interface SelectedCustomization {
  groupId: string;
  groupTitle: string;
  optionId: string;
  label: string;
  priceDeltaInr: number;
}

export interface CartItem {
  cartItemId: string;
  meal: Meal;
  quantity: number;
  selectedSize?: MealSizeOption;
  unitPriceInr: number;
  selectedCustomizations?: SelectedCustomization[];
  specialInstructions?: string;
}

export type OrderType = "pickup" | "delivery";

export type PaymentGatewayStatus = "pending_collection" | "gateway_ready";

export interface CustomerDetails {
  fullName: string;
  phone: string;
  orderType: OrderType;
  deliveryAddress?: string;
  landmark?: string;
  orderInstructions?: string;
}

export interface OrderPayload {
  items: CartItem[];
  customer: CustomerDetails;
  subtotalInr: number;
  deliveryFeeInr: number;
  totalInr: number;
}

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAYMENT_REVIEW"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PREPARING"
  | "READY"
  | "READY_FOR_PICKUP"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentVerificationStatus =
  | "NOT_SUBMITTED"
  | "SUBMITTED"
  | "VERIFIED"
  | "REJECTED";

export interface DatabasePayment {
  id: string;
  order_id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string;
  amount: number;
  payment_method: string;
  utr_number: string;
  payment_timestamp: string;
  screenshot_path: string | null;
  verification_status: PaymentVerificationStatus;
  verified_at: string | null;
  verified_by: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DatabaseOrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_variant: string | null;
  quantity: number;
  unit_price: number;
  item_total: number;
  customizations: SelectedCustomization[];
}

export interface DatabaseOrder {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  delivery_address: string | null;
  landmark: string | null;
  order_instructions: string | null;
  order_type: OrderType;
  subtotal: number;
  delivery_charge: number;
  total_amount: number;
  order_status: OrderStatus;
  payment_status: PaymentVerificationStatus;
  rejection_reason: string | null;
  approved_by: string | null;
  whatsapp_message_id?: string | null;
  whatsapp_notified_at?: string | null;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  rejected_at: string | null;
  order_items?: DatabaseOrderItem[];
  payments?: DatabasePayment[];
}

export type ApprovalAction = "APPROVE" | "REJECT";

export type EmailNotificationType =
  | "ADMIN_NEW_ORDER"
  | "CUSTOMER_ORDER_RECEIVED"
  | "CUSTOMER_ORDER_APPROVED"
  | "CUSTOMER_ORDER_REJECTED"
  | "CUSTOMER_ORDER_DELIVERED";

export type EmailDeliveryStatus = "PENDING" | "SENT" | "FAILED";

export interface OrderRecord {
  orderId: string;
  placedAt: string;
  estimatedMins: number;
  status: OrderStatus;
  paymentStatus: PaymentGatewayStatus;
  payload: OrderPayload;
}

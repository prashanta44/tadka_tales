export type Cuisine = "north_indian" | "south_indian" | "pan_indian";
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "collected"
  | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentMethod = "cod" | "online";
export type Fulfilment = "delivery" | "pickup";
export type AppRole = "owner" | "admin" | "staff";
export type ComboSlot = "main" | "bread_rice" | "side" | "beverage" | "dessert";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  art: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ModifierOption {
  id: string;
  group_id: string;
  name: string;
  price_paise: number;
  is_available: boolean;
  sort_order: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  kind: "addon" | "choice" | "spice";
  min_select: number;
  max_select: number;
  sort_order: number;
  options: ModifierOption[];
}

export interface Product {
  id: string;
  slug: string;
  category_id: string;
  name: string;
  short_description: string;
  description: string;
  cuisine: Cuisine;
  is_veg: boolean;
  spice_level: number;
  serving_size: string;
  ingredients: string[];
  allergens: string[];
  prep_minutes: number;
  price_paise: number;
  compare_at_paise: number | null;
  image_url: string | null;
  image_alt: string | null;
  art: string | null;
  is_available: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  sort_order: number;
  archived_at: string | null;
  created_at?: string;
}

export interface ProductWithModifiers extends Product {
  modifier_groups: ModifierGroup[];
  category?: Pick<Category, "slug" | "name">;
}

export interface MealCombo {
  id: string;
  slug: string;
  name: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  is_active: boolean;
  slots: { slot: ComboSlot; product_ids: string[] }[];
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: "percent" | "fixed" | "free_delivery";
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  product_ids: string[] | null;
  is_active: boolean;
  used_count: number;
}

export interface DeliveryZone {
  id: string;
  pincode: string;
  area_name: string;
  delivery_fee_paise: number | null;
  eta_minutes: number;
  is_active: boolean;
}

export interface OrderingSettings {
  delivery_fee_paise: number;
  free_delivery_threshold_paise: number;
  min_order_paise: number;
  tax_percent: number;
  pickup_enabled: boolean;
  cod_enabled: boolean;
  online_enabled: boolean;
  temporarily_closed: boolean;
  closed_message: string;
  base_eta_minutes: number;
}

export interface HoursDay {
  day: number; // 0 = Sunday
  open: string; // HH:MM
  close: string; // HH:MM
  closed: boolean;
}

export interface HoursSettings {
  timezone: string;
  days: HoursDay[];
}

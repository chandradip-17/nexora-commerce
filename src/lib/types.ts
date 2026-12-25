export type CategorySlug = "electronics" | "fashion" | "accessories" | "home" | "beauty";

export type ColorFamily =
  | "black" | "white" | "grey" | "beige" | "brown" | "red" | "orange" | "yellow"
  | "green" | "blue" | "purple" | "pink" | "gold";

export type Aesthetic = "minimal" | "warm" | "bold" | "classic" | "technical" | "natural";

export interface ProductColor {
  name: string;
  hex: string;
  family: ColorFamily;
  /** File stem under /images/products/<id>/ */
  image: string;
}

export interface Review {
  author: string;
  rating: number;
  title: string;
  body: string;
}

export interface Product {
  id: string;
  name: string;
  category: CategorySlug;
  /** Singular noun shoppers use, e.g. "headphones". */
  type: string;
  tagline: string;
  description: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  colors: ProductColor[];
  /** cutout: transparent image on a tinted plate. photo: full-bleed photograph. */
  imageKind: "cutout" | "photo";
  plate: "ivory" | "lavender" | "mist" | "sand" | "blush" | "sage";
  /** Extra gallery stems after the colour image. */
  gallery: string[];
  features: string[];
  specs: Record<string, string>;
  tags: string[];
  aesthetics: Aesthetic[];
  pairsWith: string[];
  giftable: boolean;
  isNew?: boolean;
  reviews: Review[];
}

export interface CartLine {
  productId: string;
  color: string;
  quantity: number;
}

export type Interest = "work" | "music" | "travel" | "style" | "home" | "wellness";

export interface Preferences {
  aesthetics: Aesthetic[];
  interests: Interest[];
  /** Comfortable maximum per item, in rupees. 0 means no limit. */
  budget: number;
}

export type DeliveryMethod = "standard" | "express";
export type PaymentMethod = "upi" | "card" | "cod";

export interface ShippingDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderLine extends CartLine {
  name: string;
  unitPrice: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  itemCount: number;
}

export interface Order {
  id: string;
  createdAt: string;
  estimatedDelivery: string;
  lines: OrderLine[];
  totals: Totals;
  code?: string;
  delivery: DeliveryMethod;
  payment: PaymentMethod;
  shipping: ShippingDetails;
  demo: true;
  /** Set when the database could not be reached and only this browser has the order. */
  deviceOnly?: true;
}

export interface Recommendation {
  productId: string;
  reason: string;
  score: number;
}

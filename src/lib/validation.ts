import { z } from "zod";
import { getProduct } from "./catalog.ts";
import { MAX_PER_LINE } from "./pricing.ts";

const text = (max: number) => z.string().trim().max(max);

export const emailSchema = z.string().trim().toLowerCase().max(120).pipe(z.email("Enter an email like name@example.com."));

export const shippingSchema = z.object({
  fullName: text(80).min(2, "Enter the full name for the parcel."),
  email: emailSchema,
  phone: z.string().trim().transform((v) => v.replace(/[\s-]/g, "").replace(/^\+?91(?=\d{10}$)/, "")).pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.")),
  address: text(200).min(8, "Enter a house number and street."),
  city: text(60).min(2, "Enter a city."),
  state: text(60).min(2, "Choose a state."),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),
});

export const cartLineSchema = z
  .object({ productId: z.string().max(60), color: z.string().max(40), quantity: z.number().int().min(1).max(MAX_PER_LINE) })
  .refine((l) => getProduct(l.productId)?.colors.some((c) => c.image === l.color), "This product or colour is no longer available.");

export const orderSchema = z.object({
  lines: z.array(cartLineSchema).min(1, "Your bag is empty.").max(30),
  shipping: shippingSchema,
  delivery: z.enum(["standard", "express"]),
  payment: z.enum(["upi", "card", "cod"]),
  code: z.string().trim().max(20).optional(),
});

export const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(100, "Use 100 characters or fewer.");

export const signUpSchema = z.object({ name: text(60).min(2, "Tell us what to call you."), email: emailSchema, password: passwordSchema });
export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1).max(100) });
const currentPassword = z.string().min(1, "Enter your current password.").max(100);
export const passwordChangeSchema = z.object({ current: currentPassword, password: passwordSchema });
export const deleteAccountSchema = z.object({ current: currentPassword });

export const savedStateSchema = z.object({
  userId: z.uuid(),
  cart: z.array(cartLineSchema).max(150),
  code: z.string().max(20).nullable(),
  wishlist: z.array(z.string().max(60).refine((id) => Boolean(getProduct(id)))).max(100),
  preferences: z.object({
    aesthetics: z.array(z.enum(["minimal", "warm", "bold", "classic", "technical", "natural"])).max(6),
    interests: z.array(z.enum(["work", "music", "travel", "style", "home", "wellness"])).max(6),
    budget: z.number().int().min(0).max(1_000_000),
  }),
});

/** First message per field, ready for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path.at(-1) ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

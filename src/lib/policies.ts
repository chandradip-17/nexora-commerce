export const policies = {
  shipping: {
    title: "Delivery",
    text: "Standard delivery takes about five working days and is free from ₹2,999, otherwise ₹149. Express takes about two working days for ₹299.",
  },
  returns: {
    title: "Returns",
    text: "Send anything back within 14 days of delivery if it is unused and in its packaging. We collect it, and refunds go to the original payment method.",
  },
  payment: {
    title: "Payment",
    text: "This is a demo store, so no money moves. You can choose UPI, card or cash on delivery at checkout and nothing will be charged.",
  },
  discounts: {
    title: "Discount codes",
    text: "Three codes work right now: NEXORA10 (10% off orders over ₹2,000), SETUP12 (12% off three or more different items) and WELCOME500 (₹500 off orders over ₹5,000).",
  },
} as const;
export type PolicyKey = keyof typeof policies;

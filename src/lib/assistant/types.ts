export interface AssistantProduct {
  id: string;
  /** Image stem of the colour to show. */
  color?: string;
  reason: string;
}

/** Carried between turns so "cheaper ones" and "add the second" keep working. */
export interface AssistantState {
  lastQuery?: string;
  lastIds: string[];
}

export interface AssistantContext {
  wishlist: string[];
  cart: string[];
  viewed: string[];
  aesthetics: string[];
  interests: string[];
  budget: number;
}

export interface AssistantReply {
  mode: "ai" | "demo";
  text: string;
  products: AssistantProduct[];
  layout: "list" | "comparison" | "bundle";
  /** Set when the shopper asked for something to go in the bag. The browser performs it. */
  addToCart?: string[];
  bundleTheme?: string;
  followUps: string[];
  state: AssistantState;
}

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

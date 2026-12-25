import { useStore } from "./store.ts";

interface Router { push: (href: string) => void }
export interface TourStep {
  title: string;
  text: string;
  enter?: (router: Router) => void;
  action?: { label: string; run: (router: Router) => void };
}

export const TOUR_SEARCH = "Black headphones under ₹8,000";
export const TOUR_COMPARE = ["halo-over-ear", "monolith-studio", "tempo-wired"];

export const tourSteps: TourStep[] = [
  {
    title: "The homepage",
    text: "Switch the moods under the headline and the set rearranges with real products and a live total. Then scroll a little.",
    enter: (r) => r.push("/"),
  },
  {
    title: "Search in a sentence",
    text: "NEXORA reads colour, product and price out of plain language. Try it with a whole sentence.",
    enter: () => useStore.getState().openSearch(TOUR_SEARCH),
    action: { label: "Run the search", run: (r) => { useStore.getState().set({ searchOpen: false }); r.push(`/search?q=${encodeURIComponent(TOUR_SEARCH)}`); } },
  },
  {
    title: "Ask NEXORA AI",
    text: "The assistant answers only from the catalog, explains each pick and can fill the bag. Ask a follow-up such as “cheaper ones”.",
    enter: () => useStore.getState().openAssistant("Find a premium gift under ₹5,000"),
  },
  {
    title: "Compare three",
    text: "Three pairs of headphones side by side, with the differences that matter called out.",
    enter: (r) => { useStore.getState().setCompare(TOUR_COMPARE); r.push("/compare"); },
  },
  {
    title: "Build a bundle",
    text: "Move the budget and the set rebuilds itself. Swap any piece you do not like.",
    enter: (r) => r.push("/bundles?theme=quiet-desk"),
  },
  {
    title: "Add to the bag",
    text: "The desk set goes in with its bundle code applied. Change quantities or try another code.",
    enter: () => {
      const s = useStore.getState();
      s.addMany(["slate-84", "arc-lamp", "glide-mouse"].filter((id) => !s.cart.some((l) => l.productId === id)).map((productId) => ({ productId })), "SETUP12");
      s.set({ cartOpen: true });
    },
  },
  {
    title: "Check out",
    text: "The form is filled with a sample address. Choose delivery and payment, then place the order. No money moves.",
    enter: (r) => r.push("/checkout?sample=1"),
  },
];

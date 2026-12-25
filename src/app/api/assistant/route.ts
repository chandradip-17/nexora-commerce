import { z } from "zod";
import { localAssistant } from "@/lib/assistant/local";
import { aiConfigured, modelAssistant } from "@/lib/assistant/model";
import { allow } from "@/lib/rate-limit";

const ids = z.array(z.string().max(60)).max(50);
const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1000) })).min(1).max(24),
  context: z.object({ wishlist: ids, cart: ids, viewed: ids, aesthetics: ids, interests: ids, budget: z.number().min(0).max(10_000_000) }),
  state: z.object({ lastQuery: z.string().max(300).optional(), lastIds: ids }),
});

/** Lets the interface label demo mode before the first message is sent. */
export function GET() {
  return Response.json({ mode: aiConfigured() ? "ai" : "demo" });
}

export async function POST(request: Request) {
  if (!allow(request, "assistant", 30)) return Response.json({ error: "That was a lot of messages at once. Give it a minute and try again." }, { status: 429 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") return Response.json({ error: "That message could not be read." }, { status: 400 });

  const { messages, context, state } = parsed.data;
  if (aiConfigured()) {
    try {
      const history = messages.slice(messages.findIndex((m) => m.role === "user"));
      const reply = await modelAssistant(history, context, state);
      if (reply) return Response.json(reply);
    } catch (error) {
      console.error("[assistant] model call failed, using the demo assistant:", error instanceof Error ? error.message : error);
    }
  }
  return Response.json(localAssistant(messages.at(-1)!.text, context, state));
}

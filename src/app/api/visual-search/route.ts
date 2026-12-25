import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { aiConfigured, aiModel, anthropic } from "@/lib/assistant/model";
import { products } from "@/lib/catalog";
import { allow } from "@/lib/rate-limit";

const MAX_BASE64 = 4_000_000;
const bodySchema = z.object({ mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().min(100).max(MAX_BASE64).regex(/^[A-Za-z0-9+/]+=*$/) });

const vocabulary = [...new Set(products.flatMap((p) => [p.type, ...p.tags]))].sort();
const Attributes = z.object({
  summary: z.string(),
  aesthetics: z.array(z.enum(["minimal", "warm", "bold", "classic", "technical", "natural"])),
  subjects: z.array(z.string()),
});

/** Returns what a vision model sees. With no key the browser keeps its own colour reading. */
export async function POST(request: Request) {
  if (!allow(request, "visual", 12)) return Response.json({ error: "Too many pictures at once. Try again in a minute." }, { status: 429 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Use a JPG, PNG or WebP picture under 3 MB." }, { status: 400 });
  if (!aiConfigured()) return Response.json({ mode: "demo" });

  try {
    const response = await anthropic().messages.parse({
      model: aiModel(),
      max_tokens: 2000,
      system: `You read inspiration pictures for a store's visual search. Describe the objects and style, never the identity of any person. "summary" is one plain sentence under 25 words. "subjects" holds up to six entries, most prominent first, copied exactly from this list: ${vocabulary.join(", ")}. "aesthetics" holds one or two values.`,
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: parsed.data.mediaType, data: parsed.data.data } }, { type: "text", text: "Read this picture." }] }],
      output_config: { effort: "low", format: zodOutputFormat(Attributes) },
    });
    if (response.stop_reason === "end_turn" && response.parsed_output) {
      const { summary, aesthetics, subjects } = response.parsed_output;
      return Response.json({ mode: "ai", summary, aesthetics: aesthetics.slice(0, 2), subjects: subjects.filter((s) => vocabulary.includes(s)).slice(0, 6) });
    }
  } catch (error) {
    console.error("[visual-search] model call failed, using colour matching:", error instanceof Error ? error.message : error);
  }
  return Response.json({ mode: "demo" });
}

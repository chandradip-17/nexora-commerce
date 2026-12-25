import { z } from "zod";
import { allow } from "@/lib/rate-limit";
import { createServerSupabase } from "@/lib/supabase/server";
import { emailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!allow(request, "newsletter", 6)) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429 });
  const parsed = z.object({ email: emailSchema }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter an email like name@example.com." }, { status: 422 });

  const supabase = await createServerSupabase();
  if (!supabase) return Response.json({ saved: false });
  const { error } = await supabase.from("newsletter").insert({ email: parsed.data.email });
  // 23505 means the address is already on the list, which is a fine outcome.
  if (error && error.code !== "23505") return Response.json({ error: "We could not save that. Please try again." }, { status: 502 });
  return Response.json({ saved: true });
}

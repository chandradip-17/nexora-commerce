import { z } from "zod";
import { allow } from "@/lib/rate-limit";
import { databaseConfigured, db } from "@/lib/server/db";
import { emailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!allow(request, "newsletter", 6)) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429 });
  const parsed = z.object({ email: emailSchema }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter an email like name@example.com." }, { status: 422 });

  if (!databaseConfigured()) return Response.json({ saved: false });
  try {
    const sql = db();
    await sql`insert into newsletter_subscribers (email) values (${parsed.data.email}) on conflict (email) do nothing`;
    return Response.json({ saved: true });
  } catch (error) {
    console.error("[newsletter]", error instanceof Error ? error.message : "unknown error");
    return Response.json({ error: "We could not save that. Please try again." }, { status: 503 });
  }
}

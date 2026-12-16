import { NextResponse } from "next/server";
import { parseInquiry, sendInquiry } from "@/lib/inquiry";
import { allow, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await allow("contact", clientIp(req), 5, "1 h"))) {
    return NextResponse.json(
      { error: "Too many messages. Email me directly." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: bots fill the hidden field; pretend it worked.
  if (typeof body.company_website === "string" && body.company_website.trim()) {
    return NextResponse.json({ success: true });
  }

  const parsed = parseInquiry(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  const sent = await sendInquiry(parsed.inquiry, "form");
  if (!sent.ok) {
    return NextResponse.json({ error: sent.error }, { status: sent.status });
  }
  return NextResponse.json({ success: true });
}

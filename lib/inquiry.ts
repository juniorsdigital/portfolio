import { Resend } from "resend";
import {
  BUDGET_OPTIONS,
  SERVICE_NEEDS,
  SERVICE_OPTIONS,
  TIMELINE_OPTIONS,
  type ServiceValue,
} from "@/lib/offerings";
import { SITE } from "@/lib/site";

/** A project brief, from the contact form or from an AI assistant over MCP. */
export type Inquiry = {
  name: string;
  email: string;
  phone: string;
  service: ServiceValue;
  needs: string[];
  brand: string;
  brief: string;
  timeline: string;
  budget: string;
  links: string;
};

export type InquirySource = "form" | "mcp";

type Result = { ok: true } | { ok: false; error: string; status: number };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const serviceValues = SERVICE_OPTIONS.map((s) => s.value);
const allNeeds = Array.from(new Set(Object.values(SERVICE_NEEDS).flat()));

function asString(value: unknown, max = 4000) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Trims, caps and checks every field. Unknown `needs` are dropped, not rejected. */
export function parseInquiry(
  body: Record<string, unknown>,
): { ok: true; inquiry: Inquiry } | { ok: false; error: string; status: number } {
  const name = asString(body.name, 80);
  const email = asString(body.email, 120).toLowerCase();
  const service = asString(body.service, 40) as ServiceValue | "";
  const timeline = asString(body.timeline, 40);
  const budget = asString(body.budget, 40);
  const brief = asString(body.brief, 5000);
  const needs = Array.isArray(body.needs)
    ? body.needs
        .filter((n): n is string => typeof n === "string")
        .map((n) => n.trim())
        .filter((n) => allNeeds.includes(n))
        .slice(0, 12)
    : [];

  const fail = (error: string) => ({ ok: false as const, error, status: 400 });
  if (name.length < 2) return fail("Please add your name.");
  if (!EMAIL_RE.test(email)) return fail("Please add a valid email.");
  if (!serviceValues.includes(service as ServiceValue)) return fail("Please choose a service.");
  if (brief.length < 10) return fail("Please add a bit more in the brief.");
  if (timeline && !(TIMELINE_OPTIONS as readonly string[]).includes(timeline)) {
    return fail("Invalid timeline.");
  }
  if (budget && !(BUDGET_OPTIONS as readonly string[]).includes(budget)) {
    return fail("Invalid budget.");
  }

  return {
    ok: true,
    inquiry: {
      name,
      email,
      phone: asString(body.phone, 40),
      service: service as ServiceValue,
      needs,
      brand: asString(body.brand, 120),
      brief,
      timeline,
      budget,
      links: asString(body.links, 2000),
    },
  };
}

/** Emails the brief to John, with Reply-To set to the client. */
export async function sendInquiry(inquiry: Inquiry, source: InquirySource): Promise<Result> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("RESEND_API_KEY is not set");
    return { ok: false, error: "Mail is not configured yet. Email me directly.", status: 503 };
  }

  const { name, email, phone, service, needs, brand, brief, timeline, budget, links } = inquiry;
  const serviceLabel = SERVICE_OPTIONS.find((s) => s.value === service)?.label || service;
  const via = source === "mcp" ? "Sent by the client's AI assistant" : "Sent from the contact form";

  const rows = [
    ["Name", name],
    ["Email", email],
    ["Phone", phone || "—"],
    ["Service", serviceLabel],
    ["Specifics", needs.length ? needs.join(", ") : "—"],
    ["Brand / project", brand || "—"],
    ["Timeline", timeline || "—"],
    ["Budget", budget || "—"],
    ["Links", links || "—"],
    ["Via", via],
  ];

  const htmlRows = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e8e4da;color:#55534d;font-family:Menlo,Consolas,monospace;font-size:13px;width:150px;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e8e4da;color:#0f0f0d;font-size:16px;white-space:pre-wrap;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: SITE.fromEmail,
    to: [SITE.email],
    replyTo: email,
    subject: `New brief${source === "mcp" ? " via AI" : ""} — ${brand || name} (${serviceLabel})`,
    html: `
      <div style="margin:0;background:#f3f0e9;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" style="width:100%;max-width:640px;margin:0 auto;border-collapse:collapse;background:#ffffff;border:1px solid #d3cec2;">
          <tr>
            <td style="padding:24px 28px;background:#0f0f0d;">
              <div style="color:#f3f0e9;font-size:20px;font-weight:800;letter-spacing:-0.01em;">John Swanson<span style="color:#ff5a1f;">.</span></div>
              <div style="color:#a9a59c;font-family:Menlo,Consolas,monospace;font-size:13px;margin-top:6px;">New project brief · ${escapeHtml(serviceLabel)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              <table role="presentation" style="width:100%;border-collapse:collapse;">${htmlRows}</table>
              <p style="margin:28px 0 8px;color:#55534d;font-family:Menlo,Consolas,monospace;font-size:13px;">Brief</p>
              <p style="margin:0;color:#3a3934;font-size:16px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(brief)}</p>
              <p style="margin:28px 0 0;"><a href="mailto:${escapeHtml(email)}" style="display:inline-block;background:#ff5a1f;color:#0f0f0d;font-weight:700;font-size:16px;text-decoration:none;padding:14px 22px;">Reply to ${escapeHtml(name)} →</a></p>
            </td>
          </tr>
        </table>
      </div>
    `,
    text: [
      `New project brief from ${name} <${email}>`,
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      "Brief:",
      brief,
    ].join("\n"),
  });

  if (error) {
    console.error("Resend error:", error);
    return { ok: false, error: "Could not send. Email me directly.", status: 500 };
  }
  return { ok: true };
}

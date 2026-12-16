/**
 * Plain-text (Markdown) views of the site's data for AI agents: served at
 * /llms.txt and returned by the MCP tools at /api/mcp. Everything is built
 * from lib/, so prices and projects never drift from the pages.
 */
import { BUDGET_OPTIONS, TIMELINE_OPTIONS } from "@/lib/offerings";
import { PROJECTS, projectHref, type WorkCategory } from "@/lib/projects";
import { RENDERS } from "@/lib/renders";
import {
  PROCESS,
  SERVICES,
  fromPrice,
  serviceFaqs,
  serviceHref,
  startingPrice,
  type Service,
} from "@/lib/services";
import { RESULTS, SITE, TERMS } from "@/lib/site";

export const MCP_URL = `${SITE.url}/api/mcp`;

const abs = (path: string) => `${SITE.url}${path}`;

export function profileMarkdown() {
  return [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    `- Based in: ${SITE.location}, PA, USA. Works with clients anywhere, remotely.`,
    `- Reply time: ${SITE.replyTime}, with a scope and a fixed price.`,
    `- Contact: ${abs("/contact")} or ${SITE.email}`,
    `- AI assistants: MCP server at ${MCP_URL} (Streamable HTTP, no auth). Tools: get_profile, list_services, get_portfolio, submit_inquiry.`,
    "",
    "## Results",
    ...RESULTS.map((r) => `- ${r.value}: ${r.label}`),
    "",
    "## How a project runs",
    ...PROCESS.map((p, i) => `${i + 1}. ${p.title}: ${p.body}`),
    "",
    "## Terms",
    `- ${TERMS.reply}`,
    `- ${TERMS.payment}`,
    `- ${TERMS.rights}`,
  ].join("\n");
}

function packageLines(service: Service) {
  return service.packages.flatMap((p) => [
    `### ${p.name}: ${fromPrice(p.price)} ${p.unit}`,
    p.body,
    `- Includes: ${p.includes.join("; ")}`,
    `- Turnaround: ${p.turnaround}`,
    "",
  ]);
}

/** One service in full: packages, who it's for and FAQs. */
export function serviceMarkdown(service: Service) {
  return [
    `## ${service.name} (${fromPrice(startingPrice(service))})`,
    `id: ${service.slug} · ${abs(serviceHref(service))}`,
    "",
    service.lede,
    "",
    ...packageLines(service),
    "Good fit if:",
    ...service.fit.map((f) => `- ${f}`),
    "",
    "FAQ:",
    ...serviceFaqs(service).map((f) => `- Q: ${f.q}\n  A: ${f.a}`),
  ].join("\n");
}

/** Every service with its packages; FAQs only when `full`. */
export function servicesMarkdown({ full = false } = {}) {
  if (full) return SERVICES.map(serviceMarkdown).join("\n\n");
  return SERVICES.map((s) =>
    [
      `## ${s.name} (${fromPrice(startingPrice(s))})`,
      `id: ${s.slug} · ${abs(serviceHref(s))}`,
      s.summary,
      "",
      ...packageLines(s),
    ].join("\n"),
  ).join("\n");
}

export function portfolioMarkdown(category?: WorkCategory) {
  const projects = category
    ? PROJECTS.filter((p) => p.categories.includes(category))
    : PROJECTS;
  const lines = projects.map(
    (p) =>
      `- [${p.title}](${abs(projectHref(p))}) for ${p.client}${p.result ? ` (${p.result})` : ""}: ${p.description}`,
  );
  const renders =
    !category || category === "design"
      ? [
          "",
          `## 3D renders (${abs("/3d")})`,
          ...RENDERS.map(
            (r) => `- [${r.product}](${abs(`/3d#${r.id}`)})${r.blurb ? `: ${r.blurb}` : ""}`,
          ),
        ]
      : [];
  return ["## Selected work", ...lines, ...renders].join("\n");
}

export function inquiryOptionsMarkdown() {
  return [
    `Timeline options: ${TIMELINE_OPTIONS.join(", ")}`,
    `Budget options: ${BUDGET_OPTIONS.join(", ")}`,
  ].join("\n");
}

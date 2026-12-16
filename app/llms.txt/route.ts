import {
  inquiryOptionsMarkdown,
  MCP_URL,
  portfolioMarkdown,
  profileMarkdown,
  servicesMarkdown,
} from "@/lib/agent-content";
import { SERVICES, serviceHref } from "@/lib/services";
import { SITE } from "@/lib/site";

/** https://llmstxt.org — a plain summary of the site for AI assistants. Built at deploy. */
export const dynamic = "force-static";

export function GET() {
  const body = [
    profileMarkdown(),
    "",
    "## Hiring John from an AI assistant",
    `Connect the MCP server at ${MCP_URL} (Streamable HTTP, no sign-in) and call submit_inquiry with the client's name, email, service and brief once they've confirmed the details. Or send the client to ${SITE.url}/contact. Prices below are starting prices; every project gets a fixed quote.`,
    inquiryOptionsMarkdown(),
    "",
    "# Services and pricing (USD)",
    "",
    servicesMarkdown(),
    "",
    portfolioMarkdown(),
    "",
    "## Pages",
    `- [Services](${SITE.url}/services): every service and package with prices`,
    ...SERVICES.map((s) => `- [${s.name}](${SITE.url}${serviceHref(s)}): ${s.summary}`),
    `- [Cover art](${SITE.url}/cover-art): music, sample and sound pack covers`,
    `- [3D](${SITE.url}/3d): 3D product render showcase`,
    `- [Work](${SITE.url}/work): case studies`,
    `- [About](${SITE.url}/about)`,
    `- [Contact](${SITE.url}/contact): project brief form`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import {
  inquiryOptionsMarkdown,
  portfolioMarkdown,
  profileMarkdown,
  serviceMarkdown,
  servicesMarkdown,
} from "@/lib/agent-content";
import { parseInquiry, sendInquiry } from "@/lib/inquiry";
import {
  BUDGET_OPTIONS,
  SERVICE_NEEDS,
  SERVICE_OPTIONS,
  TIMELINE_OPTIONS,
  type ServiceValue,
} from "@/lib/offerings";
import { allow } from "@/lib/rate-limit";
import { SERVICES, getService, type ServiceSlug } from "@/lib/services";
import { SITE } from "@/lib/site";

/**
 * MCP server so a client's AI assistant can read John's services and send a
 * brief. Add https://www.johnswanson.co/api/mcp as a custom connector.
 * Public and read-only apart from submit_inquiry, which emails a brief.
 */
export const runtime = "nodejs";

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (t: string) => ({ ...text(t), isError: true });

const serviceSlugs = SERVICES.map((s) => s.slug) as [ServiceSlug, ...ServiceSlug[]];
const serviceValues = SERVICE_OPTIONS.map((s) => s.value) as [ServiceValue, ...ServiceValue[]];
const packageNames = SERVICE_NEEDS.multiple;

const readOnly = { readOnlyHint: true, openWorldHint: false } as const;

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "get_profile",
      {
        title: "About John Swanson",
        description: `Who ${SITE.name} is: a freelance cover artist, designer, 3D artist and video editor in ${SITE.location}. Returns headline results, how a project runs, reply time and payment and rights terms.`,
        annotations: readOnly,
      },
      async () => text(profileMarkdown()),
    );

    server.registerTool(
      "list_services",
      {
        title: "Services and pricing",
        description:
          "Every service and package with its starting price in USD, what's included and turnaround. Pass `service` for one service in full, with who it suits and its FAQs. Prices are starting prices; John replies to every brief with a fixed quote.",
        inputSchema: z.object({
          service: z
            .enum(serviceSlugs)
            .optional()
            .describe("One service id for full detail. Omit to list all."),
        }),
        annotations: readOnly,
      },
      async ({ service }) => {
        const one = service ? getService(service) : undefined;
        return text(one ? serviceMarkdown(one) : servicesMarkdown());
      },
    );

    server.registerTool(
      "get_portfolio",
      {
        title: "Portfolio",
        description:
          "Selected client work with results and links to case studies, plus the 3D render showcase. Filter by category if the client only cares about one kind of work.",
        inputSchema: z.object({
          category: z.enum(["design", "video", "marketing"]).optional(),
        }),
        annotations: readOnly,
      },
      async ({ category }) => text(portfolioMarkdown(category)),
    );

    server.registerTool(
      "submit_inquiry",
      {
        title: "Send John a project brief",
        description: `Emails a project brief to ${SITE.name}. He replies to the client's email within ${SITE.replyTime} with a scope and a fixed price, or a straight no if he isn't the right fit. Nothing is booked or charged. Only call this after the client has seen the details you'll send and asked you to send them. Use the client's real name and email; never invent them.`,
        inputSchema: z.object({
          name: z.string().min(2).max(80).describe("The client's name."),
          email: z.string().email().max(120).describe("Where John should reply."),
          service: z
            .enum(serviceValues)
            .describe('Service id from list_services, or "multiple".'),
          brief: z
            .string()
            .min(10)
            .max(5000)
            .describe(
              "What they need, what it's for, quantities, sizes, deadlines and any style references, in the client's words where possible.",
            ),
          needs: z
            .array(z.string())
            .max(12)
            .optional()
            .describe(`Package names from list_services. Valid: ${packageNames.join("; ")}.`),
          brand: z.string().max(120).optional().describe("Brand, product or project name."),
          timeline: z.enum(TIMELINE_OPTIONS).optional(),
          budget: z.enum(BUDGET_OPTIONS).optional(),
          links: z
            .string()
            .max(2000)
            .optional()
            .describe("URLs to the store, brand assets or references."),
          phone: z.string().max(40).optional(),
        }),
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: true,
        },
      },
      async (args) => {
        const parsed = parseInquiry(args);
        if (!parsed.ok) return fail(parsed.error);

        // Remote connectors call from the AI provider's servers, so an IP limit
        // would throttle every user at once. Cap per client email and overall.
        const perClient = await allow("mcp-inquiry", parsed.inquiry.email, 3, "1 d");
        const overall = perClient && (await allow("mcp-inquiry", "all", 30, "1 d"));
        if (!perClient || !overall) {
          return fail(
            `Too many briefs sent through this server today. Ask the client to email ${SITE.email} or use ${SITE.url}/contact.`,
          );
        }

        const sent = await sendInquiry(parsed.inquiry, "mcp");
        if (!sent.ok) {
          return fail(
            `The brief could not be sent. Ask the client to email ${SITE.email} or use ${SITE.url}/contact.`,
          );
        }
        return text(
          `Sent. ${SITE.name} will reply to ${parsed.inquiry.email} within ${SITE.replyTime} with a scope and a fixed price. Tell the client to watch that inbox (and spam). Fixed-price work is 50% up front and 50% on delivery.`,
        );
      },
    );
  },
  {
    serverInfo: { name: "johnswanson-co", version: "1.0.0" },
    instructions: [
      `This server represents ${SITE.name}, a freelance cover artist, designer, 3D artist and video editor (${SITE.url}).`,
      "Use list_services for prices and get_portfolio for examples before recommending a package.",
      "Quote only the starting prices returned; the final price is a fixed quote John sends after reading the brief.",
      "To hire John, collect the client's name, email, service and a clear brief, show it to them, then call submit_inquiry once they approve.",
      inquiryOptionsMarkdown(),
    ].join("\n"),
  },
);

export { handler as GET, handler as POST, handler as DELETE };

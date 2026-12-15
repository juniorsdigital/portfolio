import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { RenderShowcase } from "@/components/RenderShowcase";
import { SectionHeader } from "@/components/SectionHeader";
import { RENDERS, renderSlides } from "@/lib/renders";
import { pageMetadata } from "@/lib/seo";
import { contactHref, fromPrice, getService, serviceHref, startingPrice } from "@/lib/services";
import { SITE } from "@/lib/site";

const service = getService("3d-product-scenes")!;

export const metadata = pageMetadata({
  title: "3D product renders — Blender scenes & loops",
  description:
    "3D product renders and stylized scenes built in Blender: hero stills, loops and clay-to-final breakdowns. See the work, then get a fixed quote.",
  path: "/3d",
});

export default function RendersPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageGallery",
        name: "3D product renders",
        url: `${SITE.url}/3d`,
        creator: { "@id": `${SITE.url}/#person` },
        image: renderSlides(RENDERS).map(({ render, image }) => ({
          "@type": "ImageObject",
          contentUrl: `${SITE.url}${image.src}`,
          name: render.title,
          description: image.alt,
          width: image.width,
          height: image.height,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "3D", item: `${SITE.url}/3d` },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <section className="pt-16 pb-14 sm:pt-24 sm:pb-20" aria-labelledby="renders-title">
        <div className="wrap">
          <SectionHeader
            as="h1"
            id="renders-title"
            kicker={`3D / ${RENDERS.length} ${RENDERS.length === 1 ? "project" : "projects"}`}
            title={
              <>
                Products,
                <br />
                <span className="text-signal">rendered.</span>
              </>
            }
            aside={
              <p className="text-xl leading-relaxed text-soft">
                Modeled, lit and rendered in Blender. Every scene is built
                around one product and what it&apos;s for.{" "}
                <Link href={serviceHref(service)} className="link text-paper">
                  3D pricing
                </Link>
                .
              </p>
            }
          />
        </div>
      </section>

      <section className="pb-28 sm:pb-36" aria-label="Renders">
        <div className="wrap">
          <RenderShowcase renders={RENDERS} />
        </div>
      </section>

      <section className="on-paper bg-signal py-24 text-ink sm:py-28" aria-labelledby="renders-cta-title">
        <div className="wrap flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="renders-cta-title" className="display display-xl">
              Your product
              <br />
              next.
            </h2>
            <p className="mt-6 max-w-[44ch] text-xl leading-relaxed">
              Scenes start {fromPrice(startingPrice(service)).toLowerCase()}. Send
              photos and measurements, and within {SITE.replyTime} you&apos;ll
              have a fixed quote.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={contactHref(service.slug)} className="btn btn-ink min-h-14 px-8 text-lg">
              Get a quote <span aria-hidden="true">→</span>
            </Link>
            <Link
              href={serviceHref(service)}
              className="btn min-h-14 border border-ink px-8 text-lg font-semibold hover:bg-ink hover:text-paper"
            >
              See packages
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

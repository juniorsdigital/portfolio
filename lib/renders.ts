/**
 * The 3D showcase at /3d. Renders show in this order; the first one is the
 * hero. To add one:
 *
 *   1. Export from Blender as PNG (or a transparent PNG for a product cutout),
 *      2400–3200px on the long side. Convert to WebP or AVIF if you like; Next
 *      resizes and re-encodes either way.
 *   2. Drop it in public/images/renders/ and copy its pixel size into `image`.
 *   3. Optional extras:
 *      - `source`: the product on its own (a cutout or flat render). It sits
 *        beside the scene as "Your product → Realized".
 *      - `views`: more camera angles of the same scene, shown underneath.
 *      - `clay`: a clay or wireframe pass at the same size as `image`, for a
 *        drag-to-compare slider.
 *      - `loop`: an MP4 that plays in place of the still (the still becomes
 *        its poster). Keep it 6–12s, H.264, no audio, under ~6MB.
 */

export type RenderImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type Render = {
  /** URL anchor: /3d#id */
  id: string;
  title: string;
  /** What the product is, one line: "Music pack boxes for OvaniSound". */
  product: string;
  /** One or two sentences on what the render is selling. */
  blurb?: string;
  client?: string;
  year?: string;
  /** Final render; also the poster when `loop` is set. */
  image: RenderImage;
  /** The product by itself, shown beside the scene. Transparent PNG/WebP works best. */
  source?: RenderImage;
  /** Other camera angles of the same scene. */
  views?: (RenderImage & { label?: string })[];
  /** Label on the main image when `views` are shown: "Eye level". */
  imageLabel?: string;
  /** Clay, wireframe or untextured pass, same size as `image`. */
  clay?: RenderImage;
  /** MP4 loop, e.g. "/images/renders/pod-turntable.mp4". */
  loop?: string;
  /**
   * The glow behind and under the render. Pick the product's main color;
   * defaults to the site orange.
   */
  tint?: string;
  /** Short facts shown as tags: "Blender", "Cycles", "4K", "8s loop". */
  specs?: string[];
  /** "full" spans the page; two "half" renders in a row sit side by side. */
  span?: "full" | "half";
};

export const RENDERS: Render[] = [
  {
    id: "foley-summer",
    title: "Your product, realized.",
    product: "Foley: Summer sound effects pack for OvaniSound",
    blurb:
      "The pack's box, built as a real object and set on the beach it sounds like: surf, umbrellas, a beach ball. The same product, now with a place and a reason to click.",
    client: "OvaniSound",
    source: {
      src: "/images/renders/foley-summer-box.webp",
      alt: "Foley: Summer sound effects box for OvaniSound, rendered on its own with a painted beach scene and beach ball on the front",
      width: 2000,
      height: 2000,
    },
    image: {
      src: "/images/renders/foley-summer-beach.webp",
      alt: "The Foley: Summer box standing on a palm-lined beach at the water's edge, with striped umbrellas, surfboards, buckets and a beach ball in the sand",
      width: 1280,
      height: 720,
    },
    tint: "#5aa7e0",
    specs: ["Blender", "Product in scene", "Store & ad art"],
  },
  {
    id: "desk-scene",
    title: "The desk.",
    product: "Sample scene for desk products",
    blurb:
      "Low window light, long shadows and a lived-in desk. A ready-made set for notebooks, mugs, lamps, stationery and gadgets: your product drops in and sits in the light like it belongs there.",
    imageLabel: "Eye level",
    image: {
      src: "/images/renders/desk-eye-level.webp",
      alt: "A pale wooden desk by a large paned window in soft morning haze, with a mustard mug, an open magazine, stacked books, a pencil cup and a wooden chair",
      width: 1920,
      height: 1080,
    },
    views: [
      {
        label: "Overhead",
        src: "/images/renders/desk-overhead.webp",
        alt: "Overhead view of the same desk, with window-frame shadows falling across a notebook, an open design magazine, a cup of coffee and scattered pencils",
        width: 1920,
        height: 1080,
      },
    ],
    tint: "#d8b98a",
    specs: ["Blender", "Sample scene", "Two angles"],
  },
  {
    id: "ovani-lineup",
    title: "The lineup",
    product: "Music pack boxes for OvaniSound",
    client: "OvaniSound",
    image: {
      src: "/images/work/ovani.webp",
      alt: "Five OvaniSound music pack boxes rendered in 3D — Ambient, Dark Fantasy, Ambient Fantasy, Horror and Spooky",
      width: 1600,
      height: 1000,
    },
    tint: "#d9d5cc",
    specs: ["3D box render", "Store art"],
  },
];

/** Every image on the page, in order, for the lightbox and structured data. */
export function renderSlides(renders: Render[]) {
  return renders.flatMap((render) => [
    ...(render.source ? [{ render, image: render.source, label: "Your product" }] : []),
    { render, image: render.image, label: render.source ? "Realized" : render.imageLabel },
    ...(render.views ?? []).map((v) => ({ render, image: v, label: v.label })),
  ]);
}

export type RenderSlide = ReturnType<typeof renderSlides>[number];

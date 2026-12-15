/**
 * The 3D showcase at /3d. Renders show in this order; the first one is the
 * hero. To add one:
 *
 *   1. Export from Blender as PNG (or a transparent PNG for a product cutout),
 *      2400–3200px on the long side. Convert to WebP or AVIF if you like; Next
 *      resizes and re-encodes either way.
 *   2. Drop it in public/images/renders/ and copy its pixel size into `image`.
 *   3. Optional extras: a clay or wireframe pass at the same size (`clay`) adds
 *      a drag-to-compare slider; an MP4 loop (`loop`) plays in place of the
 *      still, which becomes its poster.
 *
 * Keep loops short (6–12s), H.264 MP4, no audio, under ~6MB.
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
  client?: string;
  year?: string;
  /** Final render; also the poster when `loop` is set. */
  image: RenderImage;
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
  {
    id: "ovani-volumes",
    title: "Boxes and stickers",
    product: "Box renders and volume stickers for OvaniSound",
    client: "OvaniSound",
    image: {
      src: "/images/work/ovani-board.webp",
      alt: "OvaniSound 2D volume stickers beside 3D renders of the Analog Gear, Ambient and Ambient Fantasy boxes",
      width: 951,
      height: 610,
    },
    tint: "#9aa3a8",
    specs: ["3D box render", "2D stickers"],
  },
];

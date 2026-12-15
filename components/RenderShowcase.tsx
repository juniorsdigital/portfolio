"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { Dialog } from "@/components/Dialog";
import type { Render } from "@/lib/renders";

const pad = (n: number) => String(n).padStart(2, "0");

const tintStyle = (r: Render) =>
  ({ "--tint": r.tint ?? "var(--signal)" }) as CSSProperties;

/** Cursor spotlight: writes the pointer position to CSS vars, no re-render. */
function trackPointer(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const box = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${((e.clientX - box.left) / box.width) * 100}%`);
  el.style.setProperty("--my", `${((e.clientY - box.top) / box.height) * 100}%`);
}

/** Plays while on screen, pauses off screen, and never autoplays for reduced motion. */
function Loop({ render, priority }: { render: Render; priority: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.controls = true;
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? video.play().catch(() => {}) : video.pause()),
      { threshold: 0.25 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={render.loop}
      poster={render.image.src}
      muted
      loop
      playsInline
      preload={priority ? "auto" : "metadata"}
      aria-label={render.image.alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

/** Drag (or arrow-key) between the clay pass and the final render. */
function Compare({ render, sizes, priority }: { render: Render; sizes: string; priority: boolean }) {
  const [pos, setPos] = useState(50);
  const clay = render.clay!;
  return (
    <>
      <Image
        src={render.image.src}
        alt={render.image.alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={clay.src} alt={clay.alt} fill sizes={sizes} className="object-cover" />
      </div>
      <div
        className="pointer-events-none absolute inset-y-0 w-px bg-paper/90 shadow-[0_0_12px_rgba(0,0,0,0.5)]"
        style={{ left: `${pos}%` }}
        aria-hidden="true"
      >
        <span className="absolute top-1/2 left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-paper/90 bg-ink/70 font-mono text-sm text-paper backdrop-blur-sm">
          ↔
        </span>
      </div>
      <span className="kicker pointer-events-none absolute bottom-4 left-4 bg-ink/70 px-2.5 py-1 text-paper">
        Clay
      </span>
      <span className="kicker pointer-events-none absolute right-4 bottom-4 bg-ink/70 px-2.5 py-1 text-paper">
        Final
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Compare clay pass and final render: ${render.title}`}
        className="compare-range absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </>
  );
}

function Stage({
  render,
  index,
  hero,
  onOpen,
}: {
  render: Render;
  index: number;
  hero: boolean;
  onOpen: () => void;
}) {
  const half = render.span === "half";
  const sizes = half ? "(max-width: 768px) 100vw, 640px" : "(max-width: 1440px) 100vw, 1280px";
  const ratio = `${render.image.width} / ${render.image.height}`;

  return (
    <article
      id={render.id}
      className={`render scroll-mt-28 ${half ? "" : "md:col-span-2"} ${hero ? "render-hero" : "reveal"}`}
      aria-labelledby={`${render.id}-title`}
      style={tintStyle(render)}
    >
      <figure>
        <div
          className="render-stage group relative"
          style={{ aspectRatio: ratio }}
          onPointerMove={trackPointer}
        >
          {render.loop ? (
            <Loop render={render} priority={hero} />
          ) : render.clay ? (
            <Compare render={render} sizes={sizes} priority={hero} />
          ) : (
            <Image
              src={render.image.src}
              alt={render.image.alt}
              fill
              sizes={sizes}
              priority={hero}
              className="object-cover"
            />
          )}
          <span className="render-sheen" aria-hidden="true" />
          <button
            type="button"
            onClick={onOpen}
            className="absolute top-3 right-3 z-10 grid h-11 w-11 place-items-center bg-ink/70 text-paper backdrop-blur-sm transition-colors hover:bg-signal hover:text-ink"
            aria-label={`View ${render.title} full size`}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5" />
            </svg>
          </button>
        </div>
        <figcaption className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-baseline">
          <span className="font-mono text-sm text-signal">{pad(index + 1)}</span>
          <div>
            <h2
              id={`${render.id}-title`}
              className={`display ${hero ? "text-[clamp(2.25rem,4vw,3.5rem)]" : "text-[clamp(1.75rem,3vw,2.5rem)]"}`}
            >
              {render.title}
            </h2>
            <p className="mt-1.5 text-stone">
              {render.product}
              {render.year ? ` · ${render.year}` : ""}
            </p>
          </div>
          {render.specs?.length ? (
            <ul className="flex flex-wrap gap-2 sm:justify-end" aria-label="Specs">
              {render.specs.map((s) => (
                <li key={s} className="kicker border border-line px-2.5 py-1 text-soft">
                  {s}
                </li>
              ))}
            </ul>
          ) : null}
        </figcaption>
      </figure>
    </article>
  );
}

/** Full-size viewer with previous / next (buttons and arrow keys). */
function Lightbox({
  renders,
  index,
  onIndex,
  onClose,
}: {
  renders: Render[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const render = renders[index];
  const many = renders.length > 1;
  const go = useCallback(
    (step: number) => onIndex((index + step + renders.length) % renders.length),
    [index, onIndex, renders.length],
  );

  useEffect(() => {
    if (!many) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many]);

  return (
    <Dialog onClose={onClose} label={render.title} size="xl">
      {(titleId) => (
        <figure className="bg-ink" style={tintStyle(render)}>
          <div className="render-stage relative flex max-h-[80dvh] items-center justify-center">
            {render.loop ? (
              <video
                src={render.loop}
                poster={render.image.src}
                controls
                autoPlay
                muted
                loop
                playsInline
                aria-label={render.image.alt}
                className="h-auto max-h-[80dvh] w-auto max-w-full"
              />
            ) : (
              <Image
                src={render.image.src}
                alt={render.image.alt}
                width={render.image.width}
                height={render.image.height}
                sizes="96vw"
                quality={90}
                className="h-auto max-h-[80dvh] w-auto max-w-full object-contain"
              />
            )}
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-4 sm:px-7">
            <div>
              <p id={titleId} className="text-lg font-bold">
                <span className="mr-3 font-mono text-sm font-normal text-signal">
                  {pad(index + 1)} / {pad(renders.length)}
                </span>
                {render.title}
              </p>
              <p className="text-stone">{render.product}</p>
            </div>
            {many ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => go(-1)} className="btn btn-sm btn-ghost" aria-label="Previous render">
                  <span aria-hidden="true">←</span>
                </button>
                <button type="button" onClick={() => go(1)} className="btn btn-sm btn-ghost" aria-label="Next render">
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : null}
          </figcaption>
        </figure>
      )}
    </Dialog>
  );
}

export function RenderShowcase({ renders }: { renders: Render[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <div className="grid gap-x-8 gap-y-20 md:grid-cols-2 md:gap-y-28">
        {renders.map((render, i) => (
          <Stage key={render.id} render={render} index={i} hero={i === 0} onOpen={() => setOpen(i)} />
        ))}
      </div>
      {open !== null ? (
        <Lightbox renders={renders} index={open} onIndex={setOpen} onClose={close} />
      ) : null}
    </>
  );
}

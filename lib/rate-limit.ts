import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Rate limits that hold across every serverless instance when Upstash Redis
 * is connected (Vercel Marketplace → Upstash sets KV_REST_API_URL and
 * KV_REST_API_TOKEN). Without it, each instance keeps its own in-memory count,
 * which is fine for local dev but leaks under real traffic.
 */
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const limiters = new Map<string, Ratelimit>();
const memory = new Map<string, number[]>();

const UNIT_MS = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const;

function windowMs(window: Duration) {
  const [, n, unit] = window.match(/^(\d+)\s*(ms|s|m|h|d)$/) ?? [];
  if (unit === "ms") return Number(n);
  return Number(n) * UNIT_MS[unit as keyof typeof UNIT_MS];
}

function memoryLimit(key: string, max: number, window: Duration) {
  const now = Date.now();
  const recent = (memory.get(key) || []).filter((t) => now - t < windowMs(window));
  if (recent.length >= max) {
    memory.set(key, recent);
    return false;
  }
  recent.push(now);
  memory.set(key, recent);
  return true;
}

/** True when the call is allowed; false when `key` has used up its window. */
export async function allow(
  bucket: string,
  key: string,
  max: number,
  window: Duration,
): Promise<boolean> {
  const id = `${bucket}:${key}`;
  if (!redis) return memoryLimit(id, max, window);

  const name = `${bucket}:${max}:${window}`;
  let limiter = limiters.get(name);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(max, window),
      prefix: `rl:${bucket}`,
    });
    limiters.set(name, limiter);
  }
  try {
    const { success } = await limiter.limit(key);
    return success;
  } catch (err) {
    // Redis down: fall back rather than block every inquiry.
    console.error("Rate limit store error:", err);
    return memoryLimit(id, max, window);
  }
}

export function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

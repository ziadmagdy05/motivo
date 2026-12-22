// Public and private requests deliberately use separate caching policies.
export type Row = Record<string, unknown>;
export type Result = { ok: true; rows: Row[] } | { ok: false; reason: string };
type FetchOptions = RequestInit & { next?: { revalidate: number } };
const gateway = () => (process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

async function read(endpoint: string, options: FetchOptions): Promise<Result> {
  try {
    const response = await fetch(`${gateway()}/api/${endpoint}`, {
      ...options, signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { ok: false, reason: response.status === 401 || response.status === 403 ? "Sign in with an authorized account to view this service." : `Service unavailable (${response.status}).` };
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) return { ok: false, reason: "Unexpected service response." };
    return { ok: true, rows: payload.filter((item): item is Row => typeof item === "object" && item !== null && !Array.isArray(item)) };
  } catch { return { ok: false, reason: "Service currently unavailable. Please try again later." }; }
}
export function readLive(endpoint: string, token?: string) {
  return read(endpoint, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : {} });
}
export function readPublic(endpoint: "vehicles" | "branches" | "reviews") {
  return read(endpoint, { next: { revalidate: 60 } });
}
export function text(value: unknown, fallback = "—"): string {
  return typeof value === "string" && value.trim() ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : fallback;
}
export function money(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value) ? `${value.toLocaleString("en-EG")} EGP` : "—";
}

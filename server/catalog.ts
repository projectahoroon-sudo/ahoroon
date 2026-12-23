import type { Express, Request, Response } from "express";
import { Firestore, collection, doc, getDoc, getDocs } from "firebase/firestore";
import staticImages from "./static-images.json";

// Photos already exported to /public/img/p at build time (name = collection-id-fingerprint.webp).
const STATIC = new Set<string>(staticImages as string[]);

/**
 * Read-protection for the free-tier Firestore database (50,000 document reads per day, no way to raise it).
 *
 *  - GET /api/catalog: products, categories, producers, press and banners in one JSON, cached on Vercel's
 *    edge for 45 minutes. Thousands of visitors then cost only a few hundred reads a day instead of
 *    ~110 reads per visit.
 *  - GET /api/img/:col/:id: the photos that are stored inside documents as base64 text are served as real
 *    image files with a year-long cache, so they are no longer re-downloaded with every product list.
 *    The URL carries a short fingerprint of the photo, so a photo replaced in the admin gets a new URL.
 */

const SITE = "https://www.ahoroon.com";

const COLS = new Set(["products", "producers", "press", "sliders", "settings"]);
const IMG_FIELDS: Record<string, string[]> = {
  products: ["image", "images"],
  producers: ["img"],
  press: ["img"],
  sliders: ["imageUrl"],
  settings: ["logoUrl", "footerLogoUrl"],
};

function fingerprint(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += Math.max(1, Math.floor(s.length / 4096))) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36) + s.length.toString(36);
}

export function imgUrl(col: string, id: string, field: string, value: string, index?: number): string {
  const name = `${col}-${id}-${fingerprint(value)}.webp`;
  if (STATIC.has(name)) return `/img/p/${name}`;
  const q = `f=${field}${index !== undefined ? `&i=${index}` : ""}&v=${fingerprint(value)}`;
  return `/api/img/${col}/${encodeURIComponent(id)}?${q}`;
}

/** Replace base64 photos in a document with image URLs; drop server-only fields. */
function clean(col: string, id: string, data: any) {
  const out: any = { id, ...data };
  for (const f of IMG_FIELDS[col] || []) {
    const v = out[f];
    if (typeof v === "string" && v.startsWith("data:")) out[f] = imgUrl(col, id, f, v);
    if (Array.isArray(v)) out[f] = v.map((x: any, i: number) => (typeof x === "string" && x.startsWith("data:") ? imgUrl(col, id, f, x, i) : x));
  }
  if (col === "products") delete out.costPrice;
  for (const k of Object.keys(out)) {
    const v = out[k];
    if (v && typeof v === "object" && typeof v.toMillis === "function") out[k] = v.toMillis();
  }
  return out;
}

let memo: { t: number; body: string; data: any } | null = null;
const MEMO_MS = 45 * 60 * 1000;
let inflight: Promise<void> | null = null;

/** The catalogue, built at most once per 45 minutes per server instance and shared by every route
 *  (shop catalogue, product/category share pages, sitemap), so those routes cost no extra reads. */
async function savedSnapshot(): Promise<string | null> {
  try {
    const r = await fetch(`${SITE}/catalog-snapshot.json`, { signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.text() : null;
  } catch { return null; }
}

/** For share pages and the sitemap: use the edge-cached /api/catalog, so a cold server start costs no
 *  database reads (each one used to read the whole catalogue again and drained the daily quota). */
let shared: { t: number; data: any } | null = null;
export async function getSharedCatalog(): Promise<any> {
  if (shared && Date.now() - shared.t < 10 * 60 * 1000) return shared.data;
  let body: string | null = null;
  try {
    const r = await fetch(`${SITE}/api/catalog`, { signal: AbortSignal.timeout(12000) });
    if (r.ok) body = await r.text();
  } catch { /* use the snapshot */ }
  body = body || await savedSnapshot();
  if (!body) throw new Error("catalog unavailable");
  shared = { t: Date.now(), data: JSON.parse(body) };
  return shared.data;
}

export async function getCatalog(db: Firestore): Promise<any> {
  if (!memo || Date.now() - memo.t > MEMO_MS) {
    if (!inflight) {
      inflight = buildCatalog(db)
        .then(body => { memo = { t: Date.now(), body, data: JSON.parse(body) }; })
        .finally(() => { inflight = null; });
    }
    try { await inflight; } catch (e) { if (!memo) throw e; }
  }
  return memo!.data;
}

async function buildCatalog(db: Firestore): Promise<string> {
  const read = async (col: string) => {
    try {
      const snap = await Promise.race([
        getDocs(collection(db, col)),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), 8000)),
      ]);
      return snap.docs.map(d => clean(col, d.id, d.data()));
    } catch (e) {
      console.error(`[catalog] ${col} failed:`, (e as Error).message);
      return null;
    }
  };
  const [products, categories, producers, press, sliders] = await Promise.all([
    read("products"), read("categories"), read("producers"), read("press"), read("sliders"),
  ]);
  if (!products) throw new Error("products unavailable");
  const byCreated = (a: any, b: any) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
  const byOrder = (a: any, b: any) => (Number(a.order) || 0) - (Number(b.order) || 0);
  return JSON.stringify({
    t: Date.now(),
    products: products.sort(byCreated),
    categories: categories || [],
    producers: (producers || []).sort(byOrder),
    press: (press || []).sort(byOrder),
    sliders: (sliders || []).sort(byOrder),
  });
}

export function registerCatalogRoutes(app: Express, getDb: () => Firestore | null) {
  app.get("/api/catalog", async (_req: Request, res: Response) => {
    try {
      const db = getDb();
      if (!db) throw new Error("db not ready");
      await getCatalog(db);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=60, s-maxage=2700, stale-while-revalidate=86400, stale-if-error=86400");
      res.status(200).send(memo!.body);
    } catch (e) {
      console.error("[catalog] failed:", (e as Error).message);
      if (memo) {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=30, s-maxage=120");
        return res.status(200).send(memo.body);
      }
      const snapshot = await savedSnapshot();
      if (snapshot) {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=60, s-maxage=600");
        return res.status(200).send(snapshot);
      }
      res.setHeader("Cache-Control", "no-store");
      res.status(503).json({ error: "catalog unavailable" });
    }
  });

  app.get("/api/img/:col/:id", async (req: Request, res: Response) => {
    const col = String(req.params.col);
    const id = String(req.params.id);
    const field = String(req.query.f || "");
    if (!COLS.has(col) || !(IMG_FIELDS[col] || []).includes(field) || id.length > 128) {
      return res.status(404).end();
    }
    try {
      const db = getDb();
      if (!db) throw new Error("db not ready");
      const snap = await getDoc(doc(db, col, id));
      let v: any = snap.exists() ? (snap.data() as any)[field] : undefined;
      if (Array.isArray(v)) v = v[Number(req.query.i) || 0];
      if (typeof v !== "string") return res.status(404).end();
      if (!v.startsWith("data:")) return res.redirect(301, v);
      const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(v);
      if (!m || !/^image\//.test(m[1])) return res.status(404).end();
      const buf = m[2] ? Buffer.from(m[3], "base64") : Buffer.from(decodeURIComponent(m[3]));
      res.setHeader("Content-Type", m[1]);
      res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.status(200).send(buf);
    } catch (e) {
      console.error("[img] failed:", (e as Error).message);
      res.setHeader("Cache-Control", "no-store");
      res.status(503).end();
    }
  });
}

import type { Express, Request, Response } from "express";
import { Firestore, collection, doc, getDoc, getDocs } from "firebase/firestore";
import { readFileSync } from "fs";
import { join } from "path";
import { imgUrl } from "./catalog";

/**
 * Search-engine and social-share support for the single-page shop.
 *  - /sitemap.xml: every product and category, built from Firestore.
 *  - /product/:id, /category/:id, /dampotto: the normal index.html, but with the page's own
 *    <title>, description, Open Graph tags and JSON-LD written into the HTML, so Google, Facebook
 *    and WhatsApp see the right title and photo without running JavaScript.
 * Any failure falls back to the untouched index.html, so the shop never breaks because of this.
 */

const SITE = "https://www.ahoroon.com";
const DEFAULT_IMAGE = `${SITE}/brand/og-default.jpg`;

const esc = (s: string) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const nfc = (s: string) => String(s || "").normalize("NFC");

function absImage(img?: string): string {
  if (!img || img.startsWith("data:")) return DEFAULT_IMAGE;
  return img.startsWith("http") ? img : `${SITE}${img.startsWith("/") ? "" : "/"}${img}`;
}

function packPrice(p: any): number {
  const size = Number(p.size || p.moq || 1) || 1;
  return Math.round(Number(p.price) * size);
}

let shellCache: { t: number; html: string } | null = null;
async function loadShell(req: Request): Promise<string> {
  if (shellCache && Date.now() - shellCache.t < 5 * 60 * 1000) return shellCache.html;
  // 1) the built index.html shipped with the function (vercel.json includeFiles)
  for (const p of [join(process.cwd(), "dist", "index.html")]) {
    try {
      const html = readFileSync(p, "utf8");
      if (html.includes("<!--seo:start-->")) { shellCache = { t: Date.now(), html }; return html; }
    } catch { /* try next */ }
  }
  // 2) fall back to fetching it from the site itself
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const r = await fetch(`${proto}://${host}/index.html`, { headers: { "x-ahoroon-shell": "1" } });
  if (!r.ok) throw new Error(`shell ${r.status}`);
  const html = await r.text();
  if (!html.includes("<!--seo:start-->")) throw new Error("shell not the app page");
  shellCache = { t: Date.now(), html };
  return html;
}

interface Meta {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: string;
  jsonLd?: object[];
}

function inject(html: string, m: Meta): string {
  const url = `${SITE}${m.path}`;
  const image = absImage(m.image);
  const title = m.title.includes("আহরোণ") ? m.title : `${m.title} | আহরোণ`;
  const desc = m.description.replace(/\s+/g, " ").trim().slice(0, 300);
  const block = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${esc(m.type || "website")}" />`,
    `<meta property="og:site_name" content="আহরোণ (Ahoroon)" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:locale" content="bn_BD" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...(m.jsonLd || []).map(j => `<script type="application/ld+json" data-page-ld>${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  ].join("\n    ");
  const start = html.indexOf("<!--seo:start-->");
  const end = html.indexOf("<!--seo:end-->");
  if (start === -1 || end === -1) return html;
  return html.slice(0, start) + "<!--seo:start-->\n    " + block + "\n    " + html.slice(end);
}

export function shellStatus() {
  try { return readFileSync(join(process.cwd(), "dist", "index.html"), "utf8").includes("<!--seo:start-->") ? "file" : "file-without-marker"; }
  catch { return "fetch"; }
}

export function registerSeoRoutes(app: Express, getDb: () => Firestore | null) {
  const send = (res: Response, html: string, maxAge = 600) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=86400`);
    res.status(200).send(html);
  };

  const render = (build: (req: Request) => Promise<Meta | null>) => async (req: Request, res: Response) => {
    let shell = "";
    try {
      shell = await loadShell(req);
      const meta = await build(req);
      send(res, meta ? inject(shell, meta) : shell);
    } catch (e) {
      console.error("[seo] render failed:", e);
      if (shell) return send(res, shell, 60);
      // Last resort: send the visitor to the same page with ?s=1, which vercel.json serves as the plain app shell.
      res.setHeader("Cache-Control", "no-store");
      const q = new URLSearchParams(req.query as any);
      q.set("s", "1");
      res.redirect(302, `${req.path}?${q.toString()}`);
    }
  };

  app.get("/product/:id", render(async req => {
    const db = getDb();
    if (!db) return null;
    const snap = await getDoc(doc(db, "products", String(req.params.id)));
    if (!snap.exists()) return null;
    const p: any = snap.data();
    const real = Number(p.price) > 1;
    const inStock = p.stock === undefined || Number(p.stock) > 0;
    const desc = String(p.description || "").replace(/[*#]/g, "") || `${p.name} — আহরোণ থেকে কিনুন। সারাদেশে ক্যাশ অন ডেলিভারি।`;
    return {
      title: p.name,
      description: desc,
      path: `/product/${snap.id}`,
      image: typeof p.image === "string" && p.image.startsWith("data:") ? imgUrl("products", snap.id, "image", p.image) : p.image,
      type: "product",
      jsonLd: [{
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        description: desc,
        image: p.image ? [absImage(String(p.image).startsWith("data:") ? imgUrl("products", snap.id, "image", p.image) : p.image)] : undefined,
        brand: { "@type": "Brand", name: "আহরোণ" },
        ...(real ? {
          offers: {
            "@type": "Offer",
            url: `${SITE}/product/${snap.id}`,
            priceCurrency: "BDT",
            price: packPrice(p),
            availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        } : {}),
      }],
    };
  }));

  app.get("/category/:id", render(async req => {
    const id = String(req.params.id);
    if (id === "all") {
      return {
        title: "সব পণ্য — খাঁটি চাল, মশলা, তেল, মধু ও আরও",
        description: "আহরোণের সব পণ্য — আদি জাতের চাল, দেশি ডাল ও মশলা, ঘানির তেল, মধু, গুড়, শুটকি ও ঐতিহ্যবাহী খাবার। সারাদেশে ক্যাশ অন ডেলিভারি।",
        path: "/category/all",
      };
    }
    const db = getDb();
    if (!db) return null;
    const snap = await getDoc(doc(db, "categories", id));
    if (!snap.exists()) return null;
    const c: any = snap.data();
    return {
      title: `${c.name} — আহরোণ`,
      description: `${c.name} — কৃষক ও কারিগরের কাছ থেকে সরাসরি সংগ্রহ করা খাঁটি পণ্য। সারাদেশে ক্যাশ অন ডেলিভারি।`,
      path: `/category/${encodeURIComponent(snap.id)}`,
    };
  }));

  app.get("/dampotto", render(async () => ({
    title: "দাম্পত্য আচার — ঐতিহ্যবাহী ভেষজে হাতে বানানো | আহরোণ",
    description: "বুনো গাছের শেকড়, বীজ, নির্যাস আর বনের কাঁচা মধু — পুরোনো দিনের ভেষজ ধারায় হাতে বানানো দাম্পত্য আচার। ২৫০ গ্রাম ৳১১০০, সারাদেশে ক্যাশ অন ডেলিভারি।",
    path: "/dampotto",
    image: "/lp/dampotto/jar-1-960.webp",
    type: "product",
  })));

  app.get(["/sitemap.xml", "/api/sitemap.xml"], async (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const urls: { loc: string; pri: string; freq: string }[] = [
      { loc: "/", pri: "1.0", freq: "daily" },
      { loc: "/category/all", pri: "0.9", freq: "daily" },
      { loc: "/categories", pri: "0.7", freq: "weekly" },
      { loc: "/dampotto", pri: "0.9", freq: "weekly" },
      { loc: "/about", pri: "0.6", freq: "monthly" },
      { loc: "/contact", pri: "0.5", freq: "monthly" },
      { loc: "/delivery-policy", pri: "0.3", freq: "yearly" },
      { loc: "/refund-policy", pri: "0.3", freq: "yearly" },
      { loc: "/privacy-policy", pri: "0.3", freq: "yearly" },
    ];
    try {
      const db = getDb();
      if (db) {
        const [cats, prods] = await Promise.all([getDocs(collection(db, "categories")), getDocs(collection(db, "products"))]);
        cats.forEach(c => urls.push({ loc: `/category/${encodeURIComponent(nfc(c.id))}`, pri: "0.7", freq: "weekly" }));
        prods.forEach(p => urls.push({ loc: `/product/${p.id}`, pri: "0.8", freq: "weekly" }));
      }
    } catch (e) {
      console.error("[seo] sitemap data failed:", e);
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(u => `  <url><loc>${esc(SITE + u.loc)}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`)
      .join("\n")}\n</urlset>\n`;
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(xml);
  });
}

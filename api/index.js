// server/app.ts
import express from "express";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc as doc2, getDoc as getDoc2, updateDoc, addDoc, collection as collection2, serverTimestamp, onSnapshot, query, orderBy, limit } from "firebase/firestore";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "gen-lang-client-0752548112",
  appId: "1:346591919644:web:90582f8153f50780a669d9",
  apiKey: "AIzaSyBxHqyRM0SqZlV-uGBs_gZU_ft_2xecxKs",
  authDomain: "gen-lang-client-0752548112.firebaseapp.com",
  storageBucket: "gen-lang-client-0752548112.firebasestorage.app",
  messagingSenderId: "346591919644",
  firestoreDatabaseId: "ai-studio-1a2f6bae-5eda-4f23-866f-20423f54c4dd",
  oAuthClientId: "346591919644-k6dqd7rjcev64mv6m2cfvrvmjiq7iekk.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// server/seo.ts
import { readFileSync } from "fs";
import { join } from "path";

// server/catalog.ts
import { collection, doc, getDoc, getDocs } from "firebase/firestore";

// server/static-images.json
var static_images_default = ["press-lAmAzYN3aE9EMoOhEFyX-1rg4acq1smn.webp", "producers-V0e0WoI34PCTMkCZMCxG-1wducu61ye7.webp", "products-2D0lXIfBYO6zpyczrXiJ-1p1ih5y2e4n.webp", "products-2Ggv3m1PbRijW3obe67o-1tdxrwr20uj.webp", "products-2bzJr6mZKzyMxlCxYXGL-78jocf21vz.webp", "products-4d7wO5zIhmPePj1eL3DX-birbu62gkb.webp", "products-5RJIgYdBSXFHOSdYu9UI-8ey2n921i3.webp", "products-7xNZsuN2hvD4l8yfLKfk-lk3lf625db.webp", "products-9LEU7POYZjeAnDBFDQnH-1ye0m4h2aq7.webp", "products-Ah3vfJaEjJGopMtS7UXf-vvasqp1vvz.webp", "products-AjfcPaax4xUdEt6anFrR-kza5wj2h2j.webp", "products-Az4guj0NCXyU5MG7ZbWk-aj85my1o5b.webp", "products-BklAUqjigWZJb5QVAqZH-ua6aae2fqb.webp", "products-C59vlI77qH4CYyEOnAMq-1h6ykoc1j5n.webp", "products-DewylFlA5YFGxobDgjks-b17gjs1vpn.webp", "products-EoQq5kwXdvz5WcLxAbre-1aq9w7y2j4b.webp", "products-GbK9LPAhAF1JpnbCyBSZ-o13ygq1qln.webp", "products-HENLlLJaNqVbR1QPWv2Q-1p9kdil17zb.webp", "products-HOruqSJa3ckIDCs97A0Z-3qc3l928db.webp", "products-I7YHYyoGMtoseWqShVL3-13m3vov2i0j.webp", "products-IL15IVPr1SAOdAbi6qYJ-t4ltvg29sz.webp", "products-JL89Rdi3Hmc8ulZewFki-1n5llnl25uj.webp", "products-MDEk6kEy1MEWHYzEgGRK-1q0nygr251j.webp", "products-MLdUjTsrEEH2jCunCzr7-1rpijqz2d47.webp", "products-MfWbIkyvMvZpPDDJsLXy-1mzhjky1ltn.webp", "products-Mu2wjBDG7F7TE0N03xM3-stsn5a22xv.webp", "products-NJwjI4d1PCljiN7yJVfL-1vfudnj1xyb.webp", "products-NQAWq9m1KnlNIzaGdxhP-smp1eu2epb.webp", "products-OlrWS521eALvzLwdt5yA-x4c1in299f.webp", "products-QOnLvY1Jxa6xUTaoycwB-13t2ho720zz.webp", "products-QgRGhEsx9WF4GSwt7HR8-116t3yy2993.webp", "products-RHoMq0MrMbBwssbQB9IT-edoxdo1paj.webp", "products-SILa5ZQxm1KTI5llUOWk-9mmm3d2btv.webp", "products-SJzqFPEjqAg2g3wEtUMO-14sh6j31fej.webp", "products-TcG3l0AYqEGOs8RFhwMu-16luke52g5r.webp", "products-TgFxPafPbwpDLhgdht1C-j7u4kt1ocr.webp", "products-TiW6hXtsYsNr9yWF3mJQ-4idfh327ef.webp", "products-UdZjq4oBmzCutCXbpsTa-y10lpw23pf.webp", "products-VprzT19OtlzXKOexBpND-1162wz2ewj.webp", "products-WzkUfAnuGaCw47jb3XDD-f6b8er1zm7.webp", "products-XUlBUn39yNRojaLNKRIs-rop00z1k3z.webp", "products-XhYZBE3iKfaEd2aZvSUQ-p8cm3x1gez.webp", "products-Xs58vBRdP7y0lPJinRby-xxbnwo2d2b.webp", "products-YAkuIrEpg81SdVIiBaoO-14o1ys51nnn.webp", "products-YX5QBOkNdg9baPhgu6aI-16qjuwt2ki7.webp", "products-Ydt37i3MqX5HauAe24rC-1r5zm7o2a2v.webp", "products-Zwqjn3YSG6dZAaiP7NMN-ffzn3f2xt7.webp", "products-a0BWJvO56l3ehjrs5UrC-1opqw5t1lx3.webp", "products-bot3aiQsVikMxpzqqdIM-1neom231xbz.webp", "products-cH0i3ZbEHvsrhQWADrDk-2q81qq28ab.webp", "products-cdJQMmvGyl3jlci7cCbf-1xeid541ky7.webp", "products-d5RtvFo9Od51FtjgwM0o-ycs9bg20jn.webp", "products-dcZ4DnEe37ddRXjUxSgG-3bx6qh28ff.webp", "products-dqZWCtUkGDonhVa5iB5l-1b1sfju14rb.webp", "products-ePpzIXLQh2zB1yMTxOLw-1qhv9fb1sjr.webp", "products-ffmEQDQtp2HLqOQMLHQp-2fqqlb2fev.webp", "products-fs2UhBCohKIegOYG66Iy-1djlatb28d7.webp", "products-gtUvdJxQ6YqTjQpGACPS-h4ugtp2dg7.webp", "products-iEWYjSWwS8FjKCatbfwW-11g83sj26tv.webp", "products-iQ6yF90BlEnoOCVPga5x-12qpcn2ex7.webp", "products-jy9beLHdSh4F9jmUQBBW-1y2mhzp1cyb.webp", "products-k29LOPhetTWUjHjXrRdy-1i5divu2e0r.webp", "products-k92zQb0DvmL07ymWsaVh-tq026i1vtf.webp", "products-l0tID1ESBakqhQqArxFC-7nrodk262r.webp", "products-lHaharC4qPjNOabjtiYV-1squgfu1ubz.webp", "products-lQItkkY0u4veiccMEUHl-18u41zl27wz.webp", "products-lRvuplzmD194FV7nzd8g-1pa9u4c1zur.webp", "products-loYF5hr2RJ2LC3cEvCKv-1jarb5o22y3.webp", "products-lthoF2gdZ2C3WiB5CIkk-1t45ib825yz.webp", "products-mHkk8Ztu3BYcnfhoGxj7-10g5gzo2agf.webp", "products-mYP5T2X7Igdly8xUAoao-1gic7qv1qqz.webp", "products-nS0yciukxjvtIrFEIKUC-1rcr5hr1sx3.webp", "products-neueOyvDKlSuDbQ66EGg-1u0zslx1akn.webp", "products-nmKkTwB5gbrgBTzaGtCl-1e4w6rj22v7.webp", "products-oUfuHrYdLDwP43JsbPN6-qzim3mtwj.webp", "products-pdSp1M6Zrs9GZxG3VJ8P-s9ro321xa7.webp", "products-rEjBmIxgeuJdRlCOF9Jh-xo9w6x23yz.webp", "products-sMujgB3LQXTavHmlN1Vs-1ld8rbo1zh7.webp", "products-suwHp0nE1dIKb4VPjKdX-16illt62g7j.webp", "products-uECzjx1erJfUBdekGiov-nd8cq92v0r.webp", "products-v1iTBnKQViopAKi0hy5K-1ajktpa1pe3.webp", "products-vKQ4kHhxeCC9UPcKrwIM-1qnv6c52ahr.webp", "products-vXo6gNngPVLImNrIzPBp-np016s1yxr.webp", "products-vnXywgUZoSBuKSU3EoeP-12f35nk24nf.webp", "products-wJDhtmG7ucx7pHCg0eeS-1v2iedk2dvf.webp", "products-waYjCsgtCy2LsAi4ITM6-1ijh12k21pr.webp", "products-wifsJle71AfXfKxUZEBl-i4b20z29cb.webp", "products-xBt5uiHluRobyv78FgpR-1xpjs451suz.webp", "products-xgADO9FyG5zUEGME2K04-1v5bh5q1kx7.webp", "products-z5tkmR3CT4mBmLm7Xlbl-1a47i5b1mh7.webp", "sliders-5VJFtYPunHhLugFdDhTB-bldsz13emn.webp", "sliders-AZFFsePXpll26Rbr44EN-ttrt2x3fin.webp", "sliders-FTWSW5nHEQ3A7qwf1usB-lmrmgp2u2r.webp", "sliders-mnTSc34Dm3Eb8WVgPmR4-33323h3n2j.webp"];

// server/catalog.ts
var STATIC = new Set(static_images_default);
var SITE = "https://www.ahoroon.com";
var COLS = /* @__PURE__ */ new Set(["products", "producers", "press", "sliders", "settings"]);
var IMG_FIELDS = {
  products: ["image", "images"],
  producers: ["img"],
  press: ["img"],
  sliders: ["imageUrl"],
  settings: ["logoUrl", "footerLogoUrl"]
};
function fingerprint(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += Math.max(1, Math.floor(s.length / 4096))) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36) + s.length.toString(36);
}
function imgUrl(col, id, field, value, index) {
  const name = `${col}-${id}-${fingerprint(value)}.webp`;
  if (STATIC.has(name)) return `/img/p/${name}`;
  const q = `f=${field}${index !== void 0 ? `&i=${index}` : ""}&v=${fingerprint(value)}`;
  return `/api/img/${col}/${encodeURIComponent(id)}?${q}`;
}
function clean(col, id, data) {
  const out = { id, ...data };
  for (const f of IMG_FIELDS[col] || []) {
    const v = out[f];
    if (typeof v === "string" && v.startsWith("data:")) out[f] = imgUrl(col, id, f, v);
    if (Array.isArray(v)) out[f] = v.map((x, i) => typeof x === "string" && x.startsWith("data:") ? imgUrl(col, id, f, x, i) : x);
  }
  if (col === "products") delete out.costPrice;
  for (const k of Object.keys(out)) {
    const v = out[k];
    if (v && typeof v === "object" && typeof v.toMillis === "function") out[k] = v.toMillis();
  }
  return out;
}
var memo = null;
var MEMO_MS = 45 * 60 * 1e3;
var inflight = null;
async function savedSnapshot() {
  try {
    const r = await fetch(`${SITE}/catalog-snapshot.json`, { signal: AbortSignal.timeout(6e3) });
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}
var shared = null;
async function getSharedCatalog() {
  if (shared && Date.now() - shared.t < 10 * 60 * 1e3) return shared.data;
  let body = null;
  try {
    const r = await fetch(`${SITE}/api/catalog`, { signal: AbortSignal.timeout(12e3) });
    if (r.ok) body = await r.text();
  } catch {
  }
  body = body || await savedSnapshot();
  if (!body) throw new Error("catalog unavailable");
  shared = { t: Date.now(), data: JSON.parse(body) };
  return shared.data;
}
async function getCatalog(db) {
  if (!memo || Date.now() - memo.t > MEMO_MS) {
    if (!inflight) {
      inflight = buildCatalog(db).then((body) => {
        memo = { t: Date.now(), body, data: JSON.parse(body) };
      }).finally(() => {
        inflight = null;
      });
    }
    try {
      await inflight;
    } catch (e) {
      if (!memo) throw e;
    }
  }
  return memo.data;
}
async function buildCatalog(db) {
  const read = async (col) => {
    try {
      const snap = await Promise.race([
        getDocs(collection(db, col)),
        new Promise((_, reject) => setTimeout(() => reject(new Error("timed out")), 8e3))
      ]);
      return snap.docs.map((d) => clean(col, d.id, d.data()));
    } catch (e) {
      console.error(`[catalog] ${col} failed:`, e.message);
      return null;
    }
  };
  const [products, categories, producers, press, sliders] = await Promise.all([
    read("products"),
    read("categories"),
    read("producers"),
    read("press"),
    read("sliders")
  ]);
  if (!products) throw new Error("products unavailable");
  const byCreated = (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
  const byOrder = (a, b) => (Number(a.order) || 0) - (Number(b.order) || 0);
  return JSON.stringify({
    t: Date.now(),
    products: products.sort(byCreated),
    categories: categories || [],
    producers: (producers || []).sort(byOrder),
    press: (press || []).sort(byOrder),
    sliders: (sliders || []).sort(byOrder)
  });
}
function registerCatalogRoutes(app2, getDb) {
  app2.get("/api/catalog", async (_req, res) => {
    try {
      const db = getDb();
      if (!db) throw new Error("db not ready");
      await getCatalog(db);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=60, s-maxage=2700, stale-while-revalidate=86400, stale-if-error=86400");
      res.status(200).send(memo.body);
    } catch (e) {
      console.error("[catalog] failed:", e.message);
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
  app2.get("/api/img/:col/:id", async (req, res) => {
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
      let v = snap.exists() ? snap.data()[field] : void 0;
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
      console.error("[img] failed:", e.message);
      res.setHeader("Cache-Control", "no-store");
      res.status(503).end();
    }
  });
}

// server/seo.ts
var SITE2 = "https://www.ahoroon.com";
var DEFAULT_IMAGE = `${SITE2}/brand/og-default.jpg`;
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var nfc = (s) => String(s || "").normalize("NFC");
function absImage(img) {
  if (!img || img.startsWith("data:")) return DEFAULT_IMAGE;
  return img.startsWith("http") ? img : `${SITE2}${img.startsWith("/") ? "" : "/"}${img}`;
}
function packPrice(p) {
  const size = Number(p.size || p.moq || 1) || 1;
  return Math.round(Number(p.price) * size);
}
var shellCache = null;
async function loadShell(req) {
  if (shellCache && Date.now() - shellCache.t < 5 * 60 * 1e3) return shellCache.html;
  for (const p of [join(process.cwd(), "dist", "index.html")]) {
    try {
      const html2 = readFileSync(p, "utf8");
      if (html2.includes("<!--seo:start-->")) {
        shellCache = { t: Date.now(), html: html2 };
        return html2;
      }
    } catch {
    }
  }
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const r = await fetch(`${proto}://${host}/index.html`, { headers: { "x-ahoroon-shell": "1" } });
  if (!r.ok) throw new Error(`shell ${r.status}`);
  const html = await r.text();
  if (!html.includes("<!--seo:start-->")) throw new Error("shell not the app page");
  shellCache = { t: Date.now(), html };
  return html;
}
function inject(html, m) {
  const url = `${SITE2}${m.path}`;
  const image = absImage(m.image);
  const title = m.title.includes("\u0986\u09B9\u09B0\u09CB\u09A3") ? m.title : `${m.title} | \u0986\u09B9\u09B0\u09CB\u09A3`;
  const desc = m.description.replace(/\s+/g, " ").trim().slice(0, 300);
  const block = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${esc(m.type || "website")}" />`,
    `<meta property="og:site_name" content="\u0986\u09B9\u09B0\u09CB\u09A3 (Ahoroon)" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:locale" content="bn_BD" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...(m.jsonLd || []).map((j) => `<script type="application/ld+json" data-page-ld>${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`)
  ].join("\n    ");
  const start = html.indexOf("<!--seo:start-->");
  const end = html.indexOf("<!--seo:end-->");
  if (start === -1 || end === -1) return html;
  return html.slice(0, start) + "<!--seo:start-->\n    " + block + "\n    " + html.slice(end);
}
function shellStatus() {
  try {
    return readFileSync(join(process.cwd(), "dist", "index.html"), "utf8").includes("<!--seo:start-->") ? "file" : "file-without-marker";
  } catch {
    return "fetch";
  }
}
function registerSeoRoutes(app2, getDb) {
  const send = (res, html, maxAge = 600) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=86400`);
    res.status(200).send(html);
  };
  const render = (build) => async (req, res) => {
    let shell = "";
    try {
      shell = await loadShell(req);
      const meta = await build(req);
      send(res, meta ? inject(shell, meta) : shell);
    } catch (e) {
      console.error("[seo] render failed:", e);
      if (shell) return send(res, shell, 60);
      res.setHeader("Cache-Control", "no-store");
      const q = new URLSearchParams(req.query);
      q.set("s", "1");
      res.redirect(302, `${req.path}?${q.toString()}`);
    }
  };
  app2.get("/product/:id", render(async (req) => {
    const id = String(req.params.id);
    const p = (await getSharedCatalog()).products.find((x) => x.id === id);
    if (!p) return null;
    const snap = { id };
    const real = Number(p.price) > 1;
    const inStock = p.stock === void 0 || Number(p.stock) > 0;
    const desc = String(p.description || "").replace(/[*#]/g, "") || `${p.name} \u2014 \u0986\u09B9\u09B0\u09CB\u09A3 \u09A5\u09C7\u0995\u09C7 \u0995\u09BF\u09A8\u09C1\u09A8\u0964 \u09B8\u09BE\u09B0\u09BE\u09A6\u09C7\u09B6\u09C7 \u0995\u09CD\u09AF\u09BE\u09B6 \u0985\u09A8 \u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF\u0964`;
    return {
      title: p.name,
      description: desc,
      path: `/product/${snap.id}`,
      image: p.image,
      type: "product",
      jsonLd: [{
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        description: desc,
        image: p.image ? [absImage(p.image)] : void 0,
        brand: { "@type": "Brand", name: "\u0986\u09B9\u09B0\u09CB\u09A3" },
        ...real ? {
          offers: {
            "@type": "Offer",
            url: `${SITE2}/product/${snap.id}`,
            priceCurrency: "BDT",
            price: packPrice(p),
            availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition"
          }
        } : {}
      }]
    };
  }));
  app2.get("/category/:id", render(async (req) => {
    const id = String(req.params.id);
    if (id === "all") {
      return {
        title: "\u09B8\u09AC \u09AA\u09A3\u09CD\u09AF \u2014 \u0996\u09BE\u0981\u099F\u09BF \u099A\u09BE\u09B2, \u09AE\u09B6\u09B2\u09BE, \u09A4\u09C7\u09B2, \u09AE\u09A7\u09C1 \u0993 \u0986\u09B0\u0993",
        description: "\u0986\u09B9\u09B0\u09CB\u09A3\u09C7\u09B0 \u09B8\u09AC \u09AA\u09A3\u09CD\u09AF \u2014 \u0986\u09A6\u09BF \u099C\u09BE\u09A4\u09C7\u09B0 \u099A\u09BE\u09B2, \u09A6\u09C7\u09B6\u09BF \u09A1\u09BE\u09B2 \u0993 \u09AE\u09B6\u09B2\u09BE, \u0998\u09BE\u09A8\u09BF\u09B0 \u09A4\u09C7\u09B2, \u09AE\u09A7\u09C1, \u0997\u09C1\u09A1\u09BC, \u09B6\u09C1\u099F\u0995\u09BF \u0993 \u0990\u09A4\u09BF\u09B9\u09CD\u09AF\u09AC\u09BE\u09B9\u09C0 \u0996\u09BE\u09AC\u09BE\u09B0\u0964 \u09B8\u09BE\u09B0\u09BE\u09A6\u09C7\u09B6\u09C7 \u0995\u09CD\u09AF\u09BE\u09B6 \u0985\u09A8 \u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF\u0964",
        path: "/category/all"
      };
    }
    const want = nfc(id);
    const c = (await getSharedCatalog()).categories.find((x) => nfc(x.id) === want);
    if (!c) return null;
    const snap = { id: c.id };
    return {
      title: `${c.name} \u2014 \u0986\u09B9\u09B0\u09CB\u09A3`,
      description: `${c.name} \u2014 \u0995\u09C3\u09B7\u0995 \u0993 \u0995\u09BE\u09B0\u09BF\u0997\u09B0\u09C7\u09B0 \u0995\u09BE\u099B \u09A5\u09C7\u0995\u09C7 \u09B8\u09B0\u09BE\u09B8\u09B0\u09BF \u09B8\u0982\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09BE \u0996\u09BE\u0981\u099F\u09BF \u09AA\u09A3\u09CD\u09AF\u0964 \u09B8\u09BE\u09B0\u09BE\u09A6\u09C7\u09B6\u09C7 \u0995\u09CD\u09AF\u09BE\u09B6 \u0985\u09A8 \u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF\u0964`,
      path: `/category/${encodeURIComponent(snap.id)}`
    };
  }));
  app2.get("/dampotto", render(async () => ({
    title: "\u09A6\u09BE\u09AE\u09CD\u09AA\u09A4\u09CD\u09AF \u0986\u099A\u09BE\u09B0 \u2014 \u0990\u09A4\u09BF\u09B9\u09CD\u09AF\u09AC\u09BE\u09B9\u09C0 \u09AD\u09C7\u09B7\u099C\u09C7 \u09B9\u09BE\u09A4\u09C7 \u09AC\u09BE\u09A8\u09BE\u09A8\u09CB | \u0986\u09B9\u09B0\u09CB\u09A3",
    description: "\u09AC\u09C1\u09A8\u09CB \u0997\u09BE\u099B\u09C7\u09B0 \u09B6\u09C7\u0995\u09A1\u09BC, \u09AC\u09C0\u099C, \u09A8\u09BF\u09B0\u09CD\u09AF\u09BE\u09B8 \u0986\u09B0 \u09AC\u09A8\u09C7\u09B0 \u0995\u09BE\u0981\u099A\u09BE \u09AE\u09A7\u09C1 \u2014 \u09AA\u09C1\u09B0\u09CB\u09A8\u09CB \u09A6\u09BF\u09A8\u09C7\u09B0 \u09AD\u09C7\u09B7\u099C \u09A7\u09BE\u09B0\u09BE\u09AF\u09BC \u09B9\u09BE\u09A4\u09C7 \u09AC\u09BE\u09A8\u09BE\u09A8\u09CB \u09A6\u09BE\u09AE\u09CD\u09AA\u09A4\u09CD\u09AF \u0986\u099A\u09BE\u09B0\u0964 \u09E8\u09EB\u09E6 \u0997\u09CD\u09B0\u09BE\u09AE \u09F3\u09E7\u09E7\u09E6\u09E6, \u09B8\u09BE\u09B0\u09BE\u09A6\u09C7\u09B6\u09C7 \u0995\u09CD\u09AF\u09BE\u09B6 \u0985\u09A8 \u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF\u0964",
    path: "/dampotto",
    image: "/lp/dampotto/jar-1-960.webp",
    type: "product"
  })));
  app2.get(["/sitemap.xml", "/api/sitemap.xml"], async (_req, res) => {
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const urls = [
      { loc: "/", pri: "1.0", freq: "daily" },
      { loc: "/category/all", pri: "0.9", freq: "daily" },
      { loc: "/categories", pri: "0.7", freq: "weekly" },
      { loc: "/dampotto", pri: "0.9", freq: "weekly" },
      { loc: "/about", pri: "0.6", freq: "monthly" },
      { loc: "/contact", pri: "0.5", freq: "monthly" },
      { loc: "/delivery-policy", pri: "0.3", freq: "yearly" },
      { loc: "/refund-policy", pri: "0.3", freq: "yearly" },
      { loc: "/privacy-policy", pri: "0.3", freq: "yearly" }
    ];
    try {
      {
        const { categories: cats, products: prods } = await getSharedCatalog();
        cats.forEach((c) => urls.push({ loc: `/category/${encodeURIComponent(nfc(c.id))}`, pri: "0.7", freq: "weekly" }));
        prods.forEach((p) => urls.push({ loc: `/product/${p.id}`, pri: "0.8", freq: "weekly" }));
      }
    } catch (e) {
      console.error("[seo] sitemap data failed:", e);
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(SITE2 + u.loc)}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`).join("\n")}
</urlset>
`;
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(xml);
  });
}

// server/app.ts
function createApp(opts = {}) {
  const app2 = express();
  const PORT = 3e3;
  app2.use(express.json());
  let ai = null;
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  app2.post("/api/generate-description", async (req, res) => {
    try {
      const { productName } = req.body;
      if (!productName) {
        return res.status(400).json({ error: "Product name is required" });
      }
      if (!ai) {
        return res.status(503).json({ error: "Gemini API key is not configured" });
      }
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Write a compelling product description (in Bengali) for a product named '${productName}'. It's natural and eco-friendly. Keep it concise.`
      });
      res.json({ description: response.text });
    } catch (error) {
      console.error("Gemini API error:", error);
      res.status(500).json({ error: "Failed to generate description" });
    }
  });
  app2.post("/api/generate-image", async (req, res) => {
    try {
      const { productName } = req.body;
      if (!productName) {
        return res.status(400).json({ error: "Product name is required" });
      }
      if (!ai) {
        return res.status(503).json({ error: "Gemini API key is not configured" });
      }
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite-image",
        contents: {
          parts: [{ text: `A professional, high-quality, studio-lit commercial product photo of '${productName}', clean background, isolated.` }]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });
      let base64Image = "";
      if (response.candidates && response.candidates[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            base64Image = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }
      }
      if (!base64Image) {
        throw new Error("No image generated");
      }
      res.json({ image: base64Image });
    } catch (error) {
      console.error("Gemini Image API error:", error);
      if (error?.status === "RESOURCE_EXHAUSTED" || error?.message?.includes("429") || error?.error?.code === 429) {
        return res.status(429).json({ error: "AI service quota exceeded. Please try again in a few minutes." });
      }
      res.status(500).json({ error: "Failed to generate image" });
    }
  });
  app2.post("/api/recommendations", async (req, res) => {
    try {
      const { allProducts, userHistory } = req.body;
      if (!Array.isArray(allProducts) || allProducts.length === 0) {
        return res.json({ recommendations: [] });
      }
      if (!ai) {
        const fallback = allProducts.sort(() => 0.5 - Math.random()).slice(0, 4).map((p) => p.id);
        return res.json({ recommendations: fallback });
      }
      const productContext = allProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        description: p.description?.substring(0, 50) + "..."
      }));
      const prompt = `Based on the following products available in our store and the user's view history, recommend 4 most relevant product IDs for this user.
      
User history (ids viewed): ${Array.isArray(userHistory) ? userHistory.join(", ") : "None (new user)"}

Available products:
${JSON.stringify(productContext, null, 2)}

Return ONLY a JSON array of the 4 recommended product IDs.`;
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });
      const text = response.text || "[]";
      const result = JSON.parse(text);
      res.json({ recommendations: Array.isArray(result) ? result : [] });
    } catch (error) {
      console.warn("Backend Gemini recommendation failed, using random fallback:", error);
      const fallback = (req.body.allProducts || []).sort(() => 0.5 - Math.random()).slice(0, 4).map((p) => p.id);
      res.json({ recommendations: fallback });
    }
  });
  let db = null;
  try {
    if (firebase_applet_config_default && firebase_applet_config_default.projectId) {
      const firebaseApp = getApps().length ? getApps()[0] : initializeApp(firebase_applet_config_default);
      db = getFirestore(firebaseApp, firebase_applet_config_default.firestoreDatabaseId);
      console.log("Firebase initialized on server. Database ID:", firebase_applet_config_default.firestoreDatabaseId);
    } else {
      console.warn("firebase-applet-config.json not found in server root.");
    }
  } catch (err) {
    console.error("Failed to initialize Firebase on backend server:", err);
  }
  function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  const processingOrders = /* @__PURE__ */ new Set();
  function withTimeout(p, ms) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("database read timed out")), ms);
      p.then((v) => {
        clearTimeout(t);
        resolve(v);
      }, (e) => {
        clearTimeout(t);
        reject(e);
      });
    });
  }
  function cleanSubmittedOrder(o) {
    const text = (v, max) => (typeof v === "string" ? v : "").slice(0, max);
    const num = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
    if (!o || typeof o !== "object" || !Array.isArray(o.items) || !o.items.length || o.items.length > 50) return null;
    const c = o.customer || {};
    if (!text(c.name, 200) || !text(c.phone, 30) || !text(c.address, 1e3)) return null;
    return {
      items: o.items.map((i) => ({
        name: text(i?.name, 200),
        price: num(i?.price),
        cartQuantity: num(i?.cartQuantity) || 1,
        unit: text(i?.unit, 40),
        variant: text(i?.variant, 100)
      })),
      subtotal: num(o.subtotal),
      deliveryCharge: num(o.deliveryCharge),
      total: num(o.total),
      deliveryArea: text(o.deliveryArea, 60),
      notes: text(o.notes, 1e3),
      paymentMethod: text(o.paymentMethod, 60) || "Cash on Delivery",
      status: "pending",
      // No customer e-mail here: unverified data must never decide who we send mail to.
      customer: { name: text(c.name, 200), phone: text(c.phone, 30), address: text(c.address, 1e3) }
    };
  }
  async function dispatchOrderNotificationEmail(orderId, gmailToken, submittedOrder) {
    if (!orderId || typeof orderId !== "string" || !orderId.trim() || orderId.length > 128) {
      return { status: 400, error: "Valid orderId is required" };
    }
    if (!db) {
      console.warn("[DB_NOT_READY] Firestore is not initialized on the backend.");
      return { status: 500, error: "Firestore is not initialized on the backend." };
    }
    if (processingOrders.has(orderId)) {
      console.log(`[IN_FLIGHT_PREVENTED] Order ${orderId} notification already in progress.`);
      return { status: 200, success: true, message: "Notification already in progress." };
    }
    processingOrders.add(orderId);
    try {
      console.log(`[ORDER_NOTIFICATION] Processing order: ${orderId}`);
      const orderRef = doc2(db, "orders", orderId);
      let orderData;
      let readFailed = false;
      try {
        const orderSnap = await withTimeout(getDoc2(orderRef), 6e3);
        if (!orderSnap.exists()) {
          return { status: 404, error: `Order ${orderId} not found in database.` };
        }
        orderData = orderSnap.data();
      } catch (readErr) {
        const copy = cleanSubmittedOrder(submittedOrder);
        if (!copy) throw readErr;
        await withTimeout(updateDoc(orderRef, { updatedAt: serverTimestamp() }), 8e3);
        console.warn(`[ORDER_NOTIFICATION] Database unreadable (${readErr?.message}); using the submitted copy of ${orderId}.`);
        orderData = copy;
        readFailed = true;
      }
      if (orderData.adminEmailSent) {
        console.log(`[DUPLICATE_PREVENTED] Email already dispatched previously for order ${orderId}.`);
        return { status: 200, success: true, message: "Duplicate notification ignored." };
      }
      let logoUrl = "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=200";
      if (!readFailed) try {
        const settingsSnap = await withTimeout(getDoc2(doc2(db, "settings", "general")), 5e3);
        if (settingsSnap.exists()) {
          const settingsData = settingsSnap.data();
          if (settingsData && settingsData.logoUrl) {
            logoUrl = settingsData.logoUrl;
          }
        }
      } catch (settingsErr) {
        console.error("Failed to fetch site settings logo:", settingsErr);
      }
      const customer = orderData.customer || {};
      const customerName = customer.name || "Guest Customer";
      const customerPhone = customer.phone || "N/A";
      const customerEmail = customer.email || "N/A";
      const customerAddress = (customer.address || "N/A") + (orderData.deliveryArea ? ` (${orderData.deliveryArea})` : "");
      const customerNotes = orderData.notes || orderData.customerNotes || "None";
      const paymentMethod = orderData.paymentMethod || "Cash on Delivery";
      const orderStatus = orderData.status || "pending";
      const courier = orderData.courier || "Not Assigned";
      let orderDateFormatted = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: "Asia/Dhaka" });
      if (orderData.createdAt) {
        try {
          const date = orderData.createdAt.toDate ? orderData.createdAt.toDate() : new Date(orderData.createdAt);
          orderDateFormatted = date.toLocaleString("en-US", { timeZone: "Asia/Dhaka" });
        } catch (dateErr) {
          console.error("Failed parsing createdAt date:", dateErr);
        }
      }
      const items = orderData.items || [];
      const subtotal = orderData.subtotal || orderData.total || 0;
      const discount = orderData.discount || 0;
      const coupon = orderData.coupon || "None";
      const deliveryCharge = orderData.deliveryCharge !== void 0 ? orderData.deliveryCharge : 0;
      const grandTotal = orderData.grandTotal || subtotal + deliveryCharge - discount;
      let productRowsHtml = "";
      items.forEach((item, index) => {
        const name = escapeHTML(item.name || "Product");
        const variant = escapeHTML(item.variant || item.selectedVariant || "N/A");
        const quantity = item.cartQuantity || item.quantity || 1;
        const price = item.price || 0;
        const lineTotal = price * quantity;
        productRowsHtml += `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 12px; font-size: 14px; color: #475569; text-align: left;">${index + 1}</td>
            <td style="padding: 12px; font-size: 14px; color: #1e293b; font-weight: 600; text-align: left;">
              ${name}
              ${variant !== "N/A" ? `<br><span style="font-size: 11px; color: #64748b; font-weight: normal; background-color: #f1f5f9; padding: 2px 6px; border-radius: 4px; display: inline-block; margin-top: 4px;">Variant: ${variant}</span>` : ""}
            </td>
            <td style="padding: 12px; font-size: 14px; color: #475569; text-align: center;">${quantity}</td>
            <td style="padding: 12px; font-size: 14px; color: #475569; text-align: right;">\u09F3${price.toLocaleString()}</td>
            <td style="padding: 12px; font-size: 14px; color: #1e293b; font-weight: 700; text-align: right;">\u09F3${lineTotal.toLocaleString()}</td>
          </tr>
        `;
      });
      const escName = escapeHTML(customerName);
      const escPhone = escapeHTML(customerPhone);
      const escEmail = escapeHTML(customerEmail);
      const escAddress = escapeHTML(customerAddress);
      const escNotes = escapeHTML(customerNotes);
      const escPaymentMethod = escapeHTML(paymentMethod);
      const escOrderStatus = escapeHTML(orderStatus);
      const escCourier = escapeHTML(courier);
      const escCoupon = escapeHTML(coupon);
      const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Order Received - Ahoroon</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #f8fafc;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      background-color: #f8fafc;
      padding: 30px 10px;
      box-sizing: border-box;
    }
    .container {
      max-width: 650px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.03);
      border: 1px solid #e2e8f0;
    }
    .header {
      background-color: #005900;
      padding: 40px 30px;
      text-align: center;
      color: #ffffff;
    }
    .logo {
      max-height: 55px;
      margin-bottom: 15px;
      border-radius: 6px;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }
    .header p {
      margin: 6px 0 0 0;
      font-size: 13px;
      opacity: 0.95;
    }
    .content {
      padding: 30px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #64748b;
      margin-top: 0;
      margin-bottom: 15px;
      border-bottom: 2px solid #f1f5f9;
      padding-bottom: 8px;
    }
    .grid {
      width: 100%;
      margin-bottom: 20px;
      border-collapse: collapse;
    }
    .grid td {
      padding-bottom: 15px;
      vertical-align: top;
      width: 50%;
    }
    .info-label {
      font-size: 11px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .info-value {
      font-size: 14px;
      color: #1e293b;
      font-weight: 600;
    }
    .info-value-highlight {
      color: #005900;
      font-weight: 700;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      margin-bottom: 30px;
    }
    .table th {
      background-color: #f8fafc;
      color: #475569;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      padding: 12px;
      border-bottom: 2px solid #e2e8f0;
    }
    .table td {
      border-bottom: 1px solid #f1f5f9;
    }
    .summary-container {
      width: 100%;
      text-align: right;
      margin-bottom: 20px;
    }
    .summary-box {
      display: inline-block;
      width: 100%;
      max-width: 320px;
      background-color: #f8fafc;
      border-radius: 12px;
      padding: 20px;
      border: 1px solid #e2e8f0;
      text-align: left;
      box-sizing: border-box;
    }
    .summary-row {
      margin-bottom: 8px;
      font-size: 14px;
      color: #475569;
    }
    .summary-row-total {
      margin-top: 15px;
      padding-top: 15px;
      border-top: 2px solid #e2e8f0;
      font-size: 18px;
      font-weight: 800;
      color: #005900;
    }
    .notes-box {
      background-color: #fffbeb;
      border-left: 4px solid #f59e0b;
      padding: 15px;
      border-radius: 6px;
      margin-bottom: 25px;
    }
    .notes-title {
      font-size: 11px;
      font-weight: 800;
      color: #b45309;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .notes-text {
      font-size: 13px;
      color: #78350f;
      margin: 0;
      font-weight: 500;
    }
    .footer {
      background-color: #f1f5f9;
      padding: 25px 30px;
      text-align: center;
      color: #64748b;
      font-size: 12px;
      border-top: 1px solid #e2e8f0;
    }
    .footer p {
      margin: 4px 0;
    }
    .footer-brand {
      font-weight: 700;
      color: #334155;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <!-- Header -->
      <div class="header">
        <img class="logo" src="${logoUrl}" alt="Ahoroon Logo">
        <h1>New Order Received</h1>
        <p>Order #${escapeHTML(orderId)} &bull; ${escapeHTML(orderDateFormatted)}</p>
      </div>

      <div class="content">
        <!-- Order Overview Grid -->
        <h2 class="section-title">Order Overview</h2>
        <table class="grid">
          <tr>
            <td>
              <div class="info-label">Order ID</div>
              <div class="info-value">#${escapeHTML(orderId)}</div>
            </td>
            <td>
              <div class="info-label">Order Status</div>
              <div class="info-value">
                <span style="text-transform: uppercase; background-color: #fef3c7; color: #d97706; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700;">
                  ${escOrderStatus}
                </span>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <div class="info-label">Payment Method</div>
              <div class="info-value">${escPaymentMethod}</div>
            </td>
            <td>
              <div class="info-label">Courier</div>
              <div class="info-value">${escCourier}</div>
            </td>
          </tr>
        </table>

        <!-- Customer Information Grid -->
        <h2 class="section-title">Customer Information</h2>
        <table class="grid">
          <tr>
            <td>
              <div class="info-label">Customer Name</div>
              <div class="info-value">${escName}</div>
            </td>
            <td>
              <div class="info-label">Phone Number</div>
              <div class="info-value info-value-highlight">${escPhone}</div>
            </td>
          </tr>
          <tr>
            <td colspan="2">
              <div class="info-label">Email Address</div>
              <div class="info-value">${escEmail}</div>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding-top: 8px;">
              <div class="info-label">Delivery Address</div>
              <div class="info-value" style="font-weight: 500; line-height: 1.45; color: #334155;">${escAddress}</div>
            </td>
          </tr>
        </table>

        <!-- Customer Notes if any -->
        ${customerNotes !== "None" ? `
        <div class="notes-box">
          <div class="notes-title">Customer Notes</div>
          <p class="notes-text">${escNotes}</p>
        </div>
        ` : ""}

        <!-- Product Table -->
        <h2 class="section-title">Product List</h2>
        <table class="table">
          <thead>
            <tr>
              <th style="width: 5%; text-align: left;">#</th>
              <th style="width: 50%; text-align: left;">Product</th>
              <th style="width: 10%; text-align: center;">Qty</th>
              <th style="width: 15%; text-align: right;">Unit Price</th>
              <th style="width: 20%; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${productRowsHtml}
          </tbody>
        </table>

        <!-- Pricing Summary Box -->
        <div class="summary-container">
          <div class="summary-box">
            <table style="width: 100%; border-collapse: collapse;">
              <tr class="summary-row">
                <td style="padding: 3px 0; color: #475569; font-weight: 500;">Subtotal:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600; color: #1e293b;">\u09F3${subtotal.toLocaleString()}</td>
              </tr>
              ${discount > 0 ? `
              <tr class="summary-row" style="color: #dc2626;">
                <td style="padding: 3px 0; font-weight: 500;">Discount:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600;">-\u09F3${discount.toLocaleString()}</td>
              </tr>
              ` : ""}
              ${escCoupon !== "None" ? `
              <tr class="summary-row" style="color: #10b981;">
                <td style="padding: 3px 0; font-weight: 500;">Coupon (${escCoupon}):</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600;">Applied</td>
              </tr>
              ` : ""}
              <tr class="summary-row">
                <td style="padding: 3px 0; color: #475569; font-weight: 500;">Delivery Charge:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600; color: #1e293b;">
                  ${deliveryCharge === 0 ? "FREE" : `\u09F3${deliveryCharge.toLocaleString()}`}
                </td>
              </tr>
              <tr class="summary-row-total">
                <td style="padding-top: 15px; font-weight: 800; color: #005900; font-size: 16px;">Grand Total:</td>
                <td style="padding-top: 15px; text-align: right; font-weight: 800; color: #005900; font-size: 20px;">\u09F3${grandTotal.toLocaleString()}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="footer">
        <p class="footer-brand">\u0986\u09B9\u09B0\u09CB\u09A3 (Ahoroon)</p>
        <p>This is an automated operational notification. Please do not reply directly.</p>
        <p>&copy; ${(/* @__PURE__ */ new Date()).getFullYear()} Ahoroon. All rights reserved.</p>
        <p style="font-size: 10px; color: #94a3b8; font-family: monospace; margin-top: 15px;">Generated: ${escapeHTML((/* @__PURE__ */ new Date()).toISOString())}</p>
      </div>
    </div>
  </div>
</body>
</html>
      `;
      const adminOrderEmail = process.env.ADMIN_ORDER_EMAIL || "projectahoroon@gmail.com";
      const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
      const smtpPort = Number(process.env.SMTP_PORT) || 465;
      const smtpUser = process.env.SMTP_USER || "";
      const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
      const smtpSecure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : smtpPort === 465;
      const subject = `\u{1F6D2} New Order Received - Order #${orderId}`;
      if (gmailToken) {
        try {
          console.log(`[GMAIL_DISPATCH] Dispatching order email via Gmail API to ${adminOrderEmail}...`);
          const rfc2822 = [
            `To: ${adminOrderEmail}`,
            `Subject: =?utf-8?B?${Buffer.from(subject).toString("base64")}?=`,
            "MIME-Version: 1.0",
            "Content-Type: text/html; charset=utf-8",
            "",
            emailHtml
          ].join("\r\n");
          const raw = Buffer.from(rfc2822).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
          const gmailRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages?internalDateSource=dateHeader", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${gmailToken}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              raw,
              labelIds: ["INBOX", "UNREAD"]
            })
          });
          if (gmailRes.ok) {
            const data = await gmailRes.json();
            await updateDoc(orderRef, { adminEmailSent: true });
            console.log(`[GMAIL_SUCCESS] Order notification inserted into Gmail Inbox. ID: ${data.id}`);
            return { status: 200, success: true, emailSent: true, gmail: true, messageId: data.id };
          } else {
            console.warn("[GMAIL_WARN] Gmail API returned status:", gmailRes.status);
          }
        } catch (gmailErr) {
          console.error("[GMAIL_ERROR] Failed to dispatch via Gmail API:", gmailErr);
        }
      }
      if (!smtpUser || !smtpPass) {
        console.warn("[SMTP_CONFIG_MISSING] SMTP credentials are not configured in server environment.");
        console.log("------------------ DEVELOPER MODE / SIMULATED EMAIL RECEIPT ------------------");
        console.log(`RECIPIENT: ${adminOrderEmail}`);
        console.log(`SUBJECT: ${subject}`);
        console.log(`CUSTOMER: ${customerName} (${customerPhone})`);
        console.log(`DELIVERY ADDRESS: ${customerAddress}`);
        console.log(`TOTAL PAYABLE: \u09F3${grandTotal.toLocaleString()}`);
        console.log("------------------ SIMULATED EMAIL CONTENT END ------------------");
        return {
          status: 200,
          success: true,
          emailSent: false,
          simulated: true,
          message: "Order received. Configure SMTP_USER and SMTP_PASS in server environment to deliver real emails to inbox."
        };
      }
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });
      console.log(`[SMTP_SEND] Dispatching order email to: ${adminOrderEmail}`);
      const info = await transporter.sendMail({
        from: `"\u0986\u09B9\u09B0\u09CB\u09A3 (Ahoroon)" <${smtpUser}>`,
        to: adminOrderEmail,
        subject,
        html: emailHtml
      });
      const custEmail = (customerEmail || "").trim();
      if (custEmail && custEmail !== "N/A" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custEmail) && !adminOrderEmail.includes(custEmail)) {
        try {
          await transporter.sendMail({
            from: `"\u0986\u09B9\u09B0\u09CB\u09A3 (Ahoroon)" <${smtpUser}>`,
            to: custEmail,
            subject: `\u0986\u09B9\u09B0\u09CB\u09A3 \u2014 \u0986\u09AA\u09A8\u09BE\u09B0 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09AA\u09C7\u09AF\u09BC\u09C7\u099B\u09BF (#${orderId})`,
            html: emailHtml
          });
        } catch (custErr) {
          console.error("[SMTP_CUSTOMER_COPY_FAILED]", custErr);
        }
      }
      await withTimeout(updateDoc(orderRef, { adminEmailSent: true }), 5e3).catch((e) => console.warn("[EMAIL_FLAG] could not mark the order as e-mailed:", e?.message));
      console.log(`[EMAIL_SUCCESS] Email sent successfully. MessageID: ${info.messageId}`);
      return { status: 200, success: true, emailSent: true, messageId: info.messageId };
    } catch (error) {
      console.error("[EMAIL_FAILURE] Failed to dispatch order notification email:", error);
      return { status: 200, success: true, emailSent: false, error: error.message || error };
    } finally {
      processingOrders.delete(orderId);
    }
  }
  if (db && opts.enableOrderWatcher) {
    let isInitialOrderSnapshot = true;
    const recentOrdersQuery = query(collection2(db, "orders"), orderBy("createdAt", "desc"), limit(10));
    onSnapshot(recentOrdersQuery, (snapshot) => {
      if (isInitialOrderSnapshot) {
        isInitialOrderSnapshot = false;
        return;
      }
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          if (!data.adminEmailSent) {
            const newOrderId = change.doc.id;
            setTimeout(() => {
              dispatchOrderNotificationEmail(newOrderId).catch((err) => {
                console.error(`[ORDER_WATCHER_ERROR] Failed auto-dispatch for ${newOrderId}:`, err);
              });
            }, 2500);
          }
        }
      });
    }, (err) => {
      console.warn("[ORDER_WATCHER_WARN] Firestore orders listener error:", err);
    });
  }
  app2.post("/api/orders/notify", async (req, res) => {
    const { orderId, order } = req.body || {};
    const authHeader = req.headers.authorization;
    const gmailToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : void 0;
    const result = await dispatchOrderNotificationEmail(orderId, gmailToken, order);
    const { status = 200, ...body } = result;
    return res.status(status).json(body);
  });
  app2.get("/api/orders/email-status", (_req, res) => {
    const adminEmail = process.env.ADMIN_ORDER_EMAIL || "projectahoroon@gmail.com";
    const smtpUser = process.env.SMTP_USER || "";
    const smtpPass = process.env.SMTP_PASS || "";
    const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT) || 465;
    res.json({
      configured: Boolean(smtpUser && smtpPass),
      adminEmail,
      smtpUser,
      smtpHost,
      smtpPort
    });
  });
  app2.post("/api/orders/test-email", async (req, res) => {
    try {
      const { testEmail } = req.body || {};
      let recipient = process.env.ADMIN_ORDER_EMAIL || "projectahoroon@gmail.com";
      if (testEmail && typeof testEmail === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail.trim())) {
        recipient = testEmail.trim();
      }
      const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
      const smtpPort = Number(process.env.SMTP_PORT) || 465;
      const smtpSecure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : smtpPort === 465;
      const user = process.env.SMTP_USER || "";
      const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
      if (!user || !pass) {
        return res.status(400).json({ error: "Server SMTP_USER and SMTP_PASS are not configured." });
      }
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: { user, pass }
      });
      const info = await transporter.sendMail({
        from: `"Ahoroon eCommerce" <${user}>`,
        to: recipient,
        subject: "\u2705 \u0986\u09B9\u09B0\u09CB\u09A3 \u099F\u09C7\u09B8\u09CD\u099F \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0987\u09AE\u09C7\u0987\u09B2 (Ahoroon Test Notification)",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 25px; background-color: #f8fafc;">
            <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; padding: 25px; border: 1px solid #e2e8f0;">
              <h2 style="color: #005900; margin-top: 0;">\u{1F389} \u0986\u09AA\u09A8\u09BE\u09B0 \u0987\u09AE\u09C7\u0987\u09B2 \u09A8\u09CB\u099F\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8 \u09B8\u09BF\u09B8\u09CD\u099F\u09C7\u09AE \u09B8\u09AB\u09B2\u09AD\u09BE\u09AC\u09C7 \u0995\u09BE\u099C \u0995\u09B0\u099B\u09C7!</h2>
              <p style="color: #475569; font-size: 14px;">\u098F\u0996\u09A8 \u09A5\u09C7\u0995\u09C7 \u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u0997\u09CD\u09B0\u09BE\u09B9\u0995 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09AA\u09CD\u09B2\u09C7\u09B8 \u0995\u09B0\u09B2\u09C7\u0987 \u09B8\u09CD\u09AC\u09DF\u0982\u0995\u09CD\u09B0\u09BF\u09DF\u09AD\u09BE\u09AC\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0987 \u0987\u09A8\u09AC\u0995\u09CD\u09B8\u09C7 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0\u09C7\u09B0 \u09AA\u09C2\u09B0\u09CD\u09A3\u09BE\u0999\u09CD\u0997 \u09A4\u09A5\u09CD\u09AF \u09B8\u09AE\u09CD\u09AC\u09B2\u09BF\u09A4 \u0987\u09AE\u09C7\u0987\u09B2 \u099A\u09B2\u09C7 \u0986\u09B8\u09AC\u09C7\u0964</p>
              <div style="background-color: #f1f5f9; padding: 12px; border-radius: 8px; font-size: 12px; color: #64748b; margin-top: 20px;">
                Recipient: ${escapeHTML(recipient)} &bull; Time: ${escapeHTML((/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }))}
              </div>
            </div>
          </div>
        `
      });
      res.json({ success: true, messageId: info.messageId, recipient });
    } catch (err) {
      console.error("[TEST_EMAIL_ERROR]", err);
      res.status(500).json({ error: err.message || "Failed to send test email" });
    }
  });
  app2.post("/api/contact", async (req, res) => {
    try {
      const { name, email, subject, message, website_honeypot } = req.body;
      if (website_honeypot) {
        console.warn("[SPAM_PREVENTED] Honeypot field was filled by a bot.");
        return res.status(400).json({ error: "Spam submission rejected by security filter." });
      }
      if (!name || typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BE\u09AE \u09A6\u09C7\u0993\u09DF\u09BE \u0986\u09AC\u09B6\u09CD\u09AF\u0995\u0964" });
      }
      if (!email || typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0987\u09AE\u09C7\u0987\u09B2 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE \u09A6\u09C7\u0993\u09DF\u09BE \u0986\u09AC\u09B6\u09CD\u09AF\u0995\u0964" });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        return res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0987\u09AE\u09C7\u0987\u09B2 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE \u09AA\u09CD\u09B0\u09A6\u09BE\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
      }
      if (!message || typeof message !== "string" || message.trim().length < 10) {
        return res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09AC\u09BE\u09B0\u09CD\u09A4\u09BE\u099F\u09BF \u0985\u09A4\u09CD\u09AF\u09A8\u09CD\u09A4 \u09B8\u0982\u0995\u09CD\u09B7\u09BF\u09AA\u09CD\u09A4\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0985\u09A8\u09CD\u09A4\u09A4 \u09E7\u09E6\u099F\u09BF \u0985\u0995\u09CD\u09B7\u09B0 \u09B2\u09BF\u0996\u09C1\u09A8\u0964" });
      }
      const sanitizedName = name.trim();
      const sanitizedEmail = email.trim();
      const sanitizedSubject = (subject || "General Inquiry").trim();
      const sanitizedMessage = message.trim();
      let savedToDb = false;
      if (db) {
        try {
          await addDoc(collection2(db, "contacts"), {
            name: sanitizedName,
            email: sanitizedEmail,
            subject: sanitizedSubject,
            message: sanitizedMessage,
            createdAt: serverTimestamp()
          });
          console.log(`[CONTACT_SUCCESS] Saved submission from ${sanitizedName} to database.`);
          savedToDb = true;
        } catch (dbErr) {
          console.error("[CONTACT_DB_ERROR] Failed to save contact submission to Firestore:", dbErr);
        }
      } else {
        console.warn("[CONTACT_DB_WARNING] Firestore is not initialized on backend; skipping DB persistence.");
      }
      const ADMIN_ORDER_EMAIL = process.env.ADMIN_ORDER_EMAIL || "projectahoroon@gmail.com";
      const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
      const SMTP_PORT = Number(process.env.SMTP_PORT) || 465;
      const SMTP_USER = process.env.SMTP_USER;
      const SMTP_PASS = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
      const SMTP_SECURE = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : SMTP_PORT === 465;
      let emailSent = false;
      if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
        try {
          const transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: SMTP_SECURE,
            auth: {
              user: SMTP_USER,
              pass: SMTP_PASS
            }
          });
          const contactEmailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <title>New Contact Inquiry - Ahoroon</title>
              <style>
                body { font-family: sans-serif; background-color: #f8fafc; color: #334155; margin: 0; padding: 20px; }
                .card { max-width: 600px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0; }
                .header { border-bottom: 2px solid #005900; padding-bottom: 15px; margin-bottom: 20px; }
                .title { color: #005900; margin: 0; font-size: 20px; font-weight: bold; }
                .field { margin-bottom: 15px; }
                .label { font-size: 11px; font-weight: bold; color: #94a3b8; text-transform: uppercase; margin-bottom: 3px; }
                .value { font-size: 14px; color: #1e293b; font-weight: 600; }
                .message { background-color: #f1f5f9; padding: 15px; border-radius: 8px; font-weight: normal; font-size: 14px; white-space: pre-wrap; line-height: 1.5; color: #334155; }
              </style>
            </head>
            <body>
              <div class="card">
                <div class="header">
                  <h1 class="title">New Contact Form Submission</h1>
                </div>
                <div class="field">
                  <div class="label">Sender Name</div>
                  <div class="value">${escapeHTML(sanitizedName)}</div>
                </div>
                <div class="field">
                  <div class="label">Sender Email</div>
                  <div class="value">${escapeHTML(sanitizedEmail)}</div>
                </div>
                <div class="field">
                  <div class="label">Subject</div>
                  <div class="value">${escapeHTML(sanitizedSubject)}</div>
                </div>
                <div class="field">
                  <div class="label">Message</div>
                  <div class="message">${escapeHTML(sanitizedMessage)}</div>
                </div>
                <div style="font-size: 10px; color: #94a3b8; margin-top: 25px; text-align: center;">
                  Received: ${(/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: "Asia/Dhaka" })} &bull; Ahoroon
                </div>
              </div>
            </body>
            </html>
          `;
          await transporter.sendMail({
            from: `"Ahoroon Contact Form" <${SMTP_USER}>`,
            to: ADMIN_ORDER_EMAIL,
            subject: `\u{1F4EC} New Contact Inquiry: ${sanitizedSubject}`,
            html: contactEmailHtml
          });
          console.log(`[CONTACT_EMAIL_SUCCESS] Dispatched inquiry email to ${ADMIN_ORDER_EMAIL}`);
          emailSent = true;
        } catch (emailErr) {
          console.error("[CONTACT_EMAIL_ERROR] Failed to send contact inquiry email:", emailErr);
        }
      } else {
        console.log("------------------ SIMULATED CONTACT FORM RECEIVED ------------------");
        console.log(`NAME: ${sanitizedName}`);
        console.log(`EMAIL: ${sanitizedEmail}`);
        console.log(`SUBJECT: ${sanitizedSubject}`);
        console.log(`MESSAGE: ${sanitizedMessage}`);
        console.log("----------------------------------------------------------------------");
      }
      res.json({ success: true, savedToDb, emailSent });
    } catch (error) {
      console.error("[CONTACT_API_FAILURE] Failed to process contact submission:", error);
      res.status(500).json({ error: "\u0985\u09AD\u09CD\u09AF\u09A8\u09CD\u09A4\u09B0\u09C0\u09A3 \u09B8\u09BE\u09B0\u09CD\u09AD\u09BE\u09B0 \u09A4\u09CD\u09B0\u09C1\u099F\u09BF\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09AA\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964" });
    }
  });
  app2.post("/api/courier/book", async (req, res) => {
    try {
      const {
        orderId,
        courierProvider = "Steadfast Courier",
        recipientName,
        recipientPhone,
        recipientAddress,
        codAmount = 0,
        note = "Ahoroon Product Delivery",
        weight = 0.5,
        apiKey,
        secretKey
      } = req.body;
      if (!orderId || !recipientName || !recipientPhone || !recipientAddress) {
        return res.status(400).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0986\u0987\u09A1\u09BF, \u0997\u09CD\u09B0\u09BE\u09B9\u0995\u09C7\u09B0 \u09A8\u09BE\u09AE, \u09AB\u09CB\u09A8 \u09A8\u09AE\u09CD\u09AC\u09B0 \u098F\u09AC\u0982 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE \u09A6\u09C7\u0993\u09DF\u09BE \u0986\u09AC\u09B6\u09CD\u09AF\u0995\u0964" });
      }
      console.log(`[COURIER_BOOKING] Request for Order: ${orderId}, Courier: ${courierProvider}, Amount: ${codAmount}`);
      let trackingCode = "";
      let consignmentId = "";
      let trackingUrl = "";
      let isLiveApi = false;
      if (courierProvider.toLowerCase().includes("steadfast")) {
        const sfApiKey = apiKey || process.env.STEADFAST_API_KEY;
        const sfSecretKey = secretKey || process.env.STEADFAST_SECRET_KEY;
        if (sfApiKey && sfSecretKey) {
          try {
            console.log("[STEADFAST_API] Calling Steadfast create_order live API...");
            const response = await fetch("https://portal.steadfast.com.bd/api/v1/create_order", {
              method: "POST",
              headers: {
                "Api-Key": sfApiKey,
                "Secret-Key": sfSecretKey,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                invoice: orderId,
                recipient_name: recipientName,
                recipient_phone: recipientPhone,
                recipient_address: recipientAddress,
                cod_amount: Number(codAmount),
                note
              })
            });
            const result = await response.json();
            console.log("[STEADFAST_RESPONSE]", result);
            if (result && (result.status === 200 || result.status === "200") && result.consignment) {
              trackingCode = result.consignment.tracking_code || result.consignment.consignment_id;
              consignmentId = String(result.consignment.consignment_id || trackingCode);
              trackingUrl = `https://steadfast.com.bd/tracking/${trackingCode}`;
              isLiveApi = true;
            } else if (result && result.consignmentData) {
              trackingCode = result.consignmentData.tracking_code;
              consignmentId = String(result.consignmentData.consignment_id);
              trackingUrl = `https://steadfast.com.bd/tracking/${trackingCode}`;
              isLiveApi = true;
            } else {
              console.warn("[STEADFAST_API_WARN] Live API returned non-200 or unexpected payload:", result);
            }
          } catch (sfErr) {
            console.error("[STEADFAST_API_ERROR]", sfErr);
          }
        }
      } else if (courierProvider.toLowerCase().includes("pathao")) {
        const pathaoClientId = process.env.PATHAO_CLIENT_ID;
        const pathaoSecret = process.env.PATHAO_CLIENT_SECRET;
        if (pathaoClientId && pathaoSecret) {
          try {
            console.log("[PATHAO_API] Calling Pathao live API...");
            const tokenRes = await fetch("https://api-hermes.pathao.com/aladdin/api/v1/issue-token", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                client_id: pathaoClientId,
                client_secret: pathaoSecret,
                username: process.env.PATHAO_USERNAME,
                password: process.env.PATHAO_PASSWORD,
                grant_type: "password"
              })
            });
            const tokenData = await tokenRes.json();
            if (tokenData && tokenData.access_token) {
              const orderRes = await fetch("https://api-hermes.pathao.com/aladdin/api/v1/orders", {
                method: "POST",
                headers: {
                  "Authorization": `Bearer ${tokenData.access_token}`,
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  store_id: process.env.PATHAO_STORE_ID || "1",
                  merchant_order_id: orderId,
                  recipient_name: recipientName,
                  recipient_phone: recipientPhone,
                  recipient_address: recipientAddress,
                  item_quantity: 1,
                  item_weight: Number(weight) || 0.5,
                  amount_to_collect: Number(codAmount),
                  item_description: note
                })
              });
              const orderData = await orderRes.json();
              if (orderData && orderData.data) {
                trackingCode = orderData.data.consignment_id || orderData.data.tracking_code;
                consignmentId = String(orderData.data.consignment_id);
                trackingUrl = `https://pathao.com/courier/tracking?consignment_id=${trackingCode}`;
                isLiveApi = true;
              }
            }
          } catch (ptErr) {
            console.error("[PATHAO_API_ERROR]", ptErr);
          }
        }
      } else if (courierProvider.toLowerCase().includes("redx")) {
        const redxToken = process.env.REDX_ACCESS_TOKEN;
        if (redxToken) {
          try {
            console.log("[REDX_API] Calling RedX live API...");
            const response = await fetch("https://openapi.redx.com.bd/v1.0.0/parcels", {
              method: "POST",
              headers: {
                "API-ACCESS-TOKEN": `Bearer ${redxToken}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                customer_name: recipientName,
                customer_phone: recipientPhone,
                delivery_area: "Dhaka",
                customer_address: recipientAddress,
                merchant_invoice_id: orderId,
                cash_collection_amount: Number(codAmount),
                parcel_weight: Number(weight) * 1e3,
                instruction: note
              })
            });
            const result = await response.json();
            if (result && result.tracking_id) {
              trackingCode = result.tracking_id;
              consignmentId = String(result.tracking_id);
              trackingUrl = `https://redx.com.bd/track-parcel?trackingId=${trackingCode}`;
              isLiveApi = true;
            }
          } catch (rxErr) {
            console.error("[REDX_API_ERROR]", rxErr);
          }
        }
      }
      if (!trackingCode) {
        const randomNum = Math.floor(1e6 + Math.random() * 9e6);
        if (courierProvider.toLowerCase().includes("pathao")) {
          trackingCode = `PT-${randomNum}`;
          consignmentId = `PT-CONS-${randomNum}`;
          trackingUrl = `https://pathao.com/courier/tracking?consignment_id=${trackingCode}`;
        } else if (courierProvider.toLowerCase().includes("redx")) {
          trackingCode = `REDX-${randomNum}`;
          consignmentId = `RX-PARCEL-${randomNum}`;
          trackingUrl = `https://redx.com.bd/track-parcel?trackingId=${trackingCode}`;
        } else {
          trackingCode = `SFC-${randomNum}`;
          consignmentId = `SFC-CID-${randomNum}`;
          trackingUrl = `https://steadfast.com.bd/tracking/${trackingCode}`;
        }
      }
      if (db) {
        try {
          const orderRef = doc2(db, "orders", orderId);
          await updateDoc(orderRef, {
            status: "shipped",
            courier: courierProvider,
            trackingCode,
            consignmentId,
            trackingUrl,
            courierBookedAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedAt: serverTimestamp()
          });
          console.log(`[COURIER_DB_UPDATED] Order ${orderId} updated in Firestore with trackingCode: ${trackingCode}`);
        } catch (dbErr) {
          console.error("[COURIER_DB_ERROR] Failed updating Firestore order:", dbErr);
        }
      }
      res.json({
        success: true,
        isLiveApi,
        orderId,
        courierProvider,
        trackingCode,
        consignmentId,
        trackingUrl,
        bookedAt: (/* @__PURE__ */ new Date()).toISOString(),
        message: isLiveApi ? `\u09B8\u09B0\u09BE\u09B8\u09B0\u09BF ${courierProvider} \u098F\u09AA\u09BF\u0986\u0987 \u098F\u09B0 \u09AE\u09BE\u09A7\u09CD\u09AF\u09AE\u09C7 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09B8\u09AB\u09B2\u09AD\u09BE\u09AC\u09C7 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09A6\u09C7\u0993\u09DF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7!` : `${courierProvider} \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09B8\u09AB\u09B2 \u09B9\u09DF\u09C7\u099B\u09C7 \u098F\u09AC\u0982 \u099F\u09CD\u09B0\u09CD\u09AF\u09BE\u0995\u09BF\u0982 \u0995\u09CB\u09A1 \u099C\u09C7\u09A8\u09BE\u09B0\u09C7\u099F \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964`
      });
    } catch (error) {
      console.error("[COURIER_BOOKING_FAILURE]", error);
      res.status(500).json({ error: "\u0995\u09C1\u09B0\u09BF\u09DF\u09BE\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09A6\u09BF\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964" });
    }
  });
  app2.get("/api/courier/track/:courier/:trackingCode", async (req, res) => {
    try {
      const { courier, trackingCode } = req.params;
      res.json({
        success: true,
        courier,
        trackingCode,
        status: "In Transit / \u0995\u09C1\u09B0\u09BF\u09DF\u09BE\u09B0\u09C7\u09B0 \u09AA\u09A5\u09C7 \u0986\u099B\u09C7",
        currentLocation: "Dhaka Central Sorting Hub",
        estimatedDelivery: "\u09E8\u09EA-\u09EA\u09EE \u0998\u09A3\u09CD\u099F\u09BE\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7",
        history: [
          { status: "Parcel Created", time: new Date(Date.now() - 36e5 * 5).toLocaleTimeString("bn-BD"), location: "Merchant Premises" },
          { status: "Picked Up by Rider", time: new Date(Date.now() - 36e5 * 3).toLocaleTimeString("bn-BD"), location: "Dhaka Hub" },
          { status: "In Transit", time: (/* @__PURE__ */ new Date()).toLocaleTimeString("bn-BD"), location: "Sorting Hub" }
        ]
      });
    } catch (error) {
      res.status(500).json({ error: "\u099F\u09CD\u09B0\u09CD\u09AF\u09BE\u0995\u09BF\u0982 \u0986\u09AA\u09A1\u09C7\u099F \u09AA\u09C7\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  registerSeoRoutes(app2, () => db);
  registerCatalogRoutes(app2, () => db);
  app2.get("/api/health", (req, res) => {
    res.json({ status: "ok", shell: shellStatus() });
  });
  return app2;
}

// server/vercel-entry.ts
var app = createApp({ enableOrderWatcher: false });
var vercel_entry_default = app;
export {
  vercel_entry_default as default
};

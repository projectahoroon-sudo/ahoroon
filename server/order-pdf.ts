import PDFDocument from "pdfkit";
import { FONT_REGULAR, FONT_BOLD, LOGO_PNG } from "./pdf-assets";

/**
 * The PDF attached to every order e-mail.
 *   Page 1: invoice for the office file.
 *   Page 2: delivery label (top half of an A4 sheet, cut on the dashed line and stick on the parcel).
 * The label never names the products: parcels are delivered with the customer's privacy protected.
 */
export interface OrderPdfInput {
  orderId: string;
  date: Date;
  customer: { name: string; phone: string; address: string; email?: string };
  deliveryArea?: string;
  items: any[];
  subtotal: number;
  deliveryCharge: number;
  discount?: number;
  total: number;
  notes?: string;
  withLabel: boolean;
}

const GREEN = "#0B6335", INK = "#1C2B22", MUTED = "#5F6B63", LINE = "#D9D3C4", CREAM = "#F8F4EA";
const L = 48, R = 547.28, W = R - L; // A4 is 595.28 x 841.89 pt
const PHONE = "01796361024";

const bn = (s: string | number) => String(s).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[Number(d)]);
const num = (n: number) => bn((Math.round(n * 1000) / 1000).toLocaleString("en-IN"));
const taka = (n: number) => `৳${bn(Math.round(n).toLocaleString("en-IN"))}`;
const UNIT: Record<string, string> = { kg: "কেজি", gm: "কেজি", g: "কেজি", l: "লিটার", ltr: "লিটার", litre: "লিটার", ml: "মিলি", pcs: "পিস", pc: "পিস", piece: "পিস" };
const unitBn = (u: any) => UNIT[String(u || "").toLowerCase()] || String(u || "");
// Characters the font cannot draw (emoji, control codes) would print as empty boxes.
const clean = (s: any) => String(s ?? "").replace(/[^\u0020-\u007E\u00A0-\u00FF\u0964\u0965\u0980-\u09FF\u200C\u200D\u2010-\u2022\u2026\n]/g, "").trim();
export const shortOrderNo = (id: string) => id.slice(-8).toUpperCase();

export function buildOrderPdf(o: OrderPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const regular = Buffer.from(FONT_REGULAR, "base64");
    const d = new PDFDocument({ size: "A4", margin: 0, font: regular as any, info: { Title: `Ahoroon order ${shortOrderNo(o.orderId)}`, Author: "Ahoroon" } });
    const chunks: Buffer[] = [];
    d.on("data", (c: Buffer) => chunks.push(c));
    d.on("end", () => resolve(Buffer.concat(chunks)));
    d.on("error", reject);
    try {
      d.registerFont("R", regular);
      d.registerFont("B", Buffer.from(FONT_BOLD, "base64"));
      const logo = Buffer.from(LOGO_PNG, "base64");
      const t = (s: string, x: number, y: number, size: number, opt: { b?: boolean; c?: string; w?: number; a?: "left" | "right" | "center" } = {}) => {
        d.font(opt.b ? "B" : "R").fontSize(size).fillColor(opt.c || INK).text(clean(s), x, y, { width: opt.w ?? W, align: opt.a || "left" });
        return d.y;
      };
      const rule = (y: number, c = LINE, w = 0.8) => d.moveTo(L, y).lineTo(R, y).lineWidth(w).strokeColor(c).stroke();
      const when = `${o.date.toLocaleDateString("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" })}, ${bn(o.date.toLocaleTimeString("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit" }))}`;
      const no = shortOrderNo(o.orderId);

      // ---------- Page 1: invoice ----------
      d.image(logo, L, 40, { width: 128 });
      t("ইনভয়েস", L, 38, 26, { b: true, c: GREEN, a: "right" });
      t(`অর্ডার নম্বর: ${no}`, L, 72, 11, { b: true, a: "right" });
      t(`তারিখ: ${when}`, L, 88, 10, { c: MUTED, a: "right" });
      t(`www.ahoroon.com  •  ${PHONE}`, L, 92, 10, { c: MUTED, w: 260 });
      rule(116, GREEN, 1.4);

      t("ক্রেতার তথ্য", L, 130, 10, { c: MUTED });
      let y = t(o.customer.name, L, 145, 14, { b: true, w: 310 });
      y = t(o.customer.phone, L, y + 1, 12, { b: true, w: 310 });
      y = t(o.customer.address, L, y + 2, 11, { w: 310 });
      if (o.customer.email && o.customer.email !== "N/A") y = t(o.customer.email, L, y + 1, 10, { c: MUTED, w: 310 });
      t("মূল্য পরিশোধ", 380, 130, 10, { c: MUTED, w: R - 380 });
      let y2 = t("ক্যাশ অন ডেলিভারি", 380, 145, 12, { b: true, w: R - 380 });
      if (o.deliveryArea) {
        t("ডেলিভারি এলাকা", 380, y2 + 8, 10, { c: MUTED, w: R - 380 });
        y2 = t(o.deliveryArea, 380, y2 + 23, 12, { b: true, w: R - 380 });
      }
      y = Math.max(y, y2) + 18;

      const cols = { name: L + 34, qty: 300, price: 385, sum: 465 };
      const head = () => {
        d.rect(L, y, W, 24).fill(GREEN);
        const c = "#FFFFFF";
        t("ক্রম", L + 8, y + 5, 10.5, { b: true, c, w: 30 });
        t("পণ্য", cols.name, y + 5, 10.5, { b: true, c, w: 240 });
        t("পরিমাণ", cols.qty, y + 5, 10.5, { b: true, c, w: 75, a: "right" });
        t("দর", cols.price, y + 5, 10.5, { b: true, c, w: 72, a: "right" });
        t("মোট", cols.sum, y + 5, 10.5, { b: true, c, w: R - cols.sum - 8, a: "right" });
        y += 24;
      };
      head();
      o.items.forEach((i, k) => {
        const qty = Number(i.cartQuantity || i.quantity || 1);
        const price = Number(i.price) || 0;
        const detail = clean(i.selectedSize || (i.variant && i.variant !== "N/A" ? i.variant : ""));
        d.font("B").fontSize(11);
        const h = d.heightOfString(clean(i.name) || "পণ্য", { width: 235 }) + (detail ? 14 : 0) + 12;
        if (y + h > 780) { d.addPage(); y = 48; head(); }
        const top = y + 6;
        t(bn(k + 1), L + 8, top, 11, { w: 24 });
        const after = t(clean(i.name) || "পণ্য", cols.name, top, 11, { b: true, w: 235 });
        if (detail) t(detail, cols.name, after - 1, 9.5, { c: MUTED, w: 235 });
        t(`${num(qty)} ${unitBn(i.unit)}`, cols.qty, top, 11, { w: 75, a: "right" });
        t(taka(price), cols.price, top, 11, { w: 72, a: "right" });
        t(taka(price * qty), cols.sum, top, 11, { b: true, w: R - cols.sum - 8, a: "right" });
        y += h;
        rule(y);
      });

      if (y + 210 > 800) { d.addPage(); y = 48; }
      y += 12;
      const line = (label: string, v: string) => { t(label, 330, y, 11, { c: MUTED, w: 120 }); t(v, 450, y, 11, { w: R - 450 - 8, a: "right" }); y += 18; };
      line("পণ্যের মূল্য", taka(o.subtotal));
      line("ডেলিভারি চার্জ", taka(o.deliveryCharge));
      if (o.discount) line("ছাড়", `- ${taka(o.discount)}`);
      d.rect(330, y + 2, R - 330, 32).fill(CREAM);
      t("সর্বমোট", 340, y + 9, 13, { b: true, c: GREEN, w: 100 });
      t(taka(o.total), 430, y + 6, 17, { b: true, c: GREEN, w: R - 430 - 8, a: "right" });
      y += 50;
      if (o.notes && o.notes !== "None") { t("ক্রেতার নোট", L, y, 10, { c: MUTED }); y = t(o.notes.slice(0, 400), L, y + 15, 11) + 12; }

      // Office checklist (not on the customer's copy)
      if (o.withLabel) {
      const box = (label: string, x: number) => { d.rect(x, y + 3, 11, 11).lineWidth(1).strokeColor(INK).stroke(); t(label, x + 17, y, 11, { w: 140 }); };
      rule(y); y += 12;
      t("অফিসের জন্য", L, y, 10, { c: MUTED }); y += 18;
      box("ফোনে নিশ্চিত", L); box("প্যাক হয়েছে", L + 125); box("কুরিয়ারে দেওয়া", L + 245); box("টাকা পাওয়া গেছে", L + 380);
      y += 30;
      t("কুরিয়ার ও ট্র্যাকিং নম্বর: ....................................................................", L, y, 11);
      }
      t("বাংলার হারিয়ে যাওয়া আদি খাদ্য পুনরুদ্ধারের উদ্যোগ, সঠিক তথ্যে জনসচেতনতার অঙ্গীকার", L, Math.max(y + 34, 798), 10, { c: MUTED, a: "center" });

      // ---------- Page 2: delivery label ----------
      if (o.withLabel) {
        d.addPage();
        const B = 402;
        d.roundedRect(30, 26, 535.28, B - 32, 10).lineWidth(1.6).strokeColor(INK).stroke();
        d.image(logo, L, 42, { width: 112 });
        t("ডেলিভারি লেবেল", L, 42, 12, { c: MUTED, a: "right" });
        t(`অর্ডার: ${no}`, L, 58, 16, { b: true, a: "right" });
        rule(92, INK, 1);
        t("প্রাপক", L, 102, 11, { c: MUTED });
        let ly = t(o.customer.name.slice(0, 80), L, 117, 21, { b: true });
        ly = t(o.customer.phone, L, ly, 24, { b: true });
        const addr = clean(o.customer.address).replace(/\s*\n\s*/g, ", ").slice(0, 330);
        let size = 16;
        d.font("R");
        while (size > 9 && d.fontSize(size).heightOfString(addr, { width: W }) > 282 - ly) size -= 0.5;
        t(addr, L, ly + 2, size);
        rule(292, INK, 1);
        t("ক্যাশ অন ডেলিভারি, আদায় করতে হবে", L, 302, 11, { c: MUTED, w: 260 });
        t(taka(o.total), L, 315, 30, { b: true, w: 260 });
        t("প্রেরক", 320, 302, 11, { c: MUTED, w: R - 320 });
        t("আহরোণ (Ahoroon)", 320, 317, 14, { b: true, w: R - 320 });
        t(`${PHONE}  •  www.ahoroon.com`, 320, 337, 11, { w: R - 320 });
        if (o.deliveryArea) t(`এলাকা: ${o.deliveryArea}`, 320, 354, 11, { w: R - 320 });
        d.moveTo(20, B + 12).lineTo(575, B + 12).dash(5, { space: 4 }).lineWidth(0.8).strokeColor(MUTED).stroke().undash();
        t("এই দাগ বরাবর কেটে উপরের অংশ পার্সেলের গায়ে লাগান", L, B + 20, 10, { c: MUTED, a: "center" });
      }
      d.end();
    } catch (e) { reject(e); }
  });
}

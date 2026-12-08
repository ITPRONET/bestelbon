import { shopUrl, subRoot } from "@/lib/shop-url";
import QRCode from "qrcode";
import { publicDb } from "@/lib/supabase";
import { stickerPng, stickerSvg } from "@/lib/qr-sticker";

export const runtime = "nodejs";

// QR code for a restaurant's ordering page: /api/qr?slug=frituurdekroon[&format=png&download=1]
export async function GET(req: Request) {
  const u = new URL(req.url);
  const slug = u.searchParams.get("slug") ?? "";
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return new Response("Onbekend", { status: 400 });
  // Optional custom domain (Pro); only plain https hostnames are accepted.
  // Only our own address, or the verified own domain of this restaurant (no QR codes to arbitrary sites).
  const { data: rr } = await publicDb().from("restaurants").select("sub_ok, name").eq("slug", slug).maybeSingle();
  let target = process.env.NEXT_PUBLIC_SITE_URL || subRoot() ? shopUrl(slug, rr) : `${u.origin}/${slug}`;
  const custom = (u.searchParams.get("u") ?? "").replace(/^https:\/\//, "");
  if (custom) {
    const { data } = await publicDb().from("restaurants").select("custom_domain").eq("slug", slug).eq("domain_verified", true).maybeSingle();
    if (data?.custom_domain && data.custom_domain === custom) target = `https://${custom}`;
  }
  const sticker = u.searchParams.get("style") === "sticker";
  const dl: Record<string, string> = u.searchParams.get("download") ? { "Content-Disposition": `attachment; filename="${sticker ? "sticker" : "qr"}-${slug}.${u.searchParams.get("format") === "png" ? "png" : "svg"}"` } : {};
  if (sticker) {
    const name = (rr as { name?: string } | null)?.name ?? slug;
    if (u.searchParams.get("format") === "png") return new Response(new Uint8Array(await stickerPng(target, name)), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600", ...dl } });
    return new Response(await stickerSvg(target, name), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600", ...dl } });
  }
  if (u.searchParams.get("format") === "png") {
    const png = await QRCode.toBuffer(target, { width: 1200, margin: 2, errorCorrectionLevel: "M" });
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600", ...dl } });
  }
  const svg = await QRCode.toString(target, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600", ...dl } });
}

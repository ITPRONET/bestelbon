import React from "react";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import QRCode from "qrcode";
import { loadFonts } from "./ticket-image";

const INK = "#0b1033", MUSTARD = "#ffc229";
const W = 800;

/** Sticker zoals in het beheerpaneel: "Scan & bestel / Bestel online", QR, naam van de zaak en het adres. */
function Sticker({ qr, name, url }: { qr: string; name: string; url: string }) {
  return (
    <div style={{ width: W, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", background: "#fff", border: `10px solid ${INK}`, borderRadius: 52, overflow: "hidden", paddingBottom: 40 }}>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: INK, padding: "30px 20px 34px" }}>
        <div style={{ display: "flex", color: MUSTARD, fontFamily: "Figtree", fontWeight: 800, fontSize: 40, letterSpacing: 4 }}>SCAN &amp; BESTEL</div>
        <div style={{ display: "flex", color: "#fff", fontFamily: "Figtree", fontWeight: 800, fontSize: 76, marginTop: 4 }}>Bestel online</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} width={600} height={600} style={{ marginTop: 34 }} alt="" />
      <div style={{ display: "flex", textAlign: "center", justifyContent: "center", color: INK, fontFamily: "Figtree", fontWeight: 800, fontSize: name.length > 24 ? 46 : 58, marginTop: 20, padding: "0 30px", lineHeight: 1.1 }}>{name}</div>
      <div style={{ display: "flex", textAlign: "center", justifyContent: "center", color: "#444", fontFamily: "Plex", fontWeight: 400, fontSize: url.length > 34 ? 26 : 32, marginTop: 10, padding: "0 30px" }}>{url}</div>
    </div>
  );
}

export async function stickerSvg(target: string, name: string) {
  const qrSvg = await QRCode.toString(target, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: INK, light: "#ffffff" } });
  const qr = "data:image/svg+xml;base64," + Buffer.from(qrSvg).toString("base64");
  return satori(<Sticker qr={qr} name={name} url={target.replace(/^https?:\/\//, "").replace(/\/$/, "")} />, { width: W, fonts: await loadFonts() });
}

export async function stickerPng(target: string, name: string) {
  const svg = await stickerSvg(target, name);
  return new Resvg(svg, { fitTo: { mode: "width", value: W * 2 } }).render().asPng();
}

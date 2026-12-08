import Link from "next/link";
import { panel, today, addDays, longDate } from "@/lib/panel";
import type { TicketOrder, TicketLine } from "@/lib/ticket";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bonnen van de dag" };

export default async function Page({ searchParams }: { searchParams: Promise<{ zaak?: string; dag?: string; soort?: string }> }) {
  const sp = await searchParams;
  const { db, current } = await panel(sp.zaak);
  if (!current) return null;
  const t = today(), min = addDays(t, -30);
  const dag = sp.dag && sp.dag >= min && sp.dag <= t ? sp.dag : t;
  const soort = sp.soort === "keuken" || sp.soort === "bezorging" ? sp.soort : "alle";
  const { data } = await db.from("orders")
    .select("id, day_number, created_at, mode, requested_time, payment_method, payment_status, total_cents, delivery_fee_cents, customer_name, customer_phone, address, postcode, city, note, discount_cents, loyalty_note, late_print, order_lines ( item_name, options, qty, unit_cents, for_name )")
    .eq("restaurant_id", current.id).eq("business_day", dag).not("status", "in", "(wacht_op_betaling,geannuleerd)").order("created_at");
  const rows = (data ?? []) as unknown as (TicketOrder & { id: string; late_print: boolean; order_lines: TicketLine[] })[];
  const base = `/beheer/bonnen?zaak=${current.slug}&dag=${dag}`;
  return (
    <>
      <div className="noprint" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
        <div><h1 className="ph" style={{ margin: 0 }}>Bonnen van {longDate(dag)}</h1><p className="muted small" style={{ margin: 0 }}>{current.name} · {rows.length} keukenbonnen · {rows.length} bezorg-/afhaalbonnen</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div className="seg2">
            {(["alle", "keuken", "bezorging"] as const).map((s) => <Link key={s} href={`${base}&soort=${s}`} aria-current={soort === s ? "page" : undefined}>{s === "alle" ? "Alle" : s === "keuken" ? "Keuken" : "Bezorg/afhaal"}</Link>)}
          </div>
          <PrintButton />
          <a className="btn" href={`/beheer/bonnen/export?zaak=${current.slug}&van=${dag.slice(0, 8)}01&tot=${dag}`}>Export maand (CSV)</a>
          <Link className="btn" href={`/beheer?zaak=${current.slug}&dag=${dag}`}>Terug</Link>
        </div>
      </div>
      <div className="bongrid">
        {rows.map((o) => {
          return [
            // eslint-disable-next-line @next/next/no-img-element
            soort !== "bezorging" && <img className="bonimg" key={`k${o.id}`} src={`/beheer/bon/${o.id}?soort=keuken`} alt={`Keukenbon #${o.day_number}`} />,
            // eslint-disable-next-line @next/next/no-img-element
            soort !== "keuken" && <img className="bonimg" key={`b${o.id}`} src={`/beheer/bon/${o.id}?soort=bezorging`} alt={`${o.mode === "levering" ? "Bezorgbon" : "Afhaalbon"} #${o.day_number}`} />,
          ];
        })}
      </div>
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import { db, rows } from "@/lib/supabase";
import { label } from "@/lib/registers";
import { monthSummary } from "@/lib/month";
import { cost, overhead, packagingCost, ratePerGram } from "@/lib/costing";

export default function Costing() {
  const [valves, setValves] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [saved, setSaved] = useState<any[]>([]);
  const [result, setResult] = useState<any>();
  const [error, setError] = useState("");
  const loadSaved = () => rows("costings").then(setSaved);
  useEffect(() => { Promise.all([rows("valves").then(setValves), rows("transport").then(setTrips), loadSaved()]).catch(e => setError(e.message)); }, []);

  async function calculate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setResult(undefined); setError("");
    try {
      const valve = valves.find(v => v.id === f.valve);
      const [bom, cm, parts, mats, buys, packs, s] = await Promise.all([rows("bom"), rows("component_materials"), rows("components"), rows("materials"), rows("purchases"), rows("packaging"), monthSummary(f.month)]);
      if (s.total == null) throw new Error("Monthly expenses are not entered for this month");
      // weighted average of all purchases up to the end of the costing month
      const rate = (id: string) => ratePerGram(buys.filter(b => b.material_id === id && b.date.slice(0, 7) <= f.month));
      const lines = bom.filter(b => b.valve_id === f.valve).flatMap(b => {
        const part = label(parts.find(p => p.id === b.component_id));
        const uses = cm.filter(c => c.component_id === b.component_id);
        if (!uses.length) throw new Error(`Missing material and weight for ${part}`);
        return uses.map(c => ({ name: `${part}, ${mats.find(m => m.id === c.material_id)?.name}`, qty: +b.qty, inputG: +c.input_g, rate: rate(c.material_id), scrapG: +c.scrap_g, scrapRate: +c.scrap_rate }));
      });
      const pack = packs.find(p => p.valve_id === f.valve);
      if (!pack) throw new Error("Packaging is not set for this valve");
      const trip = trips.find(t => t.id === f.trip);
      const method = f.method as "units" | "hours";
      const totals = cost({ lines, mode: f.mode as "margin" | "markup", percent: +f.percent,
        overhead: overhead(method, s.total, s.units, s.hours, valve.machine_hours == null ? null : +valve.machine_hours),
        packaging: packagingCost(pack, +f.order || undefined), transport: trip ? trip.cost / trip.qty : 0 });
      setResult({ valve: label(valve), valve_id: valve.id, month: f.month, method, mode: f.mode, percent: f.percent, destination: trip?.destination, expenses: s.expenses, lines, totals });
    } catch (err: any) { setError(err.message); }
  }
  async function finalize() {
    const { error } = await db.from("costings").insert({ valve_id: result.valve_id, month: result.month, snapshot: result });
    if (error) return setError(error.message);
    setResult({ ...result, final: true }); loadSaved();
  }
  const n = (x: number) => "₹" + x.toFixed(2);
  const names: Record<string, string> = { material: "Gross material", overhead: "Factory expense", packaging: "Packaging", gross: "Gross manufacturing cost", scrap: "Less scrap recovery", net: "Net manufacturing cost", transport: "Transport", delivered: "Delivered cost", price: "Selling price (before GST)", profit: "Profit" };
  return (
    <>
      <h1>Final costing</h1>
      <form onSubmit={calculate} onChange={() => setResult(undefined)} className="no-print mb-6 grid items-end gap-3 sm:grid-cols-3">
        <label>Valve<select name="valve" required><option value="">Select</option>{valves.map(v => <option key={v.id} value={v.id}>{label(v)}</option>)}</select></label>
        <label>Month<input name="month" type="month" required /></label>
        <label>Expense method<select name="method"><option value="units">Per saleable valve</option><option value="hours">Per machine hour</option></select></label>
        <label>Transport<select name="trip"><option value="">None</option>{trips.map(t => <option key={t.id} value={t.id}>{t.destination}, {t.date}</option>)}</select></label>
        <label>Order quantity (optional)<input name="order" type="number" min="1" /></label>
        <label>Pricing<select name="mode"><option value="margin">Profit margin</option><option value="markup">Markup</option></select></label>
        <label>Percent<input name="percent" type="number" min="0" step="any" required /></label>
        <button>Calculate cost</button>
      </form>
      <p className="text-red-700">{error}</p>
      {result && <section>
        <h2 className="font-semibold">{result.valve}, {result.month}</h2>
        <div className="overflow-x-auto"><table>
          <thead><tr><th>Component</th><th>Qty</th><th>Input (g)</th><th>₹/g</th><th>Material</th><th>Scrap (g)</th><th>Recovery</th><th>Net</th></tr></thead>
          <tbody>{result.lines.map((l: any, i: number) => <tr key={i}><td>{l.name}</td><td>{l.qty}</td><td>{l.inputG}</td><td>{l.rate.toFixed(4)}</td><td>{n(l.qty * l.inputG * l.rate)}</td><td>{l.scrapG}</td><td>{n(l.qty * l.scrapG * l.scrapRate)}</td><td>{n(l.qty * (l.inputG * l.rate - l.scrapG * l.scrapRate))}</td></tr>)}</tbody>
        </table></div>
        <table className="mt-4 max-w-md"><tbody>{Object.entries(result.totals).map(([k, v]) => <tr key={k}><th>{names[k]}</th><td>{n(v as number)}</td></tr>)}</tbody></table>
        <div className="no-print mt-4 flex gap-3">
          {!result.final && <button onClick={finalize}>Finalize report</button>}
          <button onClick={() => window.print()}>Print or save PDF</button>
        </div>
      </section>}
      <div className="no-print mt-8"><h2 className="font-semibold">Finalized reports</h2>
        {saved.map(c => <p key={c.id}><button className="my-1" onClick={() => setResult({ ...c.snapshot, final: true })}>{c.snapshot.valve}, {c.month}, saved {c.created_at.slice(0, 10)}</button></p>)}
      </div>
    </>
  );
}

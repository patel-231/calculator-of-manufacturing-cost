"use client";
import { useEffect, useState } from "react";
import { monthSummary } from "@/lib/month";

export default function Dashboard() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [s, setS] = useState<Awaited<ReturnType<typeof monthSummary>>>();
  const [error, setError] = useState("");
  useEffect(() => { setS(undefined); monthSummary(month).then(setS, e => setError(e.message)); }, [month]);
  const money = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return (
    <>
      <h1>Monthly summary</h1>
      <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="mb-4 max-w-xs" />
      <p className="text-red-700">{error}</p>
      {s && <table className="max-w-lg"><tbody>
        {[["Factory expenses", s.total == null ? "Not entered" : money(s.total)],
          ["Saleable valves", s.units],
          ["Machine hours", s.hours.toFixed(2)],
          ["Expense per valve", s.total != null && s.units ? money(s.total / s.units) : "Missing data"],
          ["Expense per machine hour", s.total != null && s.hours ? money(s.total / s.hours) : "Missing data"],
        ].map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
      </tbody></table>}
    </>
  );
}

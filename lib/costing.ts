export const ratePerGram = (p: { kg: number; amount: number; extra?: number }[]) => {
  const g = p.reduce((s, x) => s + +x.kg * 1000, 0);
  if (!g) throw new Error("Missing purchase rate");
  return p.reduce((s, x) => s + +x.amount + +(x.extra ?? 0), 0) / g;
};
export type Line = { name: string; qty: number; inputG: number; rate: number; scrapG: number; scrapRate: number };
export function packagingCost(p: { bag_cost: number; box_cost: number; per_box: number; carton_cost: number; boxes_per_carton: number }, order?: number) {
  const perCarton = p.per_box * p.boxes_per_carton;
  const n = order || perCarton; // partial boxes and cartons are charged in full
  return +p.bag_cost + (Math.ceil(n / p.per_box) * p.box_cost + Math.ceil(n / perCarton) * p.carton_cost) / n;
}
export function overhead(method: "units" | "hours", total: number, units: number, hours: number, valveHours?: number | null) {
  if (method === "units") {
    if (!units) throw new Error("No saleable valves recorded for this month");
    return total / units;
  }
  if (!hours) throw new Error("No machine hours recorded for this month");
  if (valveHours == null) throw new Error("Set machine hours per valve in the valve register");
  return (total / hours) * valveHours;
}
export function cost(i: { lines: Line[]; overhead: number; packaging: number; transport: number; mode: "margin" | "markup"; percent: number }) {
  if (!i.lines.length) throw new Error("This valve has no bill of materials");
  if (i.mode === "margin" && i.percent >= 100) throw new Error("Margin must be below 100%");
  const material = i.lines.reduce((s, l) => s + l.inputG * l.rate * l.qty, 0);
  const scrap = i.lines.reduce((s, l) => s + l.scrapG * l.scrapRate * l.qty, 0);
  const gross = material + i.overhead + i.packaging;
  const net = gross - scrap;
  const delivered = net + i.transport;
  const price = i.mode === "margin" ? delivered / (1 - i.percent / 100) : delivered * (1 + i.percent / 100);
  return { material, overhead: i.overhead, packaging: i.packaging, gross, scrap, net, transport: i.transport, delivered, price, profit: price - delivered };
}

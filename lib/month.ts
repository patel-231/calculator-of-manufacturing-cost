import { rows } from "./supabase";
export async function monthSummary(month: string) {
  const [e, p, a] = await Promise.all([rows("expenses"), rows("production"), rows("assembly")]);
  const exp = e.find(x => x.month === month);
  const total = exp ? ["electricity","labour","maintenance","rent","depreciation","other"].reduce((s, k) => s + +exp[k], 0) : null;
  const hours = p.filter(x => x.date.startsWith(month)).reduce((s, x) => s + +x.hours, 0);
  const units = a.filter(x => x.date.startsWith(month)).reduce((s, x) => s + x.qty - x.rejected, 0);
  return { expenses: exp, total, hours, units };
}

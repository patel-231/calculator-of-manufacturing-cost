import { describe, it, expect } from "vitest";
import { ratePerGram, packagingCost, overhead, cost } from "../lib/costing";
describe("costing", () => {
  it("rate per gram", () => expect(ratePerGram([{ kg: 100, amount: 60000 }])).toBeCloseTo(0.6));
  it("material and scrap once", () => {
    const r = cost({ lines: [{ name: "Body", qty: 1, inputG: 500, rate: 0.6, scrapG: 50, scrapRate: 0.35 }], overhead: 0, packaging: 0, transport: 0, mode: "markup", percent: 0 });
    expect([r.material, r.scrap, r.net]).toEqual([300, 17.5, 282.5]);
  });
  it("packaging", () => expect(packagingCost({ bag_cost: 0.5, box_cost: 12, per_box: 20, carton_cost: 40, boxes_per_carton: 5 })).toBeCloseTo(1.5));
  it("overhead", () => expect(overhead("units", 115000, 10000, 575)).toBe(11.5));
  it("zero hours", () => expect(() => overhead("hours", 1, 1, 0, 1)).toThrow());
  it("missing rate", () => expect(() => ratePerGram([])).toThrow());
});

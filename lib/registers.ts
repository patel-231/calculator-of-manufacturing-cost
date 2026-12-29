export type Field = [key: string, label: string, type?: string]; // type: number, date, time, month, ref:table, or a|b
export const registers: Record<string, { title: string; fields: Field[] }> = {
  materials: { title: "Raw materials", fields: [["name","Material name"],["grade","Grade","?"],["supplier","Supplier","?"]] },
  purchases: { title: "Purchases", fields: [["material_id","Material","ref:materials"],["date","Date","date"],["kg","Quantity (KG)","number"],["amount","Amount (₹)","number"],["extra","Freight and loading (₹)","number"]] },
  components: { title: "Components", fields: [["name","Component name"],["spec","Size or specification"]] },
  component_materials: { title: "Component material and scrap", fields: [["component_id","Component","ref:components"],["material_id","Material","ref:materials"],["input_g","Input weight (g)","number"],["finished_g","Finished weight (g)","number"],["scrap_g","Saleable scrap (g)","number"],["scrap_rate","Scrap rate (₹/g)","number"]] },
  valves: { title: "Valves", fields: [["name","Valve name and model"],["size","Size"],["code","Product code"],["machine_hours","Machine hours per valve","number?"]] },
  bom: { title: "Bill of materials", fields: [["valve_id","Valve","ref:valves"],["component_id","Component","ref:components"],["qty","Quantity per valve","number"]] },
  production: { title: "Daily production", fields: [["date","Date","date"],["machine","Machine"],["component_id","Component","ref:components"],["start_time","Start","time"],["end_time","End","time"],["break_min","Break (minutes)","number"],["qty","Produced","number"],["rejected","Rejected","number"]] },
  assembly: { title: "Assembled valves", fields: [["date","Date","date"],["valve_id","Valve","ref:valves"],["qty","Assembled","number"],["rejected","Rejected","number"]] },
  expenses: { title: "Monthly expenses", fields: [["month","Month","month"],["electricity","Electricity (₹)","number"],["labour","Labour salaries (₹)","number"],["maintenance","Maintenance (₹)","number"],["rent","Rent (₹)","number"],["depreciation","Depreciation (₹)","number"],["other","Other (₹)","number"]] },
  scrap: { title: "Scrap", fields: [["date","Date","date"],["material_id","Material","ref:materials"],["component_id","Source component","ref:components"],["grams","Weight (g)","number"],["rate","Rate (₹/g)","number"],["status","Status","generated|sold|reused"],["received","Amount received (₹)","number?"]] },
  packaging: { title: "Packaging", fields: [["valve_id","Valve","ref:valves"],["bag_cost","Bag (₹)","number"],["box_cost","Small box (₹)","number"],["per_box","Valves per box","number"],["carton_cost","Master carton (₹)","number"],["boxes_per_carton","Boxes per carton","number"]] },
  transport: { title: "Transport", fields: [["date","Date","date"],["destination","Destination"],["company","Transport company","?"],["cost","Total cost (₹)","number"],["qty","Valves shipped","number"]] },
};
export const label = (r: any) => [r.code, r.name, r.size ?? r.spec].filter(Boolean).join(" ");

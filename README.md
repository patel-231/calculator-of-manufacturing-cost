# Manufacturing Cost Calculator

A lightweight, responsive browser calculator for estimating the manufacturing and selling cost of a product. Open `index.html` in a browser; no build step, server, account, or dependencies are required.

## What it calculates

- Effective raw-material rates: `(purchase amount + extra expenses) / purchased kg`
- Component material, direct labour, machine, processing, and scrap recovery costs
- Per-valve component cost using each component's bill-of-materials quantity
- Assembly expenses, electricity and labour overhead allocated using daily machine hours and production, and packaging
- Gross and net manufacturing cost, delivered cost, and suggested selling price
- Target profit margin or cost markup

Use **Add material** to create raw materials, then add one or more material lines to each component. Scrap rates are set on the raw-material row and scrap quantities on component material lines. Factory overhead per machine hour is `(monthly electricity + monthly labour) / (machine hours per day × working days per month)`. The per-product overhead is that hourly rate multiplied by `machine hours per day / products produced per day`. Monthly labour entered here should exclude wages already counted as component or assembly labour. Press **Enter** in an input to move to the next field.

The calculator starts blank, so enter your own product and cost data. Calculations update as you type; use **Calculate cost** at the end of the form to jump to the full cost breakdown. Results are estimates before applicable GST; verify actual expenses and production figures before using them for a quote.

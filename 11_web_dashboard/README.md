# AquaStream: web dashboard

**Live:** https://water-quality-dw-analytics.vercel.app/

A single-page React site that presents the whole AquaStream project (problem → pipeline → warehouses → mining) with a water theme and live, clickable charts.

**Stack:** React 18 + Vite 5, Recharts, framer-motion, d3-geo. No backend: all data is static JSON in `public/data/`, built from the project's own results.

## Run on your laptop
```powershell
cd "L:\0_MITAOE-3rd\SEV- V\EDA\EDA_project\11_web_dashboard"
npm install
npm run dev
```
Open http://127.0.0.1:5173

## Refresh the data (only if results change)
Needs `data/processed/wq_analytics_mart.parquet` (built by `09_mining/build_analytics_mart.py`) and the result tables already in the repo.
```powershell
cd "L:\0_MITAOE-3rd\SEV- V\EDA\EDA_project"
python 11_web_dashboard/scripts/build_data.py
```

## Deploy free on Vercel
1. Push the repo to GitHub (already: `Sanskar1724/Water-Quality-DW-Analytics`).
2. On https://vercel.com/new → **Import** the repo (Hobby plan, free).
3. Set **Root Directory = `11_web_dashboard`**. Vercel reads `vercel.json`: framework Vite, build `npm run build`, output `dist`.
4. Click **Deploy**. Every later push to `main` redeploys automatically.

## Sections
| Section | What it shows |
|---|---|
| Hero | The question and four headline numbers |
| Problem | Six water gauges: % of results past the safety limit per parameter |
| Pipeline | The 7 project steps, clickable |
| Explore | Monthly results + exceedance rate, regions, seasons, per parameter |
| Map | Every site with ≥ 30 results, coloured by failure rate, with a filter slider |
| Warehouses | Batch DW stats/checks/query times + an in-browser replay of the real-time stream |
| Cleaning | Decision Tree vs Naive Bayes imputation, and where the 4.96M rows went |
| Mining | Regression R², decision-tree recall/confusion matrix, association rules |

## Note
The live replay is a browser **simulation** using every 6th real December 2025 event (counts ×6). The real stream ran on Kafka → Spark → ClickHouse → Grafana (`07_dw_realtime/`).

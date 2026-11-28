# Water Quality DW & Analytics
### Batch, Distributed & Real-Time Data Warehouse with OLAP, Dashboards and Data Mining

TY B.Tech Data Warehousing project built on the **Water Quality Portal (WQP)** dataset (USGS + U.S. EPA + National Water Quality Monitoring Council): **4,958,238** physical/chemical results from **50,476** monitoring sites and **486** organizations, covering **Jan 2024 – Dec 2025**.

Parameters: **water temperature, dissolved oxygen, pH, turbidity, conductivity, nitrate**.

📖 **New here?** Every folder has a `GUIDE.md` that explains its terms in plain language. [docs/PROJECT_LOG.md](docs/PROJECT_LOG.md) records every step taken, in order. For the demo / viva, start with [docs/PRESENTATION_GUIDE.md](docs/PRESENTATION_GUIDE.md) and [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

---

## Pipeline

```
Raw WQP data (4.96M) → Profiling → Cleaning + DT/NB imputation → EDA → Dimensional model
   → Batch DW (PostgreSQL) ──→ OLAP (16 queries) + Power BI views
   │                       └─→ Analytical mart → Feature selection → Regression · Decision tree · Association rules
   → Real-time DW (Kafka → Spark Streaming → ClickHouse → Grafana, simulated Dec 2025 replay)
   → Distributed DW (Citus, teammate's version, not in this repo)
```

---

## Project status (updated 2026-11-28)

| Step | Folder | Status | Headline result |
|---|---|---|---|
| 0 Setup + previous work | `00_previous_work/` | ✅ Done | Phase 1 work archived; raw CSV → Parquet (2.59 GB → 228 MB) |
| 1 Data profiling | `01_profiling_curation/` | ✅ Done | Full 4.96M rows; 18.2% need unit conversion, 18.6% are daily summaries (different grain) |
| 2 Curation + imputation | `01_profiling_curation/` | ✅ Done | 0 rows deleted; **3,772,033 analysis-ready (76.1%)**; equipment group imputed by Decision Tree (99.1% / 88.1%) |
| 3 EDA | `02_eda/` | ✅ Done | DO exceedance 7.7% winter → 25.9% summer; South 16.4% vs Midwest 4.2%; temp–DO ρ = −0.63 |
| 4 Feature selection | `03_feature_selection/` | ✅ Done | 6+ methods, consensus vote → `selected_features.json` used by all models |
| 5 Dimensional model | `04_dimensional_model/` | ✅ Done | Fact constellation: result-level fact (3.77M) + site × parameter × month fact (~996K), 5 dimensions |
| 6 Batch DW (PostgreSQL) | `05_dw_batch/` | ✅ Done | Initial 3,748,844 facts + incremental Dec 2025 (23,189 facts, 53 new sites, ~15 s); **11/11 validation checks pass**; aggregate fact ≈ 29–36× faster |
| 7 Distributed DW (Citus) | `06_dw_distributed/` | ⚠️ Not in this repo | The teammate's Citus demo is used |
| 8 Real-time DW | `07_dw_realtime/` | ✅ Done | 23,189 events in ~150 s (≈ 9,000/min); 25/25 injected bad events rejected; latency median 3.97 s; matches the batch DW |
| 9 OLAP + dashboard | `08_olap_dashboard/` | 🟡 Partly done | 16 OLAP queries (all 8 operations) run on the real DW with tables + charts; Power BI `bi` views created. **Power BI .pbix, OLAP interpretations and the 10 findings still to fill** |
| 10 Data mining | `09_mining/` | ✅ Done | Regression (DO): Gradient Boosting R² 0.64; pruned decision tree (high-risk): recall 91.7%, ROC-AUC 0.919; top rule Temperature + South + Summer → Exceedance (lift 5.5) |
| 11 Architecture evaluation | `10_architecture_eval/` | ⚠️ Not started as a folder | Summary table + hybrid recommendation exist in `docs/DEMO_SCRIPT.md` §9 |
| 12 Presentation | `ppt/`, `docs/` | 🟡 Mostly done | Auto-generated deck (`ppt/build_ppt.py`), presentation guide (md + docx), demo script. Key-findings and architecture slides are still placeholders |

### Remaining work
1. **Power BI dashboard:** build the 4 pages with [08_olap_dashboard/POWERBI_BUILD_GUIDE.md](08_olap_dashboard/POWERBI_BUILD_GUIDE.md); save the `.pbix` and page screenshots to `08_olap_dashboard/figures/`.
2. **OLAP write-up:** fill the `[TO FILL]` interpretations in [OLAP_OPERATIONS.md](08_olap_dashboard/OLAP_OPERATIONS.md) and the `[CONFIRM]` numbers in [FINDINGS_TEMPLATE.md](08_olap_dashboard/FINDINGS_TEMPLATE.md) from `08_olap_dashboard/tables/` (the results are already there).
3. **Distributed DW:** add the teammate's Citus work as `06_dw_distributed/` (code, timings, `GUIDE.md`) or state clearly in the report that it is kept separately.
4. **Architecture evaluation:** write `10_architecture_eval/` (batch vs distributed vs real-time: load time, query time, latency, scalability, cost, best use) from the measured numbers.
5. **PPT:** re-run `python -I ppt/build_ppt.py` after 1–4, fill the team names, key-findings and architecture slides, and check the layout in PowerPoint.

---

## Key numbers at a glance

| Measure | Value |
|---|---|
| Raw results / sites / organizations | 4,958,238 / 50,476 / 486 |
| Analysis-ready results in the warehouse | 3,772,033 (49,271 sites) |
| Exceedances (derived, project/EPA thresholds) | 292,571 (7.8%) |
| High-risk results (derived) | 97,752 (2.6%) |
| Exceedance rate by parameter | DO 18.2% · turbidity 10.5% · pH 8.7% · conductivity 6.1% · temperature 3.4% · nitrate 3.3% |
| Exceedance rate by region (OLAP roll-up) | Territory 24.3% · South 16.4% · Northeast 9.1% · Midwest 4.2% · West 3.5% |
| OLAP query times (16 queries, median of 3) | 0.3 s – 21 s |

*Exceedance and high-risk flags are **derived** by this project from documented thresholds (`dim_characteristic`), not fields in the WQP source.*

---

## Repository layout

```
├── README.md
├── requirements.txt
├── docs/
│   ├── PROJECT_LOG.md           # running record of everything done (what, why, result, files)
│   ├── PRESENTATION_GUIDE.md    # flow, KPIs, Docker, ports, SQL, viva Q&A (+ .docx)
│   └── DEMO_SCRIPT.md           # what to run, show and say in the demo
├── data/                        # local data (NOT uploaded: raw CSV, Parquet, curated, mart)
│
├── 00_previous_work/            # ARCHIVE: work before 18 Nov 2026 (+ the assignment brief)
├── 01_profiling_curation/       # profiling + cleaning + Decision Tree / Naive Bayes imputation
├── 02_eda/                      # exploratory analysis with justification and inference
├── 03_feature_selection/        # one feature-selection step used by all models
├── 04_dimensional_model/        # star, snowflake, fact constellation (DESIGN.md)
├── 05_dw_batch/                 # PostgreSQL batch warehouse (initial + incremental load)
├── 07_dw_realtime/              # Kafka → Spark Streaming → ClickHouse → Grafana (simulated replay)
├── 08_olap_dashboard/           # 16 OLAP queries, Power BI views + build guide, 10 findings
├── 09_mining/                   # analytical mart → regression, decision tree, association rules
└── ppt/                         # automatic slide-deck generator + deck
```
Planned but not yet in the repo: `06_dw_distributed/` (Citus), `10_architecture_eval/`.

---

## How to run (on the laptop)

```bash
pip install -r requirements.txt
```

Batch warehouse (PostgreSQL 16 on port 5433):
```bash
docker compose -f 05_dw_batch/docker-compose.yml up -d
```
```bash
python 05_dw_batch/etl/etl_batch.py reset
```
```bash
python 05_dw_batch/etl/etl_batch.py initial
```
```bash
python 05_dw_batch/etl/etl_batch.py incremental
```
```bash
python 05_dw_batch/etl/etl_batch.py validate
```

OLAP queries, charts and the Power BI views:
```bash
python 08_olap_dashboard/olap_runner.py --views
```

Real-time warehouse (stop PostgreSQL first to free memory; Grafana at `http://127.0.0.1:3300`): see [07_dw_realtime/GUIDE.md](07_dw_realtime/GUIDE.md).

Slide deck:
```bash
python -I ppt/build_ppt.py
```

The notebooks in each folder can be opened and run with *Run All*. Each folder's `GUIDE.md` lists its exact steps.

---

## Dataset
Put `resultphyschem.csv` at `resultphyschem/resultphyschem.csv` in the repo root. It is too large for GitHub and is excluded by `.gitignore`.

**Citation:** Water Quality Portal. Washington (DC): National Water Quality Monitoring Council, United States Geological Survey (USGS), Environmental Protection Agency (EPA); 2021. https://doi.org/10.5066/P9QRKUVJ. Data downloaded via https://www.epa.gov/waterdata/water-quality-data-download.

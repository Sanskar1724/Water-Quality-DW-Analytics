# Project Log: Water Quality DW & Analytics

This file records **everything done on the project**, in order: what was done, why, what we found, and which files changed.
It is written so that anyone, including people without a technical background, can follow the story of the project.

**How to read an entry**
- **What:** the action taken
- **Why:** the reason it was needed
- **Result:** what we found or produced (with real numbers)
- **Files:** where to look

**Every folder also has a `GUIDE.md`** that explains, in simple words, the terms used in that folder, how they are used, and why they matter.

---

## 2026-10-27: Phase 1 notebooks created (before this log started)
- **What:** Wrote two notebooks: one to *profile and clean* the data, one to *explore* it with charts (EDA).
- **Why:** Before building anything, we need to know what is wrong with the data and what it looks like.
- **Result:** The notebooks were tested on only the **first 600,000 rows** (a quick trial run). The tables and charts in `reports/` come from that trial, which covers **2024 only**.
- **Files:** `notebooks/phase1_curation_eda/`, `docs/data_dictionary.md`, `docs/project_phases.md`

## 2026-11-18: Project brief read and understood
- **What:** Read the assignment document (`16_water_quality_TY_BTech_DW_Project_Assignment.docx`).
- **Why:** To know exactly what must be delivered.
- **Result:** The project has 10 parts (A–J) worth 100 marks. It needs **three data warehouses** (batch, distributed and real-time), OLAP, dashboards and three data-mining models, all connected as one pipeline.

## 2026-11-18: Full dataset checked
- **What:** Read the full dataset file `resultphyschem.csv` (2.58 GB) piece by piece ("in chunks"), because it is too big to open in one go.
- **Why:** To confirm the dataset meets the brief and to get the true numbers.
- **Result:**

| Item | Value |
|---|---|
| Rows (measurements) | 4,958,238 |
| Monitoring sites | 50,476 |
| Organizations that collected data | 486 |
| Period | Jan 2024 – Dec 2025 (all 24 months present) |
| Parameters | Water temperature 2.86M, dissolved oxygen 773K, pH 741K, turbidity 372K, conductivity 157K, nitrate 53K |
| Data source systems | STORET 99.8%, NWIS 8,477 rows |

- **Important finding:** The existing Phase 1 results used only 600K of the 4.96M rows, so they **must be re-run on the full data** before the warehouse is built.
- **Units found:** temperature appears in both °C and °F, conductivity in three different units, and pH is sometimes wrongly reported in mV. The cleaning notebook already handles all of these.

## 2026-11-18: Faculty review targets recorded
The faculty asked for:
1. Profiling charts with our **own written inferences**.
2. Missing values treated with **justification**, using rule-based methods and **Decision Tree / Naive Bayes** models.
3. **Feature selection** applied across the whole project.
4. Every chart with justification and inference, and **a PPT slide for every output**.
5. **Live warehouse demos.**
6. Batch DW, distributed DW and real-time DW kept in **separate folders**.

Status reported at review: profiling, regression and distributed DW shown. **Pending:** batch DW, real-time DW, dashboard, decision tree, association rules. **Demo: Friday 2026-11-20.**

## 2026-11-18: GitHub repository set up
- **What:** Connected the project to the new GitHub repository https://github.com/Sanskar1724/Water-Quality-DW-Analytics and uploaded the existing work. The old repo (`EDA_Project`) is kept only as a backup link.
- **Why:** One shared place where the team and faculty can always see the latest version.
- **Note:** The dataset itself (2.58 GB) is **not** uploaded; GitHub is for code and results. The trial-run charts are also held back until the full-data run replaces them.

## 2026-11-18: Laptop capacity checked
- **What:** Checked the computer's resources.
- **Result:** 7.7 GB RAM, 12 CPU cores, Docker running with 3.9 GB of memory, Java 26.
- **Impact on the plan:**
  - The full dataset won't fit in memory all at once, so we read only the needed columns and store text compactly.
  - Each warehouse runs in Docker **one at a time**.
  - Spark runs inside Docker, because Spark does not support Java 26.

## 2026-11-18: Implementation plan agreed
12 steps: setup → profiling → cleaning + DT/NB imputation → EDA → feature selection → dimensional modelling → batch DW → distributed DW → real-time DW → OLAP + dashboard → data mining → architecture evaluation + PPT + demo.
Working rule: **explain each step first, then build it, then walk through the results**, and log it here with a `GUIDE.md` in its folder.

## 2026-11-18: Repository reorganised (old work archived, new work separate)
- **What:** Moved **all existing work** into one folder, `00_previous_work/`: the Phase 1 notebooks, the trial-run charts and tables, the data dictionary, the first plan, data notes and the assignment document. Nothing inside was edited. New work will go into numbered folders (`01_…` to `10_…`, `ppt/`) at the top level.
- **Why:** To avoid mixing two structures. Anyone can see at a glance what was done before and what is new.
- **How:** Files were moved with `git mv`, which keeps their full change history. `.gitignore` was updated so the dataset stays excluded at the new paths and small result tables (`tables/*.csv`) are still uploaded.
- **Also:** The trial-run charts and tables (600K rows, 2024 only) are now uploaded **inside the archive**, clearly labelled as a trial in `00_previous_work/GUIDE.md`. The README was rewritten to explain the new layout.
- **Files:** `00_previous_work/` (+ `GUIDE.md`), `README.md`, `.gitignore`

## 2026-11-18: Step 0, setup
- **What:** Created the step folders (`01_profiling_curation` … `10_architecture_eval`, `ppt`). Installed and listed all libraries in `requirements.txt` (DuckDB, scikit-learn, mlxtend, statsmodels, psycopg2, kafka-python, clickhouse-connect, python-pptx).
- **What:** Made a one-time compressed copy of the dataset: `data/raw_parquet/wq_raw.parquet`. It has the same 4,958,238 rows × 81 columns, with all values kept as original text. **2.59 GB → 228 MB** in 61 seconds. It is not uploaded to GitHub.
- **Why:** The laptop has 7.7 GB of RAM. DuckDB plus Parquet let us query the full file without loading it all into memory.

## 2026-11-18: Step 1, data profiling on the full dataset
- **What:** Built and ran `01_profiling_curation/01_data_profiling.ipynb` on **all 4.96M rows** (about 40 seconds). It has 17 sections, 16 charts and 31 tables, and every chart has a written inference. Also wrote `01_profiling_curation/GUIDE.md` (30 terms explained simply).
- **Key results:**

| Check | Result |
|---|---|
| Complete columns | 11 of 81; 5 columns completely empty |
| Core identifiers (site, date, parameter, organization) | 0% missing |
| Measured value missing | 0.25% (12,274), all with a non-detect note |
| Time of day missing | 28.7% (1.42M) |
| Water type / collection method / fraction missing | 78% / 63% / 58% |
| Exact duplicates / repeated result IDs | 0 / 0 |
| Likely real duplicates (field visits) | 186,497 (3.8%) |
| Daily-summary rows (mean/min/max/7DADM), a different grain | 921,023 (18.6%) |
| Rows needing unit conversion | 902,542 (18.2%), mainly 885K temperatures in °F |
| Unusable units (e.g. pH in mV) | 42,481 (0.9%) |
| Physically impossible values | 14,780 (0.3%) |
| Quality-control rows / rejected / suspect | 29,108 / 175 / 91,600 |
| Sites with valid coordinates | 49,063 of 50,476 (97.2%) |
| Busiest 10% of sites hold | 76.2% of results |

- **Corrections made during the work (recorded for honesty):**
  1. The first duplicate check flagged 25.9% of rows. Investigation showed most were **logger readings without a time** (Wisconsin DNR alone ≈ 380K) and **depth profiles**, not duplicates. The check was redesigned to separate likely duplicates from genuine repeated readings.
  2. pH units were first counted wrongly. 708K pH rows store the unit as the text `None` (correct, since pH has no unit), and the rule was fixed.
  3. The coordinate check was tightened after the map showed US sites appearing in Asia (missing minus sign): 20 sites, 1,058 rows.
- **Why it matters:** The issue list (`tables/P16_profiling_issue_list.csv`) is the input to Step 2. Missing labels follow organization patterns (MAR), which is the justification for Decision Tree / Naive Bayes imputation.
- **Files:** `01_profiling_curation/` (notebook, `figures/`, `tables/`, `GUIDE.md`, `_build/`), `requirements.txt`

## 2026-11-18: Step 2, data curation and missing-value treatment (DT vs NB)
- **What:** Built and ran `01_profiling_curation/02_data_curation_imputation.ipynb` on all 4.96M rows. It produces **`data/processed/wq_curated.parquet`** (134 MB, every row kept, flags + derived attributes + State/Region), the data-quality report in the brief's format, and the DT vs NB vs mode comparison.
- **Downloaded (with approval):** US state boundaries, `data/reference/us-states.json` (89 KB, from the PublicaMundi MappingAPI repository on GitHub). Used to place each site in its state, then its US Census region.
- **Key results:**

| Item | Result |
|---|---|
| Rows deleted | **0** (reconciliation passed exactly) |
| Analysis-ready rows | **3,772,033 (76.1%)** |
| Daily summaries (separate grain) | 908,630 |
| Duplicate copies flagged | 186,285 |
| Temperatures °F → °C / "°C" corrected as °F | 885,447 / 10,848 |
| Impossible values (raw units → after unit fixes) | 14,780 → 5,014 |
| Sites with a US state | 96.6% (90.5% inside the boundary, 6.2% nearest within ~25 km) |
| Equipment group imputed by Decision Tree | 2.68M rows (accuracy 99.1% random / 88.1% unseen orgs; mode 47%) |
| Water type | Rule (same site) 405K; model **not used** (gain over the 97% mode only +0.3 to +2.1 points) → Not Reported |
| Time band | Rule (summary = whole day) 921K; model **not used** (66.6% < 70%) → Not Reported |
| Exceedance rate | DO 18.2% · turbidity 10.5% · pH 8.7% · conductivity 6.1% · temperature 3.4% · nitrate 3.3% |

- **Problems met and fixed (recorded honestly):**
  1. The first full run **filled the L: drive** (a 5.6 GB work database, because every stage was kept as a full copy). Fixed by deleting each stage once the next exists and using small lookup tables for model inputs; the work database now deletes itself.
  2. The before/after check showed conductivity up to 272,000,000 µS/cm and turbidity 97,225 NTU still passing. **Physical upper limits were added** (turbidity ≤ 10,000 NTU, conductivity ≤ 200,000 µS/cm, nitrate ≤ 100 mg/L as N) and the notebook was re-run. Conductivity skewness fell from 67 to 6.7.
  3. Two small code errors (a SQL reserved word, nested quotes) were fixed.
- **Decision rule for imputation (fixed before seeing results):** use the best model only if it is ≥ 70% accurate on the matching test **and** at least +10 points better than the mode; otherwise *Not Reported*. Two tests were used: random (organizations seen) and grouped (organizations never seen).
- **Files:** `01_profiling_curation/02_data_curation_imputation.ipynb`, `tables/C*.csv`, `figures/C*.png`, `GUIDE.md` (Step 2 section), `_build/`

## 2026-11-18: Step 3, exploratory data analysis (EDA)
- **What:** Built and ran `02_eda/01_exploratory_data_analysis.ipynb` on the **3,772,033 analysis-ready rows** (80 seconds). It covers all five EDA parts of the brief (numerical, categorical, temporal, geographic/entity, outcome) plus parameter relationships, with 10 chart files (~20 charts) and 30 tables, an inference under every chart, and `02_eda/GUIDE.md` (18 terms).
- **Key findings:**
  - **Typical water:** 17.3 °C, DO 8.0 mg/L, pH 7.76, turbidity 4.3 NTU, conductivity 107 µS/cm, nitrate 0.40 mg/L. Turbidity, conductivity and nitrate are strongly right-skewed.
  - **Seasons (Q4):** DO exceedance 7.7% in winter → **25.9% in summer**; median DO 9.7 → 7.3 mg/L. The same pattern appears in 2024 and 2025.
  - **Places (Q3):** South region exceedance 16.4% vs Midwest 4.2%. Florida 20.3%, Georgia 19.6%, Alabama 17.6%; Wisconsin (most data) 2.1%. 14% of DO sites are "poor" (≥ 50% exceedance).
  - **Relationships (Q5):** temperature–DO Spearman **−0.63** (matches the oxygen saturation curve); pH–DO +0.33; pH–conductivity +0.45; turbidity unrelated.
  - **Outcomes (Q6):** 292,571 exceedances (7.8%), 97,752 high-risk; DO is first by count and rate (18.2%).
  - **Coverage (Q7):** the top 10 organizations = 63.7% of results; 55 of 468 organizations cover all 24 months.
  - **Location types (Q8, water-type proxy):** groundwater DO median 0.57 mg/L and nitrate 2.4 mg/L; ocean water conductivity 41,825 µS/cm. Some exceedances are natural.
  - **Late 2025 is incomplete in WQP**, so 2024 vs 2025 totals are not a trend.
- **Fixed during the work:** nested quotes in the build script, and the SQL reserved word `months`. Run logs (`*.log`) are now excluded from git.
- **Files:** `02_eda/` (notebook, `figures/`, `tables/`, `GUIDE.md`, `_build/`)

## 2026-11-19: Step 5, dimensional model
- **What:** Wrote `04_dimensional_model/DESIGN.md` and `GUIDE.md`: the grain declaration, 5 dimensions with sizes and hierarchies, star / snowflake / fact-constellation diagrams, an 8-criterion comparison, and the selected model.
- **Decision:** a **fact constellation with star-shaped conformed dimensions**: `FactWaterQualityResult` (one row per result, 3.77M) plus `FactSiteMonthlyWaterQuality` (site × parameter × month, ~996K). Daily summaries are kept out of the detail fact (a different grain).

## 2026-11-19: Step 6, batch data warehouse (PostgreSQL in Docker)
- **What:** Built `05_dw_batch/`: `docker-compose.yml` (PostgreSQL 16, port 5433), 5 SQL files (schema, static dimensions, per-batch load, constraints/indexes, 8 analytical queries), the ETL program `etl/etl_batch.py` (reset / initial / incremental / validate / queries), a demo notebook builder and `GUIDE.md`.
- **Results (full run from the command line, verified):**

| Item | Result |
|---|---|
| Initial load (Jan 2024 – Nov 2025) | 3,748,844 facts, 49,218 sites, 926 org/method combinations, **225 s** |
| Incremental load (Dec 2025) | 23,189 facts, **53 new sites**, 2 new org/method combinations, **13 s**, no rebuild |
| Final warehouse | 3,772,033 facts (= all curated analysis-ready rows) + 995,875 monthly rows |
| Validation | **11 of 11 checks PASS** (no orphans, no duplicates, monthly = detail, value sums equal) |
| Query times | 8 queries, about 1–7 s each; monthly trend **181 ms from the aggregate fact vs ~6,500 ms from the detail fact (≈36× faster)** |

- **Problems met and fixed:**
  1. A null-safe join blocked hash joins (fact insert > 10 min). Blanks became "Not Reported" so plain `=` joins could be used.
  2. No statistics on freshly loaded tables. `ANALYZE` now runs after staging and after the dimension inserts.
  3. A "skip already loaded" check on the table being filled scanned it repeatedly. It was replaced by a dedupe step in staging.
  4. Smaller fixes: a semicolon in text split a SQL statement, a pandas `loc` name clash, UTF-8 client encoding, and a header comment parsed as a query name.
- **Not finished:** the demo notebook `batch_dw_demo.ipynb` still needs a complete run to save its outputs. The last run was stopped on purpose at the end of the session. Its inference script is ready (`_build/fill_batch_inferences.py`).

## 2026-11-19: Step 8, real-time DW (code written, not yet run)
- **What:** Wrote `07_dw_realtime/`: `docker-compose.yml` (Kafka 3.8.1 KRaft, ClickHouse 24.8, Spark 3.5.3, Grafana 11.3), `clickhouse/init.sql` (events, window_agg, rejected), `spark/stream_job.py` (parse → 5 validation rules → derived exceedance / high-risk / alert level → ClickHouse; 1-hour event-time windows with a 2-hour watermark), `producer/producer.py` (replays Dec 2025 in time order, **SIMULATION**, optional invalid-event injection), and a Grafana dashboard (16 panels: the 8 required KPIs + latency, rejected, alert map). All Docker images are downloaded.
- **Not finished:** the first live run and its fixes, screenshots, and inferences.

## 2026-11-19: Session stopped here (resume point)
**Next steps, in order:**
1. Start PostgreSQL (`docker compose -f 05_dw_batch/docker-compose.yml up -d`), run `05_dw_batch/batch_dw_demo.ipynb` fully (~7 min), then run `_build/fill_batch_inferences.py` on it. Push.
2. Stop PostgreSQL, start `07_dw_realtime`, run the producer, fix issues, capture Grafana screenshots, write inferences. Push.
3. Step 4 feature selection → Step 10 decision tree + association rules (+ regression).
4. Step 9 OLAP + Power BI dashboard + 10 findings. Step 7 distributed (Citus). Step 11 architecture comparison. Step 12 PPT.

## 2026-11-19 (evening): Step 6 finished: batch DW demo notebook run
- **What:** Ran `05_dw_batch/batch_dw_demo.ipynb` end to end (PostgreSQL in Docker) and filled its inferences.
- **Results (notebook run):** initial load 3,748,844 facts in 354 s; incremental Dec 2025: 23,189 facts, 53 new sites, 2 new org/method combinations in 15.7 s; **11/11 validation checks PASS**; monthly trend query **223 ms on the aggregate fact vs 6,556 ms on the detail fact (≈29× faster)**; detail fact 719 MB, monthly fact 117 MB, all dimensions together < 10 MB.
- **Files:** `05_dw_batch/batch_dw_demo.ipynb`, `tables/B*.csv`, `figures/B07_load_and_query_summary.png`

## 2026-11-19 (evening): Analytical mart built from the warehouse
- **What:** `09_mining/build_analytics_mart.py` exports every fact joined to its dimensions from PostgreSQL → `data/processed/wq_analytics_mart.parquet` (3,772,033 rows, 56 MB, not uploaded).
- **Why:** brief §18 integration rule: feature selection and all mining models read the mart built **from the DW**, never the raw file.

## 2026-11-19 (evening): Step 4, feature selection (whole project)
- **What:** `03_feature_selection/01_feature_selection.ipynb` on the analytical mart (built from the DW). Methods: Pearson/Spearman, VIF, f_regression/ANOVA F, chi-square/Cramér's V, mutual information, RFE-CV, Lasso, Random Forest importance, permutation importance, then a consensus vote. The output `selected_features.json` is shared by all mining notebooks.
- **Result:**
  - **Regression (DO):** latitude, temperature, previous DO, pH (6/6 votes), water type, month sin/cos, season, region. All VIF < 1.4. RF ceiling R² 0.71.
  - **Decision tree (HighRisk):** 15 of 26 features (parameter, previous result/high-risk, co-measured pH/temperature/DO, organization, state, latitude, month, equipment, time band…). RF ROC-AUC 0.97.
  - **Association items:** region, parameter, group, equipment, season, water type, time band, weekend (Cramér's V ≥ 0.05).
- **Fixes:** SQL reserved words (`rows`, `month`) → explicit `AS`; scikit-learn 1.9 renamed Lasso `n_alphas` → `alphas`.

## 2026-11-19 (evening): Step 10, data mining (regression, decision tree, association rules)
- **Regression (DO, test Jul–Dec 2025):** Gradient Boosting **R² 0.64, RMSE 1.64 mg/L**; Random Forest 0.63 (train 0.79 → overfits more); multiple linear 0.51; temperature-only 0.20. Coefficients: previous DO +0.93, temperature −0.93, pH +0.64, latitude +0.64 (per SD). Heteroscedastic (Breusch–Pagan p ≈ 0).
- **Decision tree (HighRisk, chronological split):** the best-F1 tree had 1,821 leaves and memorised. A **simplicity rule** (fewest leaves within 0.02 F1 of the best) chose a **pruned 275-leaf tree** (ccp_alpha 1e-4) with a better test result: **recall 91.7%, precision 14.6%, F1 0.25, ROC-AUC 0.919**. The clearest path: no co-measured temperature + previous high-risk → 58% high-risk.
- **Association rules:** Apriori and FP-Growth found the same 7,560 itemsets (FP-Growth 2.3× faster). 933 definitional rules (ResultBand → Exceedance) and parameter↔group hierarchy rules were removed. **Top rule: Temperature + South + Summer → Exceedance (support 1.1%, confidence 43%, lift 5.5)**; 9 of the 10 reported rules involve summer.
- **Fixes:** Apriori tried to allocate 13 GB on 600K baskets → `low_memory=True` with 250K baskets; a console-unsafe arrow in a print.
- **Parallel work started:** a cloud session builds `08_olap_dashboard/` (OLAP SQL, Power BI guide, findings template); a helper agent builds the `ppt/` generator.

## 2026-11-19 (evening): Step 12 (first version), automatic PPT
- **What:** `ppt/build_ppt.py` (python-pptx, built by a helper agent) collects every notebook chart with its "Why this chart" and inference into `ppt/Water_Quality_DW_Analytics.pptx`: **106 slides** (title, agenda, lifecycle, dataset, per-folder dividers, 44 figure slides, table slides, design slides, key-terms slides, closing). It is re-runnable, so new steps appear automatically on the next run.
- **To check:** the slide layout in PowerPoint (text fit, long tables). Sections with several charts repeat the same why/inference text on each slide.

## 2026-11-19 (night): Step 8, real-time DW running end to end
- **What:** Started the Kafka + Spark + ClickHouse + Grafana stack in Docker (PostgreSQL stopped to free memory), fixed the first-run issues, replayed **all of December 2025** (SIMULATION) and documented it in `07_dw_realtime/realtime_dw_demo.ipynb` with Grafana screenshots.
- **Results:** 23,189 events in about 150 s (≈ 9,000/min); **23,164 valid + 25 rejected** (exactly the injected invalid events); latency median 3.97 s, p99 6.86 s; 1,392 exceedances, 495 high-risk; all 8 KPIs live in Grafana.
- **Consistency check vs batch DW (December):** results, high-risk and sites identical; exceedances differ by 1 (a corrupted test event). Two independent pipelines agree.
- **Fixes:** a `kafka-init` service creates the topic before Spark subscribes; Kafka advertises 127.0.0.1 (Windows IPv6 issue); the event-time panel became a per-day bar chart; the map panel was replaced by alerts-by-state; poor-quality sites use a documented real-time rule (≥ 5 results, ≥ 30%).

## 2026-11-20: Step 9 OLAP run + demo script
- **What:** Merged the cloud session's `08_olap_dashboard/` (16 OLAP queries, Power BI views and build guide, findings template) and ran `olap_runner.py --views` on the batch DW. All 16 queries (roll-up, drill-down, slice, dice, pivot, CUBE, GROUPING SETS, ROLLUP) produced tables and charts; the `bi` views for Power BI were created.
- **Example result:** roll-up to region gives Territory 24.3%, South 16.4%, Northeast 9.1%, Midwest 4.2%, West 3.5% exceedance (matches the EDA).
- **Demo:** `docs/DEMO_SCRIPT.md`: start commands, what to show and say per step, and likely viva questions with answers.
- **Not done:** the Power BI .pbix (to be built by the team with `POWERBI_BUILD_GUIDE.md`), OLAP interpretation text in `OLAP_OPERATIONS.md`, the Citus distributed DW (the teammate's version is used), and a written architecture evaluation folder (summary table in the demo script).

## 2026-11-30: AquaStream web dashboard (`11_web_dashboard/`)
- **What:** A React + Vite single-page site for presenting the project, ready for free Vercel hosting. Water theme (animated waves, light rays, bubbles, page darkens with depth), 8 sections: hero, problem gauges, pipeline, parameter explorer, US site map, batch + live-replay warehouses, cleaning (DT vs NB), mining.
- **Data:** `scripts/build_data.py` writes ~0.9 MB of JSON from the result tables and the analytical mart (same numbers as the notebooks: 3,772,033 ready rows, 7.76% exceedance, 2.59% high-risk; tree confusion matrix 151,252 / 50,661 / 785 / 8,657).
- **Checked:** production build passes (226 KB gzip); every section viewed in the browser at desktop and phone width; no console errors during the live replay.
- **Fixes:** animations no longer hide content if they don't run; the alert feed duplicated items (state updater with side effects) → position kept in a ref; sideways scroll on phones from gauge wave paths → `overflow-x: clip`.

## 2026-12-01: 7-slide presentation deck (`ppt/aquastream_deck/`)
- **What:** A short presentation deck (cover, problem, method, two warehouses, findings, mining, answer) in the same deep-ocean look as the web dashboard, with speaker notes on every slide. It lives as a claude.ai Slides deck (exports to .pptx/PDF); the slide sources are in `ppt/aquastream_deck/project/`.
- **Numbers used:** all from the result tables (7.76% exceedance, 2.59% high-risk, DO 18.2%, South 16.4%, DO summer 25.9% vs winter 7.7%, GB R² 0.64, tree recall 91.7%, top rule lift 5.5, stream 9,000/min with a 3.97 s median).
- **Checked:** every slide rendered at 1920×1080; fonts load, no text overflow. Fixed: the pipeline grid crowded the footer (shorter card titles); the closing slide was top-heavy (content centred).
- **To fill:** `[Team members]` (slide 1) and `[Vercel link]` (slide 7).

## 2026-12-01 (later): Deck expanded to 13 slides, one per folder
- **What:** Added slides for profiling, curation, EDA, feature selection, the dimensional model (fact-constellation diagram), the batch DW (load steps + query-time bars) and the real-time DW (5-stage flow + KPIs); the old combined "warehouses" slide was split into the batch and real-time slides. Each slide footer names its folder; page numbers now run to 13. Slide 13 shows the live dashboard link.
- **Checked:** all 13 slides rendered at 1920×1080; no overflow, all content above the footer. Fixed: the dimensional-model title wrapped and squeezed the diagram (shorter title, diagram no longer shrinks).
- **Not covered:** `06_dw_distributed/` is empty on this machine (the teammate's Citus part), so it has no slide; it is listed under "What's next".

## 2026-12-02: Submission package (code, PPT, report)
- **Code:** `submission/AquaStream_Code.zip` built with `git archive` from the committed repo (466 files, 22.6 MB): no data files, `node_modules` or secrets. The `submission/` folder is kept out of Git (local only).
- **PPT:** the 13-slide deck's cover now lists the group (Mohit Bankhele, Suraj Aglave, Sanskar Chandawar, Aditya Patil); export to `.pptx` from the deck's Share menu.
- **Report:** the team has its own report; a draft written here (`docs/PROJECT_REPORT.md`) is kept local, not committed.

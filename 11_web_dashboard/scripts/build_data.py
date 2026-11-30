"""
Builds the JSON files the web dashboard reads (11_web_dashboard/public/data/*.json).

Inputs (all produced earlier in this project):
  - result tables in 01_.., 02_.., 05_.., 07_.., 08_.., 09_.. folders
  - data/processed/wq_analytics_mart.parquet  (the analytical mart built FROM the batch warehouse)
  - data/reference/us-states.json             (state outlines for the map)

Run from the repository root:   python 11_web_dashboard/scripts/build_data.py
"""
import json, re, shutil
from pathlib import Path
import duckdb, pandas as pd

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '11_web_dashboard' / 'public' / 'data'; OUT.mkdir(parents=True, exist_ok=True)
MART = (ROOT / 'data' / 'processed' / 'wq_analytics_mart.parquet').as_posix()
T = lambda folder, name: pd.read_csv(ROOT / folder / 'tables' / f'{name}.csv')
con = duckdb.connect(); con.execute(f"CREATE VIEW mart AS SELECT * FROM '{MART}'")
q = lambda sql: con.execute(sql).df()


def save(name, obj):
    (OUT / f'{name}.json').write_text(json.dumps(obj, separators=(',', ':'), default=float), encoding='utf-8')
    print(f'{name}.json  {(OUT / f"{name}.json").stat().st_size / 1024:,.0f} KB')


# ---------- summary (headline numbers) ----------
rec = T('01_profiling_curation', 'C08_reconciliation').set_index(T('01_profiling_curation', 'C08_reconciliation').columns[0]).Rows
ov = q('''SELECT count(*) n, count(DISTINCT site_id) sites, count(DISTINCT organization) orgs, sum(exceedance_flag) exc, sum(high_risk_flag) hr,
                 count(DISTINCT state) states FROM mart''').iloc[0]
save('summary', {
    'raw_rows': 4958238, 'raw_sites': 50476, 'raw_orgs': 486, 'period': 'Jan 2024 – Dec 2025',
    'ready_rows': int(ov.n), 'ready_pct': round(ov.n / 4958238 * 100, 1), 'deleted_rows': 0,
    'ready_sites': int(ov.sites), 'ready_orgs': int(ov.orgs), 'states': int(ov.states),
    'exceedances': int(ov.exc), 'exceedance_pct': round(ov.exc / ov.n * 100, 2),
    'high_risk': int(ov.hr), 'high_risk_pct': round(ov.hr / ov.n * 100, 2),
    'source': 'Water Quality Portal (USGS, U.S. EPA, National Water Quality Monitoring Council)'})

# ---------- parameters ----------
TH = {'Temperature': ('°C', '> 28 °C', '> 32 °C', 'Project threshold'),
      'Dissolved oxygen': ('mg/L', '< 5 mg/L', '< 2 mg/L', 'EPA aquatic-life criteria'),
      'pH': ('pH', '< 6.5 or > 9', '< 6 or > 9.5', 'EPA criterion'),
      'Turbidity': ('NTU', '> 25 NTU', '> 100 NTU', 'Project threshold'),
      'Conductivity': ('µS/cm', '> 1,500 µS/cm', '> 3,000 µS/cm', 'Project threshold'),
      'Nitrate': ('mg/L as N', '> 10 mg/L', '> 20 mg/L', 'EPA drinking-water limit')}
p = q('''SELECT parameter, count(*) results, count(DISTINCT site_id) sites, avg(exceedance_flag)*100 exc, avg(high_risk_flag)*100 hr,
                median(result_value) med, quantile_cont(result_value, 0.25) q1, quantile_cont(result_value, 0.75) q3 FROM mart GROUP BY 1''')
s = q('''SELECT parameter, season, avg(exceedance_flag)*100 exc, median(result_value) med, count(*) n FROM mart GROUP BY ALL''')
params = []
for r in p.sort_values('exc', ascending=False).itertuples():
    unit, exc_rule, hr_rule, src = TH[r.parameter]
    seas = {x.season: {'exc': round(x.exc, 2), 'median': round(x.med, 3), 'n': int(x.n)} for x in s[s.parameter == r.parameter].itertuples()}
    params.append({'name': r.parameter, 'unit': unit, 'results': int(r.results), 'sites': int(r.sites), 'exc': round(r.exc, 2), 'hr': round(r.hr, 2),
                   'median': round(r.med, 3), 'q1': round(r.q1, 3), 'q3': round(r.q3, 3), 'exc_rule': exc_rule, 'hr_rule': hr_rule,
                   'threshold_source': src, 'seasons': seas})
save('parameters', params)

# ---------- monthly by parameter (+ all) ----------
m = q('''SELECT year_month AS m, parameter, count(*) n, avg(exceedance_flag)*100 exc, median(result_value) med, count(DISTINCT site_id) sites
         FROM mart GROUP BY ALL ORDER BY m''')
ma = q('''SELECT year_month AS m, 'All' AS parameter, count(*) n, avg(exceedance_flag)*100 exc, NULL AS med, count(DISTINCT site_id) sites
          FROM mart GROUP BY 1 ORDER BY m''')
mm = pd.concat([ma, m])
save('monthly', [{'m': r.m, 'p': r.parameter, 'n': int(r.n), 'exc': round(r.exc, 2), 'med': None if pd.isna(r.med) else round(r.med, 3), 'sites': int(r.sites)}
                 for r in mm.itertuples()])

# ---------- regions by parameter ----------
rg = q('''SELECT region, parameter, count(*) n, avg(exceedance_flag)*100 exc, count(DISTINCT site_id) sites FROM mart
          WHERE region <> 'Unknown' GROUP BY ALL''')
ra = q('''SELECT region, 'All' AS parameter, count(*) n, avg(exceedance_flag)*100 exc, count(DISTINCT site_id) sites FROM mart
          WHERE region <> 'Unknown' GROUP BY 1''')
save('regions', [{'region': r.region, 'p': r.parameter, 'n': int(r.n), 'exc': round(r.exc, 2), 'sites': int(r.sites)} for r in pd.concat([ra, rg]).itertuples()])

# ---------- states (all parameters) ----------
st = q('''SELECT state, region, count(*) n, avg(exceedance_flag)*100 exc, count(DISTINCT site_id) sites FROM mart
          WHERE state NOT IN ('Unknown', 'Other territory') GROUP BY ALL ORDER BY n DESC''')
save('states', [{'state': r.state, 'region': r.region, 'n': int(r.n), 'exc': round(r.exc, 2), 'sites': int(r.sites)} for r in st.itertuples()])

# ---------- sites for the map (>= 30 results, compact arrays) ----------
sites = q('''SELECT round(any_value(longitude), 3) lon, round(any_value(latitude), 3) lat, count(*) n, round(avg(exceedance_flag)*100, 1) exc
             FROM mart WHERE latitude IS NOT NULL GROUP BY site_id HAVING count(*) >= 30''')
save('sites', {'fields': ['lon', 'lat', 'n', 'exc'], 'rows': sites[['lon', 'lat', 'n', 'exc']].values.tolist()})
shutil.copy(ROOT / 'data' / 'reference' / 'us-states.json', OUT / 'us-states.json')

# ---------- pipeline / cleaning ----------
imp = T('01_profiling_curation', 'C11_imputation_comparison')
dec = T('01_profiling_curation', 'C11_imputation_decisions')
units = T('01_profiling_curation', 'C03_unit_status')
excl = T('01_profiling_curation', 'C08_exclusion_reasons')
save('cleaning', {
    'imputation': [{'field': r.Field, 'test': 'seen' if r.Test.startswith('Random') else 'unseen', 'method': r.Method,
                    'acc': round(r.Accuracy * 100, 1), 'f1': round(r._5, 3)} for r in imp.itertuples()],
    'decisions': [{'field': r.Field, 'group': r._2, 'rows': int(r.Rows), 'model': r._4, 'acc': round(r.Accuracy * 100, 1),
                   'gain': round(r._6 * 100, 1), 'decision': r.Decision} for r in dec.itertuples()],
    'exclusions': [{'reason': r.reason.replace('✔ ', ''), 'rows': int(r.rows)} for r in excl.itertuples()],
    'fahrenheit_converted': int(units.set_index('param').loc['Temperature', 'Converted']),
    'mislabelled_corrected': int(units.set_index('param').loc['Temperature', 'Corrected (°F labelled °C)'])})

# ---------- warehouses ----------
log = T('05_dw_batch', 'B05_etl_load_log').set_index('load_mode')
val = T('05_dw_batch', 'B06_validation_after_incremental')
qt = T('05_dw_batch', 'B07_query_times')
size = T('05_dw_batch', 'B08_table_sizes')
g1 = T('07_dw_realtime', 'G01_run_summary').set_index(T('07_dw_realtime', 'G01_run_summary').columns[0]).Value
lat = T('07_dw_realtime', 'G01_latency').iloc[0]
rej = T('07_dw_realtime', 'G01_rejected_by_reason')
alerts = T('07_dw_realtime', 'G03_kpi8_alerts')
cmp_ = T('07_dw_realtime', 'G05_batch_vs_realtime')
olap = T('08_olap_dashboard', 'O00_query_times')
save('warehouses', {
    'batch': {'initial_rows': int(log.loc['initial', 'fact_rows_inserted']), 'initial_secs': float(log.loc['initial', 'seconds']),
              'incr_rows': int(log.loc['incremental', 'fact_rows_inserted']), 'incr_secs': float(log.loc['incremental', 'seconds']),
              'incr_new_sites': int(log.loc['incremental', 'new_locations']), 'monthly_rows': int(log.loc['incremental', 'monthly_rows']),
              'checks': [{'check': r.Check, 'status': r.Status} for r in val.itertuples()],
              'queries': [{'q': r.Query, 'ms': float(r._3)} for r in qt.itertuples()],
              'sizes': [{'table': r.table_name, 'size': r.total_size} for r in size.itertuples()]},
    'realtime': {'valid': int(g1['valid_events']), 'rejected': int(g1['rejected_events']), 'exceedances': int(g1['exceedances']),
                 'high_risk': int(g1['high_risk']), 'sites': int(g1['sites']), 'lat_p50': float(lat.p50_s), 'lat_p90': float(lat.p90_s),
                 'lat_p99': float(lat.p99_s), 'rate_per_min': 9000,
                 'rejected_by_reason': [{'reason': r.reason, 'n': int(r.events)} for r in rej.itertuples()],
                 'alerts': [{'param': r.characteristic, 'level': r.alert_level, 'n': int(r.alerts)} for r in alerts.itertuples()],
                 'vs_batch': [{'measure': r._1, 'batch': float(r._2), 'realtime': float(r._3)} for r in cmp_.itertuples()]},
    'olap': [{'id': r.Query, 'op': r.Operation, 'question': r._3} for r in olap.itertuples()]})

# ---------- mining ----------
reg = T('09_mining', 'R01_model_comparison')
dm = T('09_mining', 'D03_test_metrics').set_index(T('09_mining', 'D03_test_metrics').columns[0])
fi = T('09_mining', 'D04_feature_importance')
rules = T('09_mining', 'A04_ten_rules')
nb = json.loads((ROOT / '09_mining' / '02_decision_tree.ipynb').read_text(encoding='utf-8'))
cm = None
for c in nb['cells']:
    for o in c.get('outputs', []):
        t = ''.join(o.get('text', ''))
        if 'true: HIGH-RISK' in t:
            nums = [int(x) for x in re.findall(r'(\d+)\s', t.replace(',', ''))]
            cm = {'tn': nums[0], 'fp': nums[1], 'fn': nums[2], 'tp': nums[3]}
save('mining', {
    'regression': [{'model': r.Model, 'train_r2': round(r._2, 3), 'test_r2': round(r._3, 3), 'rmse': round(r._6, 3), 'mae': round(r._4, 3)} for r in reg.itertuples()],
    'tree': {k: round(float(dm.loc[k, 'Decision tree']), 4) for k in dm.index}, 'tree_baseline_accuracy': round(float(dm.loc['Accuracy'].iloc[1]), 4),
    'confusion': cm, 'leaves': 275, 'leaves_unpruned': 1821,
    'importance': [{'feature': r[0], 'imp': round(r[1], 4)} for r in fi.itertuples(index=False)],
    'rules': [{'id': r[0], 'if': r[1], 'then': r[2], 'support': round(r[3], 4), 'confidence': round(r[4], 4), 'lift': round(r[5], 3)} for r in rules.itertuples(index=False)]})

# ---------- live replay sample (December 2025, in time order) ----------
ev = q('''SELECT strftime(sample_date, '%Y-%m-%d') d, coalesce(sample_hour, 12) h, site_id, state, parameter p, round(result_value, 3) v, unit u,
                 exceedance_flag e, high_risk_flag r
          FROM mart WHERE sample_date >= DATE '2025-12-01' ORDER BY sample_date, sample_hour, result_key''')
ev = ev.iloc[::6].reset_index(drop=True)          # every 6th event keeps the order and the mix, at a browser-friendly size
save('stream', {'fields': list(ev.columns), 'rows': ev.values.tolist(), 'note': 'Every 6th December 2025 result from the analytical mart, in time order'})

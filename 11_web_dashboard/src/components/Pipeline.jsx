import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Section } from './ui.jsx';
import { fmt } from '../lib/data.js';

export default function Pipeline({ s, cleaning, wh, mining }) {
  const steps = [
    { key: 'raw', name: 'Raw data', icon: '◎', status: 'done', what: 'U.S. Water Quality Portal export: one row per measurement.',
      facts: [[fmt.short(s.raw_rows), 'measurements'], [fmt.int(s.raw_sites), 'sites'], [fmt.int(s.raw_orgs), 'organizations']] },
    { key: 'profile', name: 'Profiling', icon: '⌕', status: 'done', what: 'Measured every problem before fixing anything: units, gaps, duplicates, impossible values.',
      facts: [['31%', 'temperatures in °F'], ['18.6%', 'rows were daily summaries'], ['0', 'exact duplicates']] },
    { key: 'clean', name: 'Cleaning', icon: '✦', status: 'done', what: 'Standardised units, flagged quality issues, filled missing labels with a Decision Tree where it proved accurate.',
      facts: [[fmt.short(cleaning.fahrenheit_converted), '°F → °C converted'], [fmt.short(s.ready_rows), 'analysis-ready'], ['0', 'rows deleted']] },
    { key: 'batch', name: 'Batch warehouse', icon: '▦', status: 'done', what: 'PostgreSQL fact constellation: one row per result + a site × parameter × month summary.',
      facts: [[fmt.short(wh.batch.initial_rows + wh.batch.incr_rows), 'facts'], [`${wh.batch.incr_secs.toFixed(0)} s`, 'incremental month'], [`${wh.batch.checks.filter((c) => c.status === 'PASS').length}/${wh.batch.checks.length}`, 'checks passed']] },
    { key: 'stream', name: 'Real-time', icon: '≋', status: 'done', what: 'Kafka → Spark Streaming → ClickHouse → Grafana. A replay simulation of December 2025.',
      facts: [[fmt.int(wh.realtime.rate_per_min), 'events / min'], [`${wh.realtime.lat_p50.toFixed(1)} s`, 'median delay'], [`${wh.realtime.rejected}/${wh.realtime.rejected}`, 'bad events caught']] },
    { key: 'olap', name: 'OLAP', icon: '◫', status: 'partial', what: 'Roll-up, drill-down, slice, dice, pivot, CUBE and GROUPING SETS on the warehouse. Power BI file still to build.',
      facts: [[String(wh.olap.length), 'OLAP queries'], ['8', 'operation types'], ['bi.*', 'views for Power BI']] },
    { key: 'mine', name: 'Mining', icon: '◇', status: 'done', what: 'Regression, decision tree and association rules, all reading the mart built from the warehouse.',
      facts: [[mining.regression.reduce((a, b) => Math.max(a, b.test_r2), 0).toFixed(2), 'best R² (DO)'], [fmt.pct(mining.tree.Recall * 100), 'high-risk recall'], [`${mining.rules[0].lift.toFixed(1)}×`, 'top rule lift']] },
  ];
  const [open, setOpen] = useState('batch');
  const cur = steps.find((x) => x.key === open);
  return (
    <Section id="pipeline" eyebrow="How we built it" title="From raw measurements to answers"
      intro="Every stage feeds the next. Models read only from the warehouse, never from the raw file. Tap a stage.">
      <div className="pipe">
        <div className="pipe-line" aria-hidden="true"><span className="drop" /></div>
        {steps.map((st, i) => (
          <button key={st.key} className={`pipe-step ${open === st.key ? 'active' : ''} ${st.status}`} onClick={() => setOpen(st.key)} aria-pressed={open === st.key}>
            <span className="pipe-icon">{st.icon}</span>
            <span className="pipe-n">{String(i + 1).padStart(2, '0')}</span>
            <span className="pipe-name">{st.name}</span>
            <span className={`chip ${st.status}`}>{st.status === 'done' ? 'Done' : 'Partly done'}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={cur.key} className="card pipe-detail" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
          <h3>{cur.name}</h3>
          <p>{cur.what}</p>
          <div className="pipe-facts">{cur.facts.map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div>
        </motion.div>
      </AnimatePresence>
    </Section>
  );
}

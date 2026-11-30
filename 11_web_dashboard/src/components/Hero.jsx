import { motion } from 'framer-motion';
import { CountUp } from './ui.jsx';
import { fmt } from '../lib/data.js';

export default function Hero({ s }) {
  const stats = [
    { v: s.raw_rows, label: 'measurements analysed', f: fmt.short },
    { v: s.raw_sites, label: 'monitoring sites', f: fmt.int },
    { v: s.states, label: 'states & territories', f: fmt.int },
    { v: s.exceedances, label: 'results past a safety limit', f: fmt.int },
  ];
  return (
    <header className="hero" id="top">
      <motion.div className="hero-inner" initial={{ y: 30 }} animate={{ y: 0 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}>
        <span className="eyebrow">AquaStream · Data Warehousing, OLAP &amp; Data Mining · TY B.Tech</span>
        <h1>Is America's water <em>safe</em>?</h1>
        <p className="lead">
          We followed <b>{fmt.short(s.raw_rows)}</b> water measurements from <b>{fmt.int(s.raw_sites)}</b> U.S. monitoring sites ({s.period}) through
          cleaning, a data warehouse, a real-time alert stream and prediction models, to answer one question: <b>where, when and how often does the water break its safety limits?</b>
        </p>
        <div className="hero-stats">
          {stats.map((x) => (
            <div key={x.label} className="hero-stat"><CountUp value={x.v} format={x.f} /><span>{x.label}</span></div>
          ))}
        </div>
        <div className="hero-answer">
          <span className="answer-dot" />
          <p><b>Short answer:</b> mostly yes, but not everywhere and not all year. <b>{fmt.pct(s.exceedance_pct)}</b> of results break a limit and <b>{fmt.pct(s.high_risk_pct)}</b> are high-risk, concentrated in <b>low oxygen in summer</b> and the <b>South</b>.</p>
        </div>
        <a className="scroll-cue" href="#problem">Dive in <span aria-hidden="true">↓</span></a>
      </motion.div>
    </header>
  );
}

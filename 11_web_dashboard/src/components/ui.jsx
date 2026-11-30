import { useEffect, useRef, useState } from 'react';
import { motion, useInView, animate } from 'framer-motion';

/** Number that counts up the first time it scrolls into view. */
export function CountUp({ value, format = (v) => Math.round(v).toLocaleString('en-US'), duration = 1.6 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(value); return; }
    const c = animate(0, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setShown });
    return () => c.stop();
  }, [inView, value, duration]);
  return <span ref={ref} className="num">{format(inView ? shown : 0)}</span>;
}

/** Section wrapper with a gentle rise-in. Content is visible even without JS animation. */
export function Section({ id, eyebrow, title, intro, children }) {
  return (
    <section id={id} className="section">
      <motion.header className="section-head" initial={{ y: 24 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {intro && <p className="intro">{intro}</p>}
      </motion.header>
      {children}
    </section>
  );
}

export function Card({ className = '', children, ...rest }) {
  return (
    <motion.div className={`card ${className}`} initial={{ y: 18 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} {...rest}>
      {children}
    </motion.div>
  );
}

/** A glass vessel filled with animated water to `pct` of its height (0–max). */
export function WaterGauge({ pct, max = 30, color = '#3ec6e0', label, sub, active, onClick }) {
  const level = Math.min(1, pct / max);
  const id = useRef(`g${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <button className={`gauge ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={active} aria-label={`${label}: ${pct.toFixed(1)} percent of results exceed the safety limit`}>
      <svg viewBox="0 0 120 120" role="img" aria-hidden="true">
        <defs>
          <clipPath id={id}><circle cx="60" cy="60" r="50" /></clipPath>
        </defs>
        <circle cx="60" cy="60" r="54" className="gauge-ring" />
        <g clipPath={`url(#${id})`}>
          <rect x="0" y="0" width="120" height="120" className="gauge-glass" />
          <g transform={`translate(0, ${110 - level * 100})`}>
            <path className="gauge-wave" d="M-120 0 Q-105 -7 -90 0 T-60 0 T-30 0 T0 0 T30 0 T60 0 T90 0 T120 0 T150 0 T180 0 T210 0 T240 0 V140 H-120 Z" style={{ fill: color }} />
          </g>
        </g>
        <text x="60" y="58" textAnchor="middle" className="gauge-val">{pct.toFixed(1)}%</text>
        <text x="60" y="76" textAnchor="middle" className="gauge-sub">exceed</text>
      </svg>
      <span className="gauge-label">{label}</span>
      {sub && <span className="gauge-meta">{sub}</span>}
    </button>
  );
}

export function Pill({ active, onClick, color, children }) {
  return (
    <button className={`pill ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={active} style={color ? { '--pill': color } : undefined}>
      {color && <i style={{ background: color }} />}{children}
    </button>
  );
}

export const ChartTip = ({ active, payload, label, render }) => {
  if (!active || !payload || !payload.length) return null;
  return <div className="chart-tip">{render ? render(payload, label) : payload.map((p) => <div key={p.dataKey}>{p.name}: <b>{p.value}</b></div>)}</div>;
};

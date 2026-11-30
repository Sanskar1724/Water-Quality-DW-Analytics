import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, BarChart, Bar, Cell, Tooltip } from 'recharts';
import { Section, Card, CountUp, ChartTip } from './ui.jsx';
import { PARAM_COLORS, fmt } from '../lib/data.js';

const AX = { stroke: 'rgba(200,235,255,0.25)', tick: { fill: 'rgba(214,240,255,0.7)', fontSize: 11 } };

function BatchCard({ b }) {
  const q = b.queries.map((x) => ({ ...x, name: x.q.replace(/^\w\d_/, '').replaceAll('_', ' ') }));
  return (
    <Card className="wh-card">
      <div className="wh-head"><span className="wh-icon">▦</span><div><h3>Batch warehouse</h3><span className="muted">PostgreSQL · fact constellation · Docker</span></div></div>
      <div className="mini-stats">
        <div><CountUp value={b.initial_rows + b.incr_rows} format={fmt.short} /><span>facts loaded</span></div>
        <div><CountUp value={b.incr_rows} format={fmt.int} /><span>rows added in the December incremental load</span></div>
        <div><span className="num">{b.incr_secs.toFixed(1)} s</span><span>to add them, no rebuild</span></div>
        <div><CountUp value={b.incr_new_sites} /><span>new sites added on the fly</span></div>
      </div>
      <h4>Validation after loading</h4>
      <ul className="checks">
        {b.checks.map((c, i) => (
          <motion.li key={c.check} initial={{ x: -8 }} whileInView={{ x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
            <span className={c.status === 'PASS' ? 'ok' : 'bad'}>{c.status === 'PASS' ? '✓' : '✗'}</span>{c.check}
          </motion.li>
        ))}
      </ul>
      <h4>Query time on 3.77M facts (median of 3)</h4>
      <div className="chart" style={{ height: 220 }}>
        <ResponsiveContainer>
          <BarChart data={q} layout="vertical" margin={{ left: 0, right: 40, top: 0, bottom: 0 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={150} {...AX} />
            <Tooltip content={<ChartTip render={(p) => <><b>{p[0].payload.name}</b><div>{fmt.int(p[0].payload.ms)} ms</div></>} />} cursor={{ fill: 'rgba(127,216,255,0.06)' }} />
            <Bar dataKey="ms" radius={[0, 5, 5, 0]} barSize={14}>{q.map((x) => <Cell key={x.q} fill={x.q.startsWith('M1') ? '#5fd39a' : '#3ec6e0'} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="muted">The green bar is the same monthly trend read from the pre-aggregated monthly fact: about 30× faster than the detail fact.</p>
    </Card>
  );
}

/** Replays a sample of the real December 2025 events in the browser, like the Kafka → Spark → ClickHouse → Grafana run. */
function LiveReplay({ stream, rt }) {
  const rows = stream.rows; const F = Object.fromEntries(stream.fields.map((f, i) => [f, i]));
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(40);
  const [feed, setFeed] = useState([]);
  const [tp, setTp] = useState([]);
  const acc = useRef({ e: 0, r: 0, byP: {}, tick: 0 });
  const pos = useRef(0); // current row; kept in a ref so each tick runs exactly once
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const cur = pos.current;
      const next = Math.min(rows.length, cur + speed);
      const a = acc.current; const newAlerts = [];
      for (let k = cur; k < next; k++) {
        const r = rows[k];
        a.e += r[F.e]; a.r += r[F.r]; a.byP[r[F.p]] = (a.byP[r[F.p]] || 0) + 1;
        if (r[F.r]) newAlerts.push({ k, d: r[F.d], site: r[F.site_id], state: r[F.state], p: r[F.p], v: r[F.v], u: r[F.u] });
      }
      a.tick += 1; pos.current = next;
      setTp((t) => [...t.slice(-39), { t: a.tick, n: (next - cur) * 6 * 2 }]);
      if (newAlerts.length) setFeed((f) => [...newAlerts.reverse(), ...f].slice(0, 6));
      setI(next);
      if (next >= rows.length) setPlaying(false);
    }, 500);
    return () => clearInterval(id);
  }, [playing, speed, rows, F.e, F.r, F.p, F.d, F.site_id, F.state, F.v, F.u]);
  const reset = () => { setPlaying(false); pos.current = 0; setI(0); setFeed([]); setTp([]); acc.current = { e: 0, r: 0, byP: {}, tick: 0 }; };
  const a = acc.current;
  const cov = Object.entries(a.byP).map(([p, n]) => ({ p, n })).sort((x, y) => y.n - x.n);
  const clock = i > 0 ? `${rows[Math.min(i, rows.length) - 1][F.d]} · ${String(rows[Math.min(i, rows.length) - 1][F.h]).padStart(2, '0')}:00` : '—';
  return (
    <Card className="wh-card live">
      <div className="wh-head"><span className="wh-icon pulse">≋</span><div><h3>Real-time warehouse — live replay</h3><span className="muted">Kafka → Spark Streaming → ClickHouse → Grafana · simulation of December 2025</span></div></div>
      <div className="live-controls">
        <button className="btn primary" onClick={() => (i >= rows.length ? (reset(), setPlaying(true)) : setPlaying((p) => !p))}>{playing ? 'Pause' : i >= rows.length ? 'Replay' : i ? 'Resume' : '▶ Start the stream'}</button>
        <button className="btn" onClick={reset} disabled={!i}>Reset</button>
        <label className="speed">Speed
          <select value={speed} onChange={(e) => setSpeed(+e.target.value)}><option value={15}>Slow</option><option value={40}>Normal</option><option value={120}>Fast</option></select>
        </label>
        <span className="clock">Sample clock <b>{clock}</b></span>
      </div>
      <div className="progress"><span style={{ width: `${(i / rows.length) * 100}%` }} /></div>
      <div className="mini-stats four">
        <div><span className="num">{fmt.int(i * 6)}</span><span>results received*</span></div>
        <div><span className="num warn">{fmt.int(a.e * 6)}</span><span>exceedances*</span></div>
        <div><span className="num bad">{fmt.int(a.r * 6)}</span><span>high-risk alerts*</span></div>
        <div><span className="num">{rt.lat_p50.toFixed(1)} s</span><span>median delay (real run)</span></div>
      </div>
      <div className="live-grid">
        <div>
          <h4>Results per minute</h4>
          <div className="chart" style={{ height: 120 }}>
            <ResponsiveContainer>
              <AreaChart data={tp} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <defs><linearGradient id="tpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3ec6e0" stopOpacity={0.6} /><stop offset="100%" stopColor="#3ec6e0" stopOpacity={0} /></linearGradient></defs>
                <XAxis dataKey="t" hide /><YAxis hide domain={[0, 'dataMax']} />
                <Area type="linear" dataKey="n" stroke="#3ec6e0" fill="url(#tpg)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <h4>Parameter coverage</h4>
          <ul className="cov">{cov.map((c) => <li key={c.p}><span>{c.p}</span><span className="bar" style={{ '--w': `${(c.n / (cov[0]?.n || 1)) * 100}%`, '--c': PARAM_COLORS[c.p] }} /><b>{fmt.int(c.n * 6)}</b></li>)}</ul>
        </div>
        <div>
          <h4>High-risk alerts</h4>
          <ul className="feed">
            <AnimatePresence initial={false}>
              {feed.map((f) => (
                <motion.li key={f.k} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                  <span className="dot" style={{ background: PARAM_COLORS[f.p] }} />
                  <div><b>{f.p} {f.v} {f.u}</b><span>{f.state} · {f.site.slice(0, 24)} · {f.d}</span></div>
                </motion.li>
              ))}
            </AnimatePresence>
            {!feed.length && <li className="empty">Start the stream to see alerts arrive.</li>}
          </ul>
        </div>
      </div>
      <p className="muted">*The browser replays every 6th December event and scales counts ×6. The real run streamed {fmt.int(rt.valid)} valid events at ~{fmt.int(rt.rate_per_min)}/min, rejected all {rt.rejected} injected bad events, and matched the batch warehouse ({fmt.int(rt.high_risk)} high-risk results in both).</p>
    </Card>
  );
}

export default function Warehouses({ wh, stream }) {
  return (
    <Section id="warehouses" eyebrow="Two working warehouses" title="Monthly history and second-by-second alerts"
      intro="The batch warehouse serves reporting and mining. The streaming warehouse turns each new measurement into an alert within seconds.">
      <div className="grid-2 wh">
        <BatchCard b={wh.batch} />
        <LiveReplay stream={stream} rt={wh.realtime} />
      </div>
    </Section>
  );
}

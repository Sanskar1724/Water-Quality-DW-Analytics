import { useEffect, useMemo, useRef, useState } from 'react';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { quadtree } from 'd3-quadtree';
import { scaleSequential } from 'd3-scale';
import { interpolateRgb } from 'd3-interpolate';
import { Section, Card } from './ui.jsx';
import { fmt } from '../lib/data.js';

// clean water → problem water
const color = scaleSequential([0, 50], (t) => (t < 0.5 ? interpolateRgb('#3ec6e0', '#f2c94c')(t * 2) : interpolateRgb('#f2c94c', '#ff5a5f')((t - 0.5) * 2))).clamp(true);

export default function MapSection({ sites, usStates, states }) {
  const wrap = useRef(null), canvas = useRef(null);
  const [width, setWidth] = useState(900);
  const [hover, setHover] = useState(null);
  const [minExc, setMinExc] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(300, e.contentRect.width)));
    ro.observe(wrap.current); return () => ro.disconnect();
  }, []);
  const height = Math.round(width * 0.6);
  const { projection, path } = useMemo(() => {
    const p = geoAlbersUsa().fitSize([width, height], usStates);
    return { projection: p, path: geoPath(p) };
  }, [width, height, usStates]);
  const pts = useMemo(() => sites.rows.map(([lon, lat, n, exc]) => { const xy = projection([lon, lat]); return xy ? { x: xy[0], y: xy[1], n, exc } : null; }).filter(Boolean), [sites, projection]);
  const shown = useMemo(() => pts.filter((p) => p.exc >= minExc), [pts, minExc]);
  const tree = useMemo(() => quadtree().x((d) => d.x).y((d) => d.y).addAll(shown), [shown]);
  useEffect(() => {
    const c = canvas.current, dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = width * dpr; c.height = height * dpr; c.style.width = width + 'px'; c.style.height = height + 'px';
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
    const sorted = [...shown].sort((a, b) => a.exc - b.exc);     // worst sites drawn on top
    for (const p of sorted) {
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(5, 1.2 + Math.sqrt(p.n) / 14), 0, Math.PI * 2);
      ctx.fillStyle = color(p.exc); ctx.globalAlpha = 0.75; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [shown, width, height]);
  const onMove = (e) => {
    const b = canvas.current.getBoundingClientRect();
    const d = tree.find(e.clientX - b.left, e.clientY - b.top, 12);
    setHover(d ? { ...d, sx: e.clientX - b.left, sy: e.clientY - b.top } : null);
  };
  const worst = states.filter((s) => s.n >= 20000).sort((a, b) => b.exc - a.exc).slice(0, 6);
  return (
    <Section id="map" eyebrow="Where" title="Every monitored site, coloured by how often it fails"
      intro={`${fmt.int(sites.rows.length)} sites with at least 30 results. Blue = rarely exceeds, red = exceeds often. Hover a dot.`}>
      <Card className="wide map-card">
        <div className="map-controls">
          <label htmlFor="minexc">Show sites that exceed at least <b>{minExc}%</b> of the time</label>
          <input id="minexc" type="range" min="0" max="80" step="5" value={minExc} onChange={(e) => setMinExc(+e.target.value)} />
          <span className="muted">{fmt.int(shown.length)} sites shown</span>
        </div>
        <div className="map" ref={wrap} style={{ height }}>
          <svg width={width} height={height} className="map-states" role="img" aria-label="Map of U.S. monitoring sites coloured by exceedance rate">
            {usStates.features.map((f) => <path key={f.properties.name} d={path(f)} />)}
          </svg>
          <canvas ref={canvas} onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
          {hover && <div className="map-tip" style={{ left: Math.min(hover.sx + 14, width - 180), top: Math.max(0, hover.sy - 44) }}><b>{fmt.pct(hover.exc)}</b> of {fmt.int(hover.n)} results exceed</div>}
        </div>
        <div className="map-legend"><span>0%</span><i /><span>50%+ of results exceed</span></div>
      </Card>
      <div className="state-list">
        <h3>States with the highest exceedance rate <span className="muted">(20,000+ results)</span></h3>
        <ol>{worst.map((s) => <li key={s.state}><span>{s.state}</span><span className="bar" style={{ '--w': `${(s.exc / worst[0].exc) * 100}%`, '--c': color(s.exc * 2) }} /><b>{fmt.pct(s.exc)}</b></li>)}</ol>
      </div>
    </Section>
  );
}

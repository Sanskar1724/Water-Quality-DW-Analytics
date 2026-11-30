import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Cell, LabelList, RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';
import { Section, Card, Pill, ChartTip } from './ui.jsx';
import { PARAM_COLORS, fmt } from '../lib/data.js';

const AX = { stroke: 'rgba(200,235,255,0.25)', tick: { fill: 'rgba(214,240,255,0.7)', fontSize: 12 } };

export default function Explorer({ params, monthly, regions, selected, onSelect }) {
  const names = ['All', ...params.map((p) => p.name)];
  const color = PARAM_COLORS[selected] || PARAM_COLORS.All;
  const mon = monthly.filter((d) => d.p === selected).map((d) => ({ ...d, label: fmt.month(d.m) }));
  const reg = regions.filter((d) => d.p === selected).sort((a, b) => b.exc - a.exc);
  const par = params.find((p) => p.name === selected);
  const seasons = par ? ['Winter', 'Spring', 'Summer', 'Autumn'].map((s) => ({ s, exc: par.seasons[s]?.exc ?? 0 })) : [];
  const peakMonth = mon.reduce((a, b) => (b.exc > (a?.exc ?? -1) ? b : a), null);
  return (
    <Section id="explore" eyebrow="Explore the warehouse" title="When and where does it go wrong?"
      intro="Pick a parameter. Every chart below is re-queried from the data warehouse results.">
      <div className="pills" role="group" aria-label="Parameter">
        {names.map((n) => <Pill key={n} active={n === selected} onClick={() => onSelect(n)} color={PARAM_COLORS[n]}>{n === 'All' ? 'All parameters' : n}</Pill>)}
      </div>
      <Card className="wide">
        <div className="card-head">
          <h3>Results per month and exceedance rate · {selected === 'All' ? 'all parameters' : selected}</h3>
          {peakMonth && <span className="badge">Peak {fmt.month(peakMonth.m)} · {fmt.pct(peakMonth.exc)}</span>}
        </div>
        <div className="chart" style={{ height: 320 }}>
          <ResponsiveContainer>
            <ComposedChart data={mon} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="rgba(200,235,255,0.08)" vertical={false} />
              <XAxis dataKey="label" {...AX} interval="preserveStartEnd" minTickGap={18} />
              <YAxis yAxisId="n" {...AX} tickFormatter={fmt.short} width={44} />
              <YAxis yAxisId="e" orientation="right" {...AX} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip content={<ChartTip render={(p) => { const d = p[0].payload; return <><b>{fmt.month(d.m)}</b><div>{fmt.int(d.n)} results · {fmt.int(d.sites)} sites</div><div>Exceedance <b>{fmt.pct(d.exc)}</b></div>{d.med != null && <div>Median {d.med}</div>}</>; }} />} cursor={{ fill: 'rgba(127,216,255,0.06)' }} />
              <Bar yAxisId="n" dataKey="n" name="Results" fill="rgba(127,216,255,0.22)" radius={[4, 4, 0, 0]} />
              <Line yAxisId="e" dataKey="exc" name="Exceedance %" stroke={color} strokeWidth={2.5} dot={{ r: 2.5, fill: color }} activeDot={{ r: 5 }} type="linear" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="muted">Bars: how much was measured. Line: how often it broke the limit. Volume peaks each May; problems peak in late summer. Late 2025 is still being uploaded to the Water Quality Portal.</p>
      </Card>
      <div className="grid-2">
        <Card>
          <h3>Exceedance rate by U.S. region</h3>
          <div className="chart" style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={reg} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 8 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="region" {...AX} width={84} />
                <Tooltip content={<ChartTip render={(p) => { const d = p[0].payload; return <><b>{d.region}</b><div>{fmt.pct(d.exc)} exceed</div><div>{fmt.int(d.n)} results · {fmt.int(d.sites)} sites</div></>; }} />} cursor={{ fill: 'rgba(127,216,255,0.06)' }} />
                <Bar dataKey="exc" radius={[0, 6, 6, 0]} barSize={22}>
                  {reg.map((d) => <Cell key={d.region} fill={color} fillOpacity={0.35 + 0.65 * (d.exc / Math.max(...reg.map((x) => x.exc), 1))} />)}
                  <LabelList dataKey="exc" position="right" formatter={(v) => fmt.pct(v)} fill="#e6fbff" fontSize={12} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="muted">Rolled up from site to Census region (OLAP roll-up). Territory is mostly Puerto Rico's warm tropical water.</p>
        </Card>
        <Card>
          <h3>{par ? `Seasonal pattern · ${par.name}` : 'Seasonal pattern'}</h3>
          {par ? (
            <div className="chart" style={{ height: 250 }}>
              <ResponsiveContainer>
                <RadialBarChart data={seasons} innerRadius="28%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={16}>
                  <PolarAngleAxis type="number" domain={[0, Math.max(30, ...seasons.map((x) => x.exc))]} tick={false} />
                  <RadialBar dataKey="exc" background={{ fill: 'rgba(200,235,255,0.06)' }} cornerRadius={8}>
                    {seasons.map((d) => <Cell key={d.s} fill={{ Winter: '#7fb8ff', Spring: '#5fd39a', Summer: '#ff8a65', Autumn: '#f2c94c' }[d.s]} />)}
                  </RadialBar>
                  <Tooltip content={<ChartTip render={(p) => <><b>{p[0].payload.s}</b><div>{fmt.pct(p[0].payload.exc)} exceed</div></>} />} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="empty">Choose one parameter above to see its seasons.</p>}
          {par && <div className="legend">{seasons.map((d) => <span key={d.s} style={{ '--c': { Winter: '#7fb8ff', Spring: '#5fd39a', Summer: '#ff8a65', Autumn: '#f2c94c' }[d.s] }}>{d.s} <b>{fmt.pct(d.exc)}</b></span>)}</div>}
        </Card>
      </div>
    </Section>
  );
}

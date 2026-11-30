import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend } from 'recharts';
import { Section, Card, Pill, ChartTip } from './ui.jsx';
import { fmt } from '../lib/data.js';

const AX = { stroke: 'rgba(200,235,255,0.25)', tick: { fill: 'rgba(214,240,255,0.7)', fontSize: 12 } };

export default function Cleaning({ c }) {
  const [test, setTest] = useState('unseen');
  const fields = [...new Set(c.imputation.map((d) => d.field))];
  const data = fields.map((f) => Object.fromEntries([['field', f], ...c.imputation.filter((d) => d.field === f && d.test === test).map((d) => [d.method, d.acc])]));
  const ex = c.exclusions.filter((e) => !e.reason.startsWith('Analysis-ready'));
  const ready = c.exclusions.find((e) => e.reason.startsWith('Analysis-ready'));
  const total = c.exclusions.reduce((a, b) => a + b.rows, 0);
  return (
    <Section id="cleaning" eyebrow="Data quality" title="Cleaning without throwing data away"
      intro="No row was deleted. Every excluded result keeps one documented reason, and missing labels were filled only where a model proved it beats a simple guess.">
      <div className="grid-2">
        <Card>
          <div className="card-head"><h3>Filling missing labels: Decision Tree vs Naive Bayes</h3></div>
          <div className="pills small">
            <Pill active={test === 'seen'} onClick={() => setTest('seen')}>Organizations seen in training</Pill>
            <Pill active={test === 'unseen'} onClick={() => setTest('unseen')}>Never-seen organizations</Pill>
          </div>
          <div className="chart" style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(200,235,255,0.08)" vertical={false} />
                <XAxis dataKey="field" {...AX} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} {...AX} width={44} />
                <ReferenceLine y={70} stroke="#f2c94c" strokeDasharray="5 4" label={{ value: '70% bar', fill: '#f2c94c', fontSize: 11, position: 'insideTopRight' }} />
                <Tooltip content={<ChartTip render={(p, l) => <><b>{l}</b>{p.map((x) => <div key={x.dataKey}>{x.dataKey}: <b>{fmt.pct(x.value)}</b></div>)}</>} />} cursor={{ fill: 'rgba(127,216,255,0.06)' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#cfefff' }} />
                <Bar dataKey="Mode" fill="rgba(200,235,255,0.35)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Decision Tree" fill="#3ec6e0" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Naive Bayes" fill="#c9a26b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="decisions">
            {c.decisions.map((d) => (
              <li key={d.field + d.group}><span className={`chip ${d.decision.startsWith('Impute') ? 'done' : 'partial'}`}>{d.decision.startsWith('Impute') ? 'Filled by tree' : 'Not Reported'}</span>
                <b>{d.field}</b> · {d.group}: {d.acc}% accurate, {d.gain >= 0 ? '+' : ''}{d.gain} pts vs simple guess</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3>Where the 4.96M rows went</h3>
          <div className="flow">
            <div className="flow-total"><b>{fmt.int(total)}</b><span>rows in, 0 deleted</span></div>
            <div className="flow-ready" style={{ '--w': `${(ready.rows / total) * 100}%` }}><b>{fmt.int(ready.rows)}</b><span>analysis-ready ({fmt.pct((ready.rows / total) * 100)})</span></div>
            <ul>{ex.map((e) => <li key={e.reason}><span>{e.reason}</span><span className="bar" style={{ '--w': `${Math.max(0.6, (e.rows / ex[0].rows) * 100)}%` }} /><b>{fmt.int(e.rows)}</b></li>)}</ul>
          </div>
          <p className="muted">The biggest "exclusion" is not bad data: daily summaries are a different grain and get their own place. {fmt.int(c.fahrenheit_converted)} temperatures were converted from °F, and {fmt.int(c.mislabelled_corrected)} "°C" values were really °F.</p>
        </Card>
      </div>
    </Section>
  );
}

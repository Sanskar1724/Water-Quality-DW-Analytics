import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, LabelList } from 'recharts';
import { Section, Card, ChartTip } from './ui.jsx';
import { fmt } from '../lib/data.js';

const AX = { stroke: 'rgba(200,235,255,0.25)', tick: { fill: 'rgba(214,240,255,0.7)', fontSize: 12 } };

function Ring({ value, label, color = '#3ec6e0', text }) {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="ring">
      <svg viewBox="0 0 84 84" role="img" aria-label={`${label}: ${text}`}>
        <circle cx="42" cy="42" r={r} className="ring-bg" />
        <circle cx="42" cy="42" r={r} stroke={color} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
        <text x="42" y="47" textAnchor="middle">{text}</text>
      </svg>
      <span>{label}</span>
    </div>
  );
}

export default function Mining({ m }) {
  const reg = m.regression.map((d) => ({ ...d, name: d.model.replace('Simple linear (temperature only)', 'Temperature only') })).sort((a, b) => b.test_r2 - a.test_r2);
  const cm = m.confusion; const imp = m.importance.filter((d) => d.imp > 0.01).slice(0, 8);
  return (
    <Section id="mining" eyebrow="Data mining" title="Predicting risk and finding patterns"
      intro="All three models read the analytical mart built from the warehouse, and are tested on months they never saw (Jul – Dec 2025).">
      <div className="grid-2">
        <Card>
          <h3>Predicting dissolved oxygen · R² on unseen months</h3>
          <div className="chart" style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={reg} layout="vertical" margin={{ left: 0, right: 44, top: 0, bottom: 0 }}>
                <XAxis type="number" domain={[0, 1]} hide />
                <YAxis type="category" dataKey="name" width={130} {...AX} />
                <Tooltip content={<ChartTip render={(p) => { const d = p[0].payload; return <><b>{d.model}</b><div>Test R² {d.test_r2} (train {d.train_r2})</div><div>RMSE {d.rmse} mg/L · MAE {d.mae}</div></>; }} />} cursor={{ fill: 'rgba(127,216,255,0.06)' }} />
                <Bar dataKey="test_r2" radius={[0, 6, 6, 0]} barSize={20}>
                  {reg.map((d, i) => <Cell key={d.model} fill={i === 0 ? '#5fd39a' : '#3ec6e0'} fillOpacity={i === 0 ? 1 : 0.6} />)}
                  <LabelList dataKey="test_r2" position="right" fill="#e6fbff" fontSize={12} formatter={(v) => v.toFixed(2)} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="muted">R² = share of the variation explained. Gradient Boosting predicts DO within about ±{reg[0].rmse.toFixed(1)} mg/L. Temperature alone explains only {(reg.find((d) => d.name === 'Temperature only').test_r2 * 100).toFixed(0)}%.</p>
        </Card>
        <Card>
          <h3>Flagging high-risk results · pruned decision tree</h3>
          <div className="rings">
            <Ring value={m.tree.Recall} text={fmt.pct(m.tree.Recall * 100)} label="Recall: dangerous results caught" color="#5fd39a" />
            <Ring value={m.tree['ROC-AUC']} text={m.tree['ROC-AUC'].toFixed(2)} label="ROC-AUC" />
            <Ring value={m.tree.Precision} text={fmt.pct(m.tree.Precision * 100)} label="Precision: alerts that were real" color="#f2c94c" />
          </div>
          {cm && (
            <div className="cm" role="table" aria-label="Confusion matrix on the test months">
              <span />
              <span className="cm-h">Predicted safe</span><span className="cm-h">Predicted high-risk</span>
              <span className="cm-h">Actually safe</span><span className="cm-c good">{fmt.int(cm.tn)}</span><span className="cm-c warn">{fmt.int(cm.fp)}<i>false alarms</i></span>
              <span className="cm-h">Actually high-risk</span><span className="cm-c bad">{fmt.int(cm.fn)}<i>missed</i></span><span className="cm-c good">{fmt.int(cm.tp)}<i>caught</i></span>
            </div>
          )}
          <p className="muted">Pruned from {fmt.int(m.leaves_unpruned)} to {m.leaves} leaves. For a safety alert, missing a dangerous result costs more than checking a false alarm, so the tree is tuned for recall.</p>
        </Card>
      </div>
      <div className="grid-2">
        <Card>
          <h3>What the tree looks at most</h3>
          <div className="chart" style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={imp} layout="vertical" margin={{ left: 0, right: 40, top: 0, bottom: 0 }}>
                <XAxis type="number" hide /><YAxis type="category" dataKey="feature" width={130} {...AX} />
                <Tooltip content={<ChartTip render={(p) => <><b>{p[0].payload.feature}</b><div>importance {p[0].payload.imp}</div></>} />} cursor={{ fill: 'rgba(127,216,255,0.06)' }} />
                <Bar dataKey="imp" fill="#8f7cf7" radius={[0, 5, 5, 0]} barSize={16}><LabelList dataKey="imp" position="right" fill="#e6fbff" fontSize={11} formatter={(v) => v.toFixed(2)} /></Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="muted">Whether temperature was co-measured, and whether the site was high-risk last time, matter most: problems persist at a site.</p>
        </Card>
        <Card>
          <h3>Conditions that come with exceedances · association rules</h3>
          <ol className="rules">
            {m.rules.slice(0, 6).map((r) => (
              <li key={r.id}>
                <div className="rule-if">{r.if.split(' + ').map((t) => <span key={t} className="tag">{t.replace('=', ': ')}</span>)}</div>
                <div className="rule-then">→ exceedance in <b>{fmt.pct(r.confidence * 100, 0)}</b> of cases</div>
                <div className="rule-lift"><span className="bar" style={{ '--w': `${(r.lift / m.rules[0].lift) * 100}%` }} /><b>{r.lift.toFixed(1)}×</b> normal rate</div>
              </li>
            ))}
          </ol>
          <p className="muted">Apriori and FP-Growth found the same 7,560 patterns. 9 of the top 10 rules involve summer.</p>
        </Card>
      </div>
    </Section>
  );
}

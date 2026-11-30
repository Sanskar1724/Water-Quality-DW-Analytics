import { Section, WaterGauge, Card } from './ui.jsx';
import { PARAM_COLORS, fmt } from '../lib/data.js';

export default function Problem({ params, selected, onSelect }) {
  const sel = params.find((p) => p.name === selected) || params[0];
  const seasons = ['Winter', 'Spring', 'Summer', 'Autumn'];
  const peak = seasons.reduce((a, b) => (sel.seasons[b]?.exc > sel.seasons[a]?.exc ? b : a), seasons[0]);
  return (
    <Section id="problem" eyebrow="The problem statement" title="How often does each parameter break its safety limit?"
      intro="Each vessel fills to the share of results that exceed the documented threshold. Tap one to explore that parameter everywhere on this page.">
      <div className="gauges">
        {params.map((p) => (
          <WaterGauge key={p.name} pct={p.exc} color={PARAM_COLORS[p.name]} label={p.name} sub={`${fmt.short(p.results)} results`} active={p.name === sel.name} onClick={() => onSelect(p.name)} />
        ))}
      </div>
      <div className="grid-3">
        <Card className="fact">
          <span className="fact-k">Safety limit · {sel.name}</span>
          <p className="fact-v">{sel.exc_rule}</p>
          <p className="muted">High risk: {sel.hr_rule}. Source: {sel.threshold_source}.</p>
        </Card>
        <Card className="fact">
          <span className="fact-k">Typical value</span>
          <p className="fact-v">{sel.median} <small>{sel.unit}</small></p>
          <p className="muted">Middle half of results: {sel.q1} – {sel.q3} {sel.unit}.</p>
        </Card>
        <Card className="fact">
          <span className="fact-k">Worst season</span>
          <p className="fact-v">{peak} <small>{fmt.pct(sel.seasons[peak]?.exc)}</small></p>
          <p className="muted">vs {fmt.pct(Math.min(...seasons.map((x) => sel.seasons[x]?.exc ?? 99)))} in its best season.</p>
        </Card>
      </div>
    </Section>
  );
}

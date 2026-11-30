import { useState } from 'react';
import { useProjectData } from './lib/data.js';
import WaterBackground from './components/WaterBackground.jsx';
import Hero from './components/Hero.jsx';
import Problem from './components/Problem.jsx';
import Pipeline from './components/Pipeline.jsx';
import Explorer from './components/Explorer.jsx';
import MapSection from './components/MapSection.jsx';
import Warehouses from './components/Warehouses.jsx';
import Cleaning from './components/Cleaning.jsx';
import Mining from './components/Mining.jsx';

const NAV = [['problem', 'Problem'], ['pipeline', 'Pipeline'], ['explore', 'Explore'], ['map', 'Map'], ['warehouses', 'Warehouses'], ['cleaning', 'Cleaning'], ['mining', 'Mining']];
const REPO = 'https://github.com/Sanskar1724/Water-Quality-DW-Analytics';

export default function App() {
  const { status, data, error } = useProjectData();
  const [param, setParam] = useState('Dissolved oxygen');
  return (
    <>
      <WaterBackground />
      <nav className="nav">
        <a href="#top" className="brand"><span className="brand-drop" />AquaStream</a>
        <div className="nav-links">{NAV.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</div>
        <a className="nav-gh" href={REPO} target="_blank" rel="noreferrer">GitHub ↗</a>
      </nav>
      {status === 'loading' && <div className="loading"><span className="loader" />Loading the warehouse results…</div>}
      {status === 'error' && <div className="loading">The data files could not load ({error}). Run <code>python 11_web_dashboard/scripts/build_data.py</code> and refresh.</div>}
      {status === 'ok' && (
        <main>
          <Hero s={data.summary} />
          <Problem params={data.parameters} selected={param === 'All' ? 'Dissolved oxygen' : param} onSelect={setParam} />
          <Pipeline s={data.summary} cleaning={data.cleaning} wh={data.warehouses} mining={data.mining} />
          <Explorer params={data.parameters} monthly={data.monthly} regions={data.regions} selected={param} onSelect={setParam} />
          <MapSection sites={data.sites} usStates={data.us_states} states={data.states} />
          <Warehouses wh={data.warehouses} stream={data.stream} />
          <Cleaning c={data.cleaning} />
          <Mining m={data.mining} />
          <footer className="footer">
            <div>
              <h3>AquaStream, in one line</h3>
              <p>Most U.S. water results are within limits, but <b>{data.summary.exceedance_pct}%</b> break one, driven by <b>low oxygen in warm months</b> and concentrated in the <b>South</b>. A batch warehouse covers the history, a real-time stream flags problems within seconds, and the models predict them.</p>
            </div>
            <div className="foot-meta">
              <span>Data: {data.summary.source}, {data.summary.period}. Exceedance and high-risk flags are derived from documented EPA and project thresholds.</span>
              <span>Stack: Python · DuckDB · PostgreSQL · Kafka · Spark · ClickHouse · Grafana · scikit-learn · React</span>
              <a href={REPO} target="_blank" rel="noreferrer">Source code and notebooks on GitHub ↗</a>
            </div>
          </footer>
        </main>
      )}
    </>
  );
}

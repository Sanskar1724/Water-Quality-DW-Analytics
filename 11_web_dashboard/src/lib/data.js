import { useEffect, useState } from 'react';

// Every JSON file in /public/data is produced by scripts/build_data.py from the project's real result tables.
const FILES = ['summary', 'parameters', 'monthly', 'regions', 'states', 'sites', 'cleaning', 'warehouses', 'mining', 'stream', 'us-states'];

export function useProjectData() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  useEffect(() => {
    let alive = true;
    Promise.all(FILES.map((f) => fetch(`/data/${f}.json`).then((r) => { if (!r.ok) throw new Error(`${f}.json: ${r.status}`); return r.json(); })))
      .then((all) => { if (alive) setState({ status: 'ok', data: Object.fromEntries(FILES.map((f, i) => [f.replace('-', '_'), all[i]])), error: null }); })
      .catch((e) => { if (alive) setState({ status: 'error', data: null, error: e.message }); });
    return () => { alive = false; };
  }, []);
  return state;
}

export const PARAM_COLORS = {
  'Dissolved oxygen': '#3ec6e0', Turbidity: '#c9a26b', pH: '#8f7cf7', Conductivity: '#5fd39a', Temperature: '#ff8a65', Nitrate: '#f2c94c', All: '#7fd8ff',
};

export const fmt = {
  int: (v) => (v == null || isNaN(v) ? '—' : Math.round(v).toLocaleString('en-US')),
  short: (v) => {
    if (v == null || isNaN(v)) return '—';
    if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(v);
  },
  pct: (v, d = 1) => (v == null || isNaN(v) ? '—' : `${Number(v).toFixed(d)}%`),
  month: (m) => new Date(`${m}-01T00:00:00Z`).toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
};

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface AreaRow {
  area: string;
  score: number;
  baseline: number;
  history: number[]; // snapshot values, oldest -> newest
  dropped: boolean; // fell 2+ points vs previous snapshot
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="faint" style={{ fontSize: 11 }}>—</span>;
  const w = 72;
  const h = 24;
  const min = 1;
  const max = 10;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * (w - 4) + 2;
      const y = h - 3 - ((v - min) / (max - min)) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg className="sparkline" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function ScoreBoard({ rows }: { rows: AreaRow[] }) {
  const router = useRouter();
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(rows.map((r) => [r.area, r.score]))
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  async function bump(area: string, delta: number) {
    const next = Math.max(1, Math.min(10, scores[area] + delta));
    if (next === scores[area]) return;
    setScores({ ...scores, [area]: next });
    await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set', area, score: next }),
    });
  }

  async function snapshot() {
    setSaving(true);
    await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'snapshot' }),
    });
    setSaving(false);
    setSavedMsg('Snapshot saved. See you next month.');
    router.refresh();
  }

  return (
    <div>
      <div className="card">
        {rows.map((r) => {
          const s = scores[r.area];
          const delta = s - r.baseline;
          return (
            <div className="score-row" key={r.area}>
              <span className="name">
                {r.dropped ? '⚑ ' : ''}
                {r.area}
              </span>
              <button className="stepper" onClick={() => bump(r.area, -1)} aria-label={`decrease ${r.area}`}>
                −
              </button>
              <span className={`val ${r.dropped ? 'flagged' : ''}`}>{s}</span>
              <button className="stepper" onClick={() => bump(r.area, 1)} aria-label={`increase ${r.area}`}>
                +
              </button>
              <span style={{ marginLeft: 'auto', textAlign: 'right' }}>
                <Sparkline values={[...r.history, s]} />
                <span className={delta >= 0 ? 'delta-up' : 'delta-down'}>
                  {delta >= 0 ? '+' : ''}
                  {delta} vs baseline {r.baseline}
                </span>
              </span>
            </div>
          );
        })}
      </div>
      <button className="btn" onClick={snapshot} disabled={saving}>
        {saving ? 'Saving…' : 'Save monthly snapshot'}
      </button>
      {savedMsg && (
        <p className="muted" style={{ textAlign: 'center', marginTop: 10 }}>
          {savedMsg}
        </p>
      )}
    </div>
  );
}

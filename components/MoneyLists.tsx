'use client';

import { useRouter } from 'next/navigation';

interface Milestone {
  key: string;
  label: string;
  target: string;
  done: boolean;
}

interface MonthlyItem {
  key: string;
  label: string;
  done: boolean;
}

export default function MoneyLists({
  milestones,
  monthly,
  month,
}: {
  milestones: Milestone[];
  monthly: MonthlyItem[];
  month: string;
}) {
  const router = useRouter();

  async function toggleMilestone(m: Milestone) {
    await fetch('/api/money', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'milestone', key: m.key, done: !m.done }),
    });
    router.refresh();
  }

  async function toggleMonthly(item: MonthlyItem) {
    await fetch('/api/money', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'monthly', month, item: item.key, done: !item.done }),
    });
    router.refresh();
  }

  return (
    <>
      <h2>Milestones</h2>
      <div className="card">
        {milestones.map((m) => (
          <button key={m.key} className={`check-row ${m.done ? 'done' : ''}`} onClick={() => toggleMilestone(m)}>
            <span className="box">✓</span>
            <span className="label">
              {m.label}
              <div className="muted">target {m.target}</div>
            </span>
          </button>
        ))}
      </div>

      <h2>This month · {month}</h2>
      <div className="card">
        {monthly.map((item) => (
          <button key={item.key} className={`check-row ${item.done ? 'done' : ''}`} onClick={() => toggleMonthly(item)}>
            <span className="box">✓</span>
            <span className="label">{item.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}

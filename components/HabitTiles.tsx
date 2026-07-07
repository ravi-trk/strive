'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Tile {
  key: string;
  label: string;
  schedule: string;
  done: boolean;
  applicableToday: boolean;
  streakText: string;
}

export default function HabitTiles({ tiles, date }: { tiles: Tile[]; date: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function toggle(t: Tile) {
    setPending(t.key);
    await fetch('/api/habit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, habit: t.key, done: !t.done }),
    });
    setPending(null);
    router.refresh();
  }

  return (
    <div>
      {tiles.map((t) => (
        <button
          key={t.key}
          className={`habit-tile ${t.done ? 'done' : ''} ${!t.applicableToday && !t.done ? 'rest' : ''}`}
          onClick={() => toggle(t)}
          disabled={pending === t.key}
        >
          <span className="check">✓</span>
          <span>
            <div>{t.label}</div>
            <div className="sub">{t.applicableToday ? t.schedule : 'Rest day — tap anyway if you went'}</div>
          </span>
          <span className="streak">{t.streakText}</span>
        </button>
      ))}
    </div>
  );
}

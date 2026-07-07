'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function NewQuestForm({ quarter, kind }: { quarter: string; kind: 'work' | 'life' }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!title.trim()) return;
    setBusy(true);
    await fetch('/api/quests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', quarter, kind, title: title.trim() }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="card">
      <p style={{ margin: '0 0 8px' }}>
        {kind === 'work' ? '💼 Work' : '🌱 Life'} quest for {quarter}
      </p>
      <div className="row">
        <input placeholder="Quest title…" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn" style={{ width: 'auto', minHeight: 44 }} onClick={create} disabled={busy}>
          Start
        </button>
      </div>
    </div>
  );
}

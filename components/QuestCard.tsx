'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Item {
  text: string;
  done: boolean;
}

interface Quest {
  id: number;
  quarter: string;
  kind: 'work' | 'life';
  title: string;
  items: Item[];
  status: string;
  score: number | null;
}

export default function QuestCard({ quest, needsClosing }: { quest: Quest; needsClosing: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(quest.title);
  const [items, setItems] = useState<Item[]>(quest.items);
  const [newItem, setNewItem] = useState('');
  const [closeScore, setCloseScore] = useState(7);
  const [closing, setClosing] = useState(false);

  const pct = items.length === 0 ? 0 : Math.round((items.filter((i) => i.done).length / items.length) * 100);

  async function save(next: { title?: string; items?: Item[] }) {
    await fetch('/api/quests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', id: quest.id, ...next }),
    });
    router.refresh();
  }

  async function toggle(i: number) {
    const next = items.map((it, idx) => (idx === i ? { ...it, done: !it.done } : it));
    setItems(next);
    await save({ items: next });
  }

  async function addItem() {
    if (!newItem.trim()) return;
    const next = [...items, { text: newItem.trim(), done: false }];
    setItems(next);
    setNewItem('');
    await save({ items: next });
  }

  async function removeItem(i: number) {
    const next = items.filter((_, idx) => idx !== i);
    setItems(next);
    await save({ items: next });
  }

  async function updateText(i: number, text: string) {
    const next = items.map((it, idx) => (idx === i ? { ...it, text } : it));
    setItems(next);
  }

  async function archive() {
    setClosing(true);
    await fetch('/api/quests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'archive', id: quest.id, score: closeScore }),
    });
    setClosing(false);
    router.refresh();
  }

  return (
    <div className="card">
      <div className="spread">
        <strong>
          {quest.kind === 'work' ? '💼' : '🌱'}{' '}
          {editing ? (
            <input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => save({ title })} />
          ) : (
            quest.title
          )}
        </strong>
        <button
          onClick={() => setEditing(!editing)}
          style={{ background: 'none', color: 'var(--muted)', fontSize: 14, minHeight: 44, minWidth: 44 }}
        >
          {editing ? 'Done' : 'Edit'}
        </button>
      </div>
      <div className="progress">
        <div style={{ width: `${pct}%` }} />
      </div>
      <p className="muted" style={{ margin: '0 0 8px' }}>
        {pct}% · {quest.quarter}
      </p>

      {items.map((it, i) => (
        <div key={i} className="row">
          {editing ? (
            <>
              <input value={it.text} onChange={(e) => updateText(i, e.target.value)} onBlur={() => save({ items })} />
              <button className="danger-ghost btn" style={{ width: 'auto' }} onClick={() => removeItem(i)}>
                ✕
              </button>
            </>
          ) : (
            <button className={`check-row ${it.done ? 'done' : ''}`} onClick={() => toggle(i)}>
              <span className="box">✓</span>
              <span className="label">{it.text}</span>
            </button>
          )}
        </div>
      ))}

      {editing && (
        <div className="row" style={{ marginTop: 10 }}>
          <input
            placeholder="New item…"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
          />
          <button className="btn secondary" style={{ width: 'auto', minHeight: 44 }} onClick={addItem}>
            Add
          </button>
        </div>
      )}

      {needsClosing && (
        <div className="banner" style={{ marginTop: 14 }}>
          <p style={{ margin: '0 0 8px' }}>Quarter's over. Score this quest 1–10, then archive it (nothing is deleted).</p>
          <div className="row">
            <input
              type="number"
              min={1}
              max={10}
              value={closeScore}
              onChange={(e) => setCloseScore(Number(e.target.value))}
              style={{ width: 80 }}
            />
            <button className="btn" style={{ width: 'auto' }} onClick={archive} disabled={closing}>
              {closing ? 'Archiving…' : 'Score & archive'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

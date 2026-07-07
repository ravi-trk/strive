'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Times {
  swim: string;
  evening: string;
  digest: string;
  stockEve: string;
  monthly: string;
}

const LABELS: Record<keyof Times, string> = {
  swim: 'Swim reminder (Sat & Sun)',
  evening: 'Evening nudge (daily)',
  digest: 'Weekly digest (Sunday)',
  stockEve: 'Stock Day eve (Friday)',
  monthly: 'Monthly re-score (first Saturday)',
};

export default function SettingsPanel({ times: initial }: { times: Times }) {
  const router = useRouter();
  const [times, setTimes] = useState(initial);
  const [msg, setMsg] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [importText, setImportText] = useState('');
  const [testMsg, setTestMsg] = useState('');

  async function sendTest() {
    setTestMsg('Sending…');
    const res = await fetch('/api/test-email', { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    setTestMsg(
      res.ok
        ? 'Sent! Check your inbox (and spam, the first time) — then tap a button in it.'
        : `Couldn't send: ${body.error || 'unknown error'}`
    );
  }

  async function saveTimes() {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'times', times }),
    });
    setMsg(res.ok ? 'Saved. Emails will use the new times.' : 'Something looked off — check the times.');
  }

  async function runImport(text: string) {
    setImportMsg('Importing…');
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setImportMsg('That doesn’t look like valid JSON. Copy the whole backup file, including the first { and last }.');
      return;
    }
    const res = await fetch('/api/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) {
      setImportMsg(`Imported: ${(body.imported || []).join(', ') || 'nothing recognized'}.`);
      setImportText('');
      router.refresh();
    } else {
      setImportMsg(body.error || 'Import failed.');
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => runImport(String(reader.result));
    reader.readAsText(f);
  }

  return (
    <>
      <h2>Email times (IST)</h2>
      <div className="card">
        {(Object.keys(LABELS) as (keyof Times)[]).map((k) => (
          <div className="score-row" key={k}>
            <span style={{ flex: 1, fontSize: 14 }}>{LABELS[k]}</span>
            <input type="time" value={times[k]} onChange={(e) => setTimes({ ...times, [k]: e.target.value })} />
          </div>
        ))}
        <button className="btn" style={{ marginTop: 12 }} onClick={saveTimes}>
          Save times
        </button>
        {msg && (
          <p className="muted" style={{ textAlign: 'center', marginBottom: 0 }}>
            {msg}
          </p>
        )}
      </div>

      <h2>Email check</h2>
      <div className="card">
        <button className="btn secondary" onClick={sendTest}>
          ✉️ Send me a test email
        </button>
        <p className="muted" style={{ marginBottom: 0 }}>
          Delivers a real nudge with working one-tap links. {testMsg}
        </p>
      </div>

      <h2>Your data</h2>
      <div className="card">
        <a className="btn secondary" style={{ textAlign: 'center', lineHeight: '24px' }} href="/api/export" download>
          ⬇︎ Export everything (JSON)
        </a>
        <p className="muted">
          Your full history in one file. Keep a copy anywhere — it re-imports into any fresh STRIVE.
        </p>
        <p style={{ fontSize: 15, margin: '16px 0 6px' }}>Import a backup</p>
        <input type="file" accept="application/json,.json" onChange={onFile} style={{ marginBottom: 10 }} />
        <textarea
          rows={4}
          placeholder="…or paste the JSON backup here"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
        {importText.trim() && (
          <button className="btn secondary" style={{ marginTop: 10 }} onClick={() => runImport(importText)}>
            Import pasted JSON
          </button>
        )}
        {importMsg && <p className="muted">{importMsg}</p>}
      </div>
    </>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(value: string) {
    setBusy(true);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: value }),
    });
    setBusy(false);
    if (res.ok) {
      router.replace('/');
      router.refresh();
    } else {
      setPin('');
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  }

  return (
    <main style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80dvh' }}>
      <p className="brand" style={{ textAlign: 'center' }}>
        STRIVE
      </p>
      <p className="muted" style={{ textAlign: 'center', marginBottom: 24 }}>
        Enter PIN
      </p>
      <input
        className="pin-input"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        value={pin}
        maxLength={8}
        disabled={busy}
        style={shake ? { borderColor: 'var(--bad)' } : undefined}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '');
          setPin(v);
          if (v.length >= 6) submit(v);
        }}
      />
      <p className="muted" style={{ textAlign: 'center', marginTop: 20, fontSize: 12 }}>
        Private system. Nothing to see here otherwise.
      </p>
    </main>
  );
}

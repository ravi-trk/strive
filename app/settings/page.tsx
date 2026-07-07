import TabBar from '@/components/TabBar';
import SettingsPanel from '@/components/SettingsPanel';
import { requireAuth } from '@/lib/session';
import { getEmailTimes, recentAudit } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  requireAuth();
  const [times, auditRows] = await Promise.all([getEmailTimes(), recentAudit(20)]);

  return (
    <main>
      <p className="brand">STRIVE</p>
      <h1>Settings</h1>
      <SettingsPanel times={times} />

      <h2>Notes to self (audit)</h2>
      <div className="card">
        {auditRows.length === 0 && <p className="muted">Nothing here. Rule-breaks get noted, never blocked.</p>}
        {auditRows.map((a, i) => (
          <p key={i} style={{ fontSize: 13, margin: '6px 0' }}>
            <span className="faint">{a.at} UTC</span>
            <br />
            {a.detail}
          </p>
        ))}
      </div>
      <TabBar />
    </main>
  );
}

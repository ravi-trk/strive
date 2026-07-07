import TabBar from '@/components/TabBar';
import ScoreBoard from '@/components/ScoreBoard';
import { requireAuth } from '@/lib/session';
import { getScores, getSnapshots } from '@/lib/data';
import { AREAS, BASELINE } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export default async function ScoreboardPage() {
  requireAuth();
  const [scores, snapshots] = await Promise.all([getScores(), getSnapshots()]);

  const rows = AREAS.map((area) => {
    const history = snapshots.map((s) => s.scores[area]).filter((v) => typeof v === 'number');
    const latest = history[history.length - 1];
    const prev = history[history.length - 2];
    // Flag: dropped 2+ points month-over-month (between the last two snapshots).
    const dropped = typeof latest === 'number' && typeof prev === 'number' && prev - latest >= 2;
    return {
      area,
      score: scores[area] ?? BASELINE[area],
      baseline: BASELINE[area],
      history,
      dropped,
    };
  });

  const flagged = rows.filter((r) => r.dropped).map((r) => r.area);

  return (
    <main>
      <p className="brand">STRIVE</p>
      <h1>Scoreboard</h1>
      <p className="muted" style={{ marginTop: -8, marginBottom: 16 }}>
        10 areas, 1–10. Baseline: Oct 2025. Re-score on the first weekend, then save a snapshot.
      </p>
      {flagged.length > 0 && (
        <div className="flag-banner">
          ⚑ {flagged.join(', ')} dropped 2+ points since last snapshot. Worth a look — data, not judgment.
        </div>
      )}
      <ScoreBoard rows={rows} />
      <TabBar />
    </main>
  );
}

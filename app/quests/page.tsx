import TabBar from '@/components/TabBar';
import QuestCard from '@/components/QuestCard';
import NewQuestForm from '@/components/NewQuestForm';
import { requireAuth } from '@/lib/session';
import { getQuests } from '@/lib/data';
import { daysBetween, istNow, quarterEnd, quarterOf } from '@/lib/dates';

export const dynamic = 'force-dynamic';

export default async function QuestsPage() {
  requireAuth();
  const now = istNow(Date.now());
  const currentQuarter = quarterOf(now.date);
  const active = await getQuests('active');
  const archived = await getQuests('archived');

  const daysLeft = daysBetween(now.date, quarterEnd(currentQuarter));
  const endingSoon = daysLeft <= 7;

  return (
    <main>
      <p className="brand">STRIVE</p>
      <h1>Quarterly Quests</h1>

      {endingSoon && (
        <div className="banner">
          {daysLeft === 0 ? 'Last day of the quarter.' : `${daysLeft} days left in ${currentQuarter}.`} When
          you're ready, score each quest and start the next quarter's.
        </div>
      )}

      {active.map((q) => (
        <QuestCard key={q.id} quest={q} needsClosing={q.quarter < currentQuarter || (q.quarter === currentQuarter && daysLeft <= 7)} />
      ))}

      {(['work', 'life'] as const)
        .filter((kind) => !active.some((q) => q.kind === kind))
        .map((kind) => (
          <NewQuestForm key={kind} quarter={currentQuarter} kind={kind} />
        ))}

      {archived.length > 0 && (
        <>
          <h2>Archive</h2>
          {archived.map((q) => (
            <div className="card" key={q.id}>
              <div className="spread">
                <span>
                  {q.kind === 'work' ? '💼' : '🌱'} {q.title}
                </span>
                <span className="muted">
                  {q.quarter} · scored {q.score ?? '—'}/10
                </span>
              </div>
              <p className="muted" style={{ margin: '6px 0 0' }}>
                {q.items.filter((i) => i.done).length}/{q.items.length} done
              </p>
            </div>
          ))}
        </>
      )}
      <TabBar />
    </main>
  );
}

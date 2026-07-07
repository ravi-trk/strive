import TabBar from '@/components/TabBar';
import HabitTiles from '@/components/HabitTiles';
import { requireAuth } from '@/lib/session';
import { getAllHabitLogs, getQuests, questProgress } from '@/lib/data';
import { daysBetween, firstSaturday, istNow, parts, pretty } from '@/lib/dates';
import { HABITS } from '@/lib/seed';
import { dailyStreak, missTwiceFlag, swimStreak } from '@/lib/streaks';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function TodayPage() {
  requireAuth();
  const now = istNow(Date.now());
  const logs = await getAllHabitLogs();
  const isWeekend = now.dow === 6 || now.dow === 0;

  const streaks = {
    swim: swimStreak(logs.swim, now.date),
    read: dailyStreak(logs.read, now.date),
    plan: dailyStreak(logs.plan, now.date),
  };

  const tiles = HABITS.map((h) => ({
    key: h.key,
    label: h.label,
    schedule: h.schedule,
    done: logs[h.key][now.date] === true,
    applicableToday: h.key !== 'swim' || isWeekend,
    streakText:
      h.key === 'swim'
        ? `${streaks.swim.current}w 🔥`
        : `${streaks[h.key as 'read' | 'plan'].current}d 🔥`,
  }));

  const flags = HABITS.filter((h) => missTwiceFlag(logs[h.key], h.key, now.date)).map((h) => h.label);

  const quests = await getQuests('active');

  // Stock Day countdown
  const { y, m } = parts(now.date);
  let stockDay = firstSaturday(y, m);
  if (stockDay < now.date) {
    stockDay = m === 12 ? firstSaturday(y + 1, 1) : firstSaturday(y, m + 1);
  }
  const daysToStock = daysBetween(now.date, stockDay);

  return (
    <main>
      <p className="brand">STRIVE</p>
      <div className="spread">
        <h1>{pretty(now.date)}</h1>
        <span className="muted">
          {daysToStock === 0 ? '📈 Stock Day is today' : `📈 Stock Day in ${daysToStock}d`}
        </span>
      </div>

      {flags.length > 0 && (
        <div className="flag-banner">
          ⚑ {flags.join(' & ')} missed twice this week. A signal, not a verdict — one small fix beats a big vow.
        </div>
      )}

      <HabitTiles tiles={tiles} date={now.date} />

      <div className="card" style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
        {HABITS.map((h) => {
          const s = h.key === 'swim' ? streaks.swim : streaks[h.key as 'read' | 'plan'];
          const unit = h.key === 'swim' ? 'w' : 'd';
          return (
            <div key={h.key}>
              <div className="muted" style={{ fontSize: 12 }}>{h.label}</div>
              <div style={{ fontSize: 15, marginTop: 2 }}>
                {s.current}{unit} <span className="faint">now</span>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                best {s.best}{unit} · {s.total} total
              </div>
            </div>
          );
        })}
      </div>

      <h2>Quests</h2>
      {quests.map((q) => (
        <Link key={q.id} href="/quests" style={{ color: 'inherit' }}>
          <div className="card">
            <div className="spread">
              <span>
                {q.kind === 'work' ? '💼' : '🌱'} {q.title}
              </span>
              <span className="muted">{questProgress(q)}%</span>
            </div>
            <div className="progress">
              <div style={{ width: `${questProgress(q)}%` }} />
            </div>
          </div>
        </Link>
      ))}

      <p className="muted" style={{ textAlign: 'center', margin: '24px 0' }}>
        Scores are data, not judgment.
      </p>
      <TabBar />
    </main>
  );
}

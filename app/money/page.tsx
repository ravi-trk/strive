import TabBar from '@/components/TabBar';
import MoneyLists from '@/components/MoneyLists';
import { requireAuth } from '@/lib/session';
import { getMilestones, getMonthly } from '@/lib/data';
import { daysBetween, firstSaturday, istNow, parts, pretty } from '@/lib/dates';
import { MONTHLY_ITEMS } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export default async function MoneyPage() {
  requireAuth();
  const now = istNow(Date.now());
  const month = now.date.slice(0, 7);
  const [milestones, monthlyState] = await Promise.all([getMilestones(), getMonthly(month)]);

  const monthly = MONTHLY_ITEMS.map((i) => ({ ...i, done: monthlyState[i.key] === true }));

  const { y, m } = parts(now.date);
  let stockDay = firstSaturday(y, m);
  if (stockDay < now.date) stockDay = m === 12 ? firstSaturday(y + 1, 1) : firstSaturday(y, m + 1);
  const days = daysBetween(now.date, stockDay);

  return (
    <main>
      <p className="brand">STRIVE</p>
      <h1>Money</h1>
      <div className="card" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)' }}>
        📈 <strong>Stock Day:</strong> {pretty(stockDay)} —{' '}
        {days === 0 ? 'that’s today' : days === 1 ? 'tomorrow' : `in ${days} days`}. First Saturday, every month.
      </div>
      <MoneyLists milestones={milestones} monthly={monthly} month={month} />
      <p className="muted" style={{ textAlign: 'center', margin: '20px 0' }}>
        The checklist resets itself each month. No decisions — just execution.
      </p>
      <TabBar />
    </main>
  );
}

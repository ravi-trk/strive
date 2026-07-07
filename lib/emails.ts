// Email composition + sending. Tone rules: warm, direct, zero guilt.
// Scores are data, not judgment. Every habit email carries signed one-tap
// links that log the habit with no login.

import { loginUrl, tapUrl, type Habit } from './auth';
import { firstSaturday, parts, pretty } from './dates';
import type { Trigger } from './cron';
import { HABITS, MONTHLY_ITEMS } from './seed';
import type { StreakInfo } from './streaks';

export interface EmailContent {
  subject: string;
  html: string;
}

export interface DigestData {
  weekDates: string[]; // Mon..Sun of the digest week
  grid: Record<string, Record<string, boolean | null>>; // habit -> date -> done (null = not applicable)
  streaks: Record<string, StreakInfo>;
  questProgress: { kind: string; title: string; pct: number }[];
  flags: string[];
}

export interface MonthlyData {
  monthlyChecklist: { label: string; done: boolean }[];
}

const BTN =
  'display:block;text-align:center;background:#6d5ef2;color:#ffffff;text-decoration:none;' +
  'padding:16px 24px;border-radius:14px;font-size:17px;font-weight:600;margin:10px 0;';
const MUTED = 'color:#8b8fa3;font-size:13px;';

function shell(title: string, body: string, base: string, nowMs: number): string {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#0f1117;">
<div style="max-width:480px;margin:0 auto;padding:28px 20px;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#e8eaf2;">
<p style="letter-spacing:3px;font-size:12px;color:#6d5ef2;font-weight:700;margin:0 0 14px;">STRIVE</p>
<h1 style="font-size:21px;margin:0 0 14px;color:#ffffff;">${title}</h1>
${body}
<p style="${MUTED}margin-top:28px;">
<a href="${loginUrl(base, nowMs)}" style="color:#8b8fa3;">Open STRIVE</a> · Scores are data, not judgment.</p>
</div></body></html>`;
}

function tapButton(base: string, habit: Habit, date: string, label: string): string {
  return `<a href="${tapUrl(base, habit, date)}" style="${BTN}">${label}</a>`;
}

export function composeEmail(
  trigger: Trigger,
  ctx: {
    base: string;
    nowMs: number;
    state: { swimDone: boolean; readDone: boolean; planDone: boolean };
    digest?: DigestData;
    monthly?: MonthlyData;
  }
): EmailContent {
  const { base, nowMs } = ctx;
  const d = trigger.date;

  switch (trigger.type) {
    case 'swim': {
      const body = `
<p>Session is 10:00–11:30. Towel, goggles, go — the decision is already made.</p>
${tapButton(base, 'swim', d, '✓ Swam today')}
<p style="${MUTED}">Tap after the session and you're done. Nothing else to do.</p>`;
      return { subject: `Swim day — ${pretty(d)}`, html: shell('Pool time today', body, base, nowMs) };
    }

    case 'evening': {
      const missing: string[] = [];
      let buttons = '';
      if (!ctx.state.readDone) {
        missing.push('reading');
        buttons += tapButton(base, 'read', d, '✓ Read today');
      }
      if (!ctx.state.planDone) {
        missing.push('planning hour');
        buttons += tapButton(base, 'plan', d, '✓ Planned today');
      }
      const what = missing.join(' and ');
      const body = `
<p>Quick one: ${what} ${missing.length > 1 ? "aren't" : "isn't"} ticked yet today.
If it happened, tap below. If it didn't, that's data — tomorrow's a fresh row.</p>
${buttons}`;
      return { subject: 'Two taps before bed', html: shell('Still open today', body, base, nowMs) };
    }

    case 'digest': {
      const dg = ctx.digest!;
      const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      let rows = '';
      for (const h of HABITS) {
        let cells = '';
        dg.weekDates.forEach((date, i) => {
          const v = dg.grid[h.key]?.[date];
          const mark = v === null || v === undefined ? '·' : v ? '✓' : '—';
          const color = v ? '#4ade80' : v === false ? '#5a5e70' : '#33374a';
          cells += `<td style="text-align:center;padding:6px 4px;color:${color};font-size:15px;">${mark}<br/><span style="font-size:10px;color:#5a5e70;">${dayNames[i]}</span></td>`;
        });
        const st = dg.streaks[h.key];
        rows += `<tr><td style="padding:6px 8px 6px 0;color:#e8eaf2;font-size:14px;white-space:nowrap;">${h.label}</td>${cells}
<td style="padding:6px 0 6px 8px;color:#8b8fa3;font-size:12px;white-space:nowrap;">${st.current}${h.key === 'swim' ? 'w' : 'd'} 🔥</td></tr>`;
      }
      const quests = dg.questProgress
        .map(
          (q) => `<p style="margin:6px 0;font-size:14px;">${q.kind === 'work' ? '💼' : '🌱'} ${q.title}
<span style="color:#8b8fa3;">— ${q.pct}%</span></p>`
        )
        .join('');
      const flags =
        dg.flags.length > 0
          ? `<p style="color:#fbbf24;font-size:14px;margin-top:14px;">⚑ ${dg.flags.join('<br/>⚑ ')}</p>`
          : `<p style="color:#4ade80;font-size:14px;margin-top:14px;">No signals this week. Clean sheet.</p>`;
      const body = `
<table style="border-collapse:collapse;width:100%;margin:10px 0;">${rows}</table>
${flags}
<h2 style="font-size:15px;color:#ffffff;margin:20px 0 4px;">Quests</h2>
${quests}
<div style="background:#1a1d29;border-radius:14px;padding:16px;margin-top:20px;">
<p style="margin:0;font-size:15px;">Biggest slip this week + one system fix?</p>
<p style="${MUTED}margin:6px 0 0;">Don't reply — just think it, or note it in tomorrow's planning hour.</p>
</div>`;
      return { subject: `Your week — ${pretty(d)}`, html: shell('Weekly digest', body, base, nowMs) };
    }

    case 'stockEve': {
      const items = MONTHLY_ITEMS.map((i) => `<li style="margin:6px 0;">${i.label}</li>`).join('');
      const body = `
<p>Tomorrow is <strong>Stock Day</strong> — the first Saturday of the month. The checklist:</p>
<ul style="padding-left:20px;font-size:15px;">${items}</ul>
<a href="${base}/money" style="${BTN}">Open Money system</a>
<p style="${MUTED}">No decisions tomorrow, just execution.</p>`;
      return { subject: 'Tomorrow is Stock Day', html: shell('Stock Day eve', body, base, nowMs) };
    }

    case 'monthly': {
      const { y, m } = parts(d);
      const list = (ctx.monthly?.monthlyChecklist || [])
        .map((i) => `<li style="margin:6px 0;color:${i.done ? '#4ade80' : '#e8eaf2'};">${i.done ? '✓ ' : ''}${i.label}</li>`)
        .join('');
      const body = `
<p>First weekend of the month — time to re-score the 10 areas. Ten sliders,
two minutes, one snapshot. Whatever the numbers say is fine: they're data, not judgment.</p>
<a href="${base}/scoreboard" style="${BTN}">Re-score STRIVE areas</a>
<p style="font-size:15px;margin-top:18px;">Also today: Stock Day (first Saturday = ${pretty(firstSaturday(y, m))}) and month-end close.</p>
<ul style="padding-left:20px;font-size:15px;">${list}</ul>
<a href="${base}/money" style="${BTN.replace('#6d5ef2', '#242838')}">Open Money system</a>`;
      return { subject: 'Monthly re-score + close', html: shell('New month, fresh snapshot', body, base, nowMs) };
    }
  }
}

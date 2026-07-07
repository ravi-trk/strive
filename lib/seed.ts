// Ravi's starting data. Baselines are from October 2025.

export const AREAS = [
  'Mission',
  'Money',
  'Family',
  'Romance',
  'Heart',
  'Growth',
  'Friends',
  'Mind',
  'Body',
  'Joy',
] as const;

export type Area = (typeof AREAS)[number];

export const BASELINE: Record<string, number> = {
  Mission: 3,
  Money: 5,
  Family: 5,
  Romance: 6,
  Heart: 6,
  Growth: 7,
  Friends: 7,
  Mind: 8,
  Body: 9,
  Joy: 9,
};

export interface QuestItem {
  text: string;
  done: boolean;
}

export const Q3_2026_QUESTS = [
  {
    quarter: '2026-Q3',
    kind: 'work',
    title: 'Own the program landscape',
    items: [
      { text: 'Stakeholder map for all 3 GTM motions', done: false },
      { text: 'Documented operating rhythm (trackers, cadences, escalation paths)', done: false },
      { text: 'Process improvement #1 shipped with measured impact', done: false },
      { text: 'Process improvement #2 shipped with measured impact', done: false },
      { text: 'Communication skills training started', done: false },
      { text: 'First-2-hours-on-execution habit held 4+ weeks', done: false },
    ] as QuestItem[],
  },
  {
    quarter: '2026-Q3',
    kind: 'life',
    title: 'Body, books, planning',
    items: [
      { text: 'Swim 2×/week — 12-week streak', done: false },
      { text: 'Finish book 1 of 3', done: false },
      { text: 'Finish book 2 of 3', done: false },
      { text: 'Finish book 3 of 3', done: false },
      { text: 'Daily planning hour held 4+ weeks', done: false },
      { text: 'One tough-but-caring conversation with my wife', done: false },
    ] as QuestItem[],
  },
];

export const MILESTONES = [
  { key: 'cc', label: 'Credit card cleared', target: '2026-08-31' },
  { key: 'bubu', label: '“Bubu” money cleared', target: '2026-09-30' },
  { key: 'assets', label: '₹3.4L assets + zero consumer debt', target: '2026-12-31' },
];

export const MONTHLY_ITEMS = [
  { key: 'sip', label: 'SIP auto-debited' },
  { key: 'deploy', label: '₹55K deployed (75/25 SIP + stocks)' },
  { key: 'stockday', label: 'Stock Day done' },
  { key: 'close', label: 'Month-end close done' },
];

export const HABITS = [
  { key: 'swim', label: 'Swim', schedule: 'Sat + Sun · 10:00–11:30' },
  { key: 'read', label: 'Reading', schedule: 'Daily' },
  { key: 'plan', label: 'Planning hour', schedule: 'Daily' },
] as const;

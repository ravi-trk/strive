'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/', ico: '☀️', label: 'Today' },
  { href: '/scoreboard', ico: '📊', label: 'Scores' },
  { href: '/quests', ico: '🗺️', label: 'Quests' },
  { href: '/money', ico: '💰', label: 'Money' },
  { href: '/settings', ico: '⚙️', label: 'More' },
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={path === t.href ? 'active' : ''}>
          <span className="ico">{t.ico}</span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

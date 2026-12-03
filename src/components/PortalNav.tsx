'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export type PortalTab = 'naptar' | 'brief' | 'hirdetesek' | 'csomag' | 'szamla' | 'hirdszamla';
export type NavItem = { key: PortalTab; label: string; href: string; inv?: 'open' | 'overdue' | 'paid'; invLabel?: string };

export function TabIcon({ tab, size = 18 }: { tab: PortalTab; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (tab === 'naptar') return <svg {...p}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
  if (tab === 'brief') return <svg {...p}><path d="M9 4h6M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" /><path d="m9 13 2 2 4-4" /></svg>;
  if (tab === 'hirdetesek') return <svg {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
  if (tab === 'szamla') return <svg {...p}><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6M9 13h6M9 17h6" /></svg>;
  if (tab === 'hirdszamla') return <svg {...p}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 13h6M9 16.5h4" /></svg>;
  return <svg {...p}><path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8M2 7h20v5H2zM12 21V7M12 7S10.5 3 8 3a2 2 0 0 0 0 4M12 7s1.5-4 4-4a2 2 0 0 1 0 4" /></svg>;
}

// Asztali gépen fülsor, telefonon hamburger menü (az aktuális oldal neve + lenyíló lista)
export default function PortalNav({ items, active }: { items: NavItem[]; active: PortalTab }) {
  const [open, setOpen] = useState(false);
  const current = items.find((i) => i.key === active) ?? items[0];
  const alert = items.find((i) => i.inv === 'open' || i.inv === 'overdue');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <nav className="portal-nav" aria-label="Ügyfél menü">
      <div className="portal-nav-inner portal-nav-desktop">
        {items.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`portal-tab ${active === t.key ? 'active' : ''} ${t.inv ? `inv-${t.inv}` : ''}`}
            title={t.invLabel}
            aria-current={active === t.key ? 'page' : undefined}
          >
            <TabIcon tab={t.key} />
            <span>{t.label}</span>
            {t.inv && <span className="inv-dot" aria-label={t.invLabel} />}
          </Link>
        ))}
      </div>

      <div className="portal-nav-mobile">
        <button
          type="button"
          className="mnav-bar"
          aria-expanded={open}
          aria-controls="mnav-panel"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="mnav-current">
            <TabIcon tab={current.key} size={20} />
            <span>{current.label}</span>
          </span>
          <span className="mnav-toggle">
            {alert && !open && <span className={`mnav-alert inv-${alert.inv}`} aria-label={alert.invLabel} />}
            <span className="tiny">{open ? 'Bezárás' : 'Menü'}</span>
            <span className={`mnav-burger ${open ? 'is-open' : ''}`} aria-hidden="true"><i /><i /><i /></span>
          </span>
        </button>

        {open && <button type="button" className="mnav-backdrop" aria-label="Menü bezárása" onClick={() => setOpen(false)} />}
        <div id="mnav-panel" className={`mnav-panel ${open ? 'is-open' : ''}`} hidden={!open}>
          {items.map((t) => (
            <Link
              key={t.key}
              href={t.href}
              className={`mnav-item ${active === t.key ? 'active' : ''}`}
              aria-current={active === t.key ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="mnav-icon"><TabIcon tab={t.key} size={20} /></span>
              <span className="mnav-label">{t.label}</span>
              {t.inv && <span className={`inv-status s-${t.inv}`}>{t.invLabel}</span>}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}

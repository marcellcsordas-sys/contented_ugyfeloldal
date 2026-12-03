import Link from 'next/link';
import TopBar from './TopBar';
import TrackView from './TrackView';
import PortalNav, { type NavItem, type PortalTab } from './PortalNav';
import { currentInvoice, partnerInvoices, type InvoiceStatus } from '@/lib/billingo';
import { demoInvoices } from '@/lib/demo';

export type { PortalTab };

const TABS: { key: PortalTab; label: string; path: string }[] = [
  { key: 'naptar', label: 'Tartalomnaptár', path: '' },
  { key: 'brief', label: 'Havi tervező', path: '/brief' },
  { key: 'hirdetesek', label: 'Hirdetések', path: '/hirdetesek' },
  { key: 'csomag', label: 'Csomagom', path: '/csomag' },
];

const STATUS_LABEL: Record<InvoiceStatus, string> = { open: 'Fizetésre vár', overdue: 'Lejárt', paid: 'Kifizetve' };

export default async function PortalShell({
  active,
  base,
  userName,
  clientName,
  clientRow,
  preview,
  children,
}: {
  active: PortalTab;
  base: string;
  userName: string;
  clientName: string;
  clientRow?: { billingo_partner_id?: number | null; ad_invoices_url?: string | null; portal_mode?: string | null; is_demo?: boolean; show_ad_invoices?: boolean };
  preview?: { backHref: string };
  children: React.ReactNode;
}) {
  // Aktuális számla állapota a menühöz (sárga: fizetésre vár, piros: lejárt, zöld: kifizetve)
  let inv: InvoiceStatus | null = null;
  const demo = Boolean(clientRow?.is_demo);
  if (demo) {
    inv = currentInvoice(demoInvoices())?.status ?? null;
  } else if (clientRow?.billingo_partner_id) {
    const list = await partnerInvoices(clientRow.billingo_partner_id);
    inv = list ? currentInvoice(list)?.status ?? null : null;
  }
  const showInvoices = demo || Boolean(clientRow?.billingo_partner_id);
  // Videós jóváhagyási mód: csak Tartalmak, Csomagom, Aktuális számlám, Hirdetési számlák
  const videoMode = clientRow?.portal_mode === 'video';
  const baseTabs = videoMode
    ? TABS.filter((t) => t.key === 'naptar' || t.key === 'csomag').map((t) => (t.key === 'naptar' ? { ...t, label: 'Tartalmak' } : t))
    : TABS;
  const items: NavItem[] = [
    ...baseTabs,
    ...(showInvoices ? [{ key: 'szamla' as PortalTab, label: 'Aktuális számlám', path: '/szamla' }] : []),
    // Alapból minden ügyfélnél látszik; az admin "Számlák" kártyáján kikapcsolható, a Drive link ott állítható be
    ...(clientRow?.show_ad_invoices === false ? [] : [{ key: 'hirdszamla' as PortalTab, label: 'Hirdetési számlák', path: '/hirdetesi-szamlak' }]),
  ].map((t) => ({
    key: t.key,
    label: t.label,
    href: `${base}${t.path}`,
    ...(t.key === 'szamla' && inv ? { inv, invLabel: STATUS_LABEL[inv] } : {}),
  }));
  return (
    <>
      {!preview && <TrackView section={active} />}
      <TopBar name={userName} sub={preview ? 'Ügyfélnézet előnézet' : clientName} admin={!!preview} />
      <PortalNav items={items} active={active} />
      {preview && (
        <div className="wrap" style={{ paddingBottom: 0, paddingTop: 20 }}>
          <div className="notice row between">
            <span className="small">{demo ? 'Demó felület kitalált adatokkal. Csak te látod, bemutatóhoz.' : `Előnézet: így látja ${clientName} a portált.`}</span>
            <Link className="btn btn-ghost btn-sm" href={preview.backHref}>Vissza a szerkesztéshez</Link>
          </div>
        </div>
      )}
      {children}
    </>
  );
}

export function NoClient({ userName }: { userName: string }) {
  return (
    <>
      <TopBar name={userName} sub="" />
      <div className="wrap">
        <div className="empty">A fiókod még nincs ügyfélhez rendelve. Szólj a Contentednek, és beállítjuk.</div>
      </div>
    </>
  );
}

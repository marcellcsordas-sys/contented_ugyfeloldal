import { redirect } from 'next/navigation';
import { getPortalCtx } from '@/lib/portal';
import PortalShell, { NoClient } from '@/components/PortalShell';

// Hirdetési számlák: a Meta és Google számlák ügyfelenkénti Google Drive mappája
export default async function AdInvoicesPage({ previewId }: { previewId?: string }) {
  const ctx = await getPortalCtx(previewId);
  if (!ctx) return <NoClient userName="" />;
  const { client, clientId } = ctx;
  // Kikapcsolt fülnél a közvetlen link is a naptárra visz
  if (client.show_ad_invoices === false) redirect(ctx.base);
  const demo = Boolean(client.is_demo);
  const url = client.ad_invoices_url ?? null;

  return (
    <PortalShell
      active="hirdszamla"
      base={ctx.base}
      userName={ctx.userName}
      clientName={client.name}
      clientRow={client}
      preview={ctx.mode === 'preview' ? { backHref: `/admin/clients/${clientId}` } : undefined}
    >
      <div className="wrap stack" style={{ gap: 24 }}>
        <div className="stack" style={{ gap: 10 }}>
          <span className="eyebrow">Számlák</span>
          <h1 className="h1">
            Hirdetési számlák.
            <span className="second">A Meta és a Google számláid egy helyen.</span>
          </h1>
        </div>

        {url || demo ? (
          <div className="card stack">
            <p className="small muted" style={{ margin: 0 }}>
              A hirdetési számláidat egy Google Drive mappában gyűjtjük neked. Itt bármikor megnyithatod és letöltheted őket.
            </p>
            {url ? (
              <a className="btn btn-light" style={{ alignSelf: 'flex-start' }} href={url} target="_blank" rel="noreferrer">
                Hirdetési számlák megnyitása (Google Drive)
              </a>
            ) : (
              <span className="btn btn-light" style={{ alignSelf: 'flex-start', cursor: 'default' }} title="Demó: élesben itt nyílik meg az ügyfél Drive mappája">
                Hirdetési számlák megnyitása (Google Drive)
              </span>
            )}
          </div>
        ) : (
          <div className="empty">A hirdetési számláid hamarosan itt lesznek.</div>
        )}
      </div>
    </PortalShell>
  );
}

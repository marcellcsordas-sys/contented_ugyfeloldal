import { loadMonthPosts } from '@/lib/load';
import { currentMonthKey, monthRange, normalizeMonth, shiftMonth } from '@/lib/format';
import { getPortalCtx } from '@/lib/portal';
import type { Offer, Package } from '@/lib/types';
import PortalView from '@/components/PortalView';
import PortalShell, { NoClient } from '@/components/PortalShell';

export default async function CalendarPage({ previewId, m }: { previewId?: string; m?: string }) {
  const ctx = await getPortalCtx(previewId);
  if (!ctx) return <NoClient userName="" />;
  const { supabase, clientId, client } = ctx;
  const briefMonth = shiftMonth(currentMonthKey(), 1);
  const month = m ? normalizeMonth(m) : await pickDefaultMonth(supabase, clientId);

  const [{ data: pkg }, { data: offer }, { data: requests }, { data: brief }, posts] = await Promise.all([
    supabase.from('packages').select('*').eq('client_id', clientId).maybeSingle<Package>(),
    supabase.from('offers').select('*').eq('client_id', clientId).eq('active', true)
      .order('created_at', { ascending: false }).limit(1).maybeSingle<Offer>(),
    supabase.from('offer_requests').select('offer_id').eq('client_id', clientId),
    supabase.from('monthly_inputs').select('submitted').eq('client_id', clientId).eq('month', `${briefMonth}-01`)
      .maybeSingle<{ submitted: boolean }>(),
    loadMonthPosts(supabase, clientId, client.portal_mode === 'video' ? null : month),
  ]);
  const requested = new Set((requests ?? []).map((r: { offer_id: string }) => r.offer_id));

  return (
    <PortalShell
      active="naptar"
      base={ctx.base}
      userName={ctx.userName}
      clientName={client.name}
      clientRow={client}
      preview={ctx.mode === 'preview' ? { backHref: `/admin/clients/${clientId}?m=${month}` } : undefined}
    >
      <PortalView
        month={month}
        clientId={clientId}
        clientName={client.name}
        contactName={ctx.mode === 'client' ? ctx.userName : client.contact_name ?? ''}
        pkg={pkg ?? null}
        offer={offer ?? null}
        offerRequested={offer ? requested.has(offer.id) : false}
        posts={posts}
        videoMode={client.portal_mode === 'video'}
        mode={ctx.mode}
        basePath={ctx.base}
        brief={client.portal_mode === 'video' ? undefined : { month: briefMonth, state: brief?.submitted ? 'done' : brief ? 'draft' : 'none' }}
      />
    </PortalShell>
  );
}

// Alapból a következő hónap nyílik meg, ha abban már van ügyfélnek bemutatható
// (nem „Készülőben” állapotú) poszt, és az aktuális hónapban nincs jóváhagyásra váró.
async function pickDefaultMonth(
  supabase: NonNullable<Awaited<ReturnType<typeof getPortalCtx>>>['supabase'],
  clientId: string,
) {
  const cur = currentMonthKey();
  const next = shiftMonth(cur, 1);
  const n = monthRange(next);
  const c = monthRange(cur);
  const [{ count: readyNext }, { count: waitingCur }] = await Promise.all([
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('client_id', clientId)
      .gte('publish_date', n.start).lt('publish_date', n.end).neq('status', 'keszul'),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('client_id', clientId)
      .gte('publish_date', c.start).lt('publish_date', c.end).eq('status', 'var'),
  ]);
  return (readyNext ?? 0) > 0 && (waitingCur ?? 0) === 0 ? next : cur;
}

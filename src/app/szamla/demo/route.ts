import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { demoInvoices } from '@/lib/demo';

// Minta számla a demó felülethez. Csak adminnak, kitalált adatokkal.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL('/login', request.url));
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return new NextResponse('Nincs hozzáférés.', { status: 403 });

  const id = Number(request.nextUrl.searchParams.get('id'));
  const inv = demoInvoices().find((i) => i.id === id);
  if (!inv) return new NextResponse('Nincs ilyen számla.', { status: 404 });

  const ft = (n: number) => `${n.toLocaleString('hu-HU')} Ft`;
  const d = (s: string | null) => (s ? new Date(`${s}T12:00:00`).toLocaleDateString('hu-HU') : '');
  const net = 419000;
  const html = `<!DOCTYPE html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Minta számla ${inv.number}</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f2f2f2;margin:0;padding:24px;color:#111}
.page{max-width:760px;margin:0 auto;background:#fff;padding:40px;border-radius:8px}
.demo{background:#fff4c2;border:1px solid #ffd84d;padding:10px 14px;border-radius:6px;font-size:14px;margin-bottom:28px}
h1{font-size:26px;margin:0 0 4px}.muted{color:#666;font-size:14px}
.cols{display:flex;gap:24px;margin:28px 0;flex-wrap:wrap}.cols div{flex:1;min-width:220px;font-size:14px;line-height:1.6}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #eee}
th:last-child,td:last-child{text-align:right}.total{font-size:20px;font-weight:600;text-align:right;margin-top:18px}
</style></head><body><div class="page">
<div class="demo">Demó: ez egy kitalált minta számla. Élesben itt az ügyfél valódi, Billingóban kiállított számlája nyílik meg PDF-ben.</div>
<h1>Számla</h1><div class="muted">Számlaszám: ${inv.number}</div>
<div class="cols">
<div><b>Szállító</b><br>Contented Kft.<br>Balatonfüred<br>hello@contented.hu</div>
<div><b>Vevő</b><br>Bazsalikom Bisztró (kitalált cég)<br>Budapest</div>
<div><b>Kiállítva:</b> ${d(inv.date)}<br><b>Fizetési határidő:</b> ${d(inv.due)}<br><b>Fizetési mód:</b> átutalás</div>
</div>
<table><thead><tr><th>Megnevezés</th><th>Nettó</th><th>ÁFA</th><th>Bruttó</th></tr></thead>
<tbody><tr><td>Growth csomag, havi díj</td><td>${ft(net)}</td><td>27%</td><td>${ft(inv.total)}</td></tr></tbody></table>
<div class="total">Fizetendő: ${ft(inv.total)}</div>
</div></body></html>`;
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } });
}

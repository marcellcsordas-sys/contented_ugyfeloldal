-- Hirdetési számlák fül ügyfelenként kikapcsolható (pl. ahol nincs hirdetés)
alter table public.clients add column if not exists show_ad_invoices boolean not null default true;
update public.clients set show_ad_invoices = false where name = 'APPLiA' and not is_demo;

-- Ügyfelenkénti havi inspiráció a havi tervező elejére (ha nincs, az általános havi ötletek látszanak)
create table if not exists public.brief_inspirations (
  client_id uuid not null references public.clients(id) on delete cascade,
  month date not null,
  mood text,
  ideas jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (client_id, month)
);
alter table public.brief_inspirations enable row level security;
create policy "inspo admin all" on public.brief_inspirations for all using (public.is_admin()) with check (public.is_admin());
create policy "inspo client read" on public.brief_inspirations for select using (client_id = public.my_client_id());

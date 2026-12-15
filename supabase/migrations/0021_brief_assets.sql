-- Havi tervező: az ügyfél linket, képet vagy videót adhat hozzá a hónaphoz (max 10 db / hónap)
create table if not exists public.brief_assets (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  month date not null,
  kind text not null check (kind in ('link', 'image', 'video')),
  url text,            -- link esetén
  path text,           -- kép/videó esetén: <client_id>/brief/<hónap>/<uuid>.<ext>
  name text,
  size_bytes bigint,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_by_name text,
  created_at timestamptz not null default now(),
  check ((kind = 'link' and url ~* '^https?://' and path is null) or (kind <> 'link' and path is not null and url is null))
);
create index if not exists brief_assets_client_month_idx on public.brief_assets (client_id, month, created_at);
alter table public.brief_assets enable row level security;
create policy "bassets admin all" on public.brief_assets for all using (public.is_admin()) with check (public.is_admin());
create policy "bassets client read" on public.brief_assets for select using (client_id = public.my_client_id());
create policy "bassets client insert" on public.brief_assets for insert with check (
  client_id = public.my_client_id()
  and (path is null or path like public.my_client_id()::text || '/brief/%')
);
create policy "bassets client delete" on public.brief_assets for delete using (client_id = public.my_client_id());

-- Havi limit: legfeljebb 10 anyag ügyfelenként és hónaponként
create or replace function public.brief_assets_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.brief_assets where client_id = new.client_id and month = new.month) >= 10 then
    raise exception 'Egy hónapra legfeljebb 10 anyagot adhatsz hozzá.';
  end if;
  return new;
end $$;
revoke execute on function public.brief_assets_limit() from public, anon, authenticated;
drop trigger if exists brief_assets_limit on public.brief_assets;
create trigger brief_assets_limit before insert on public.brief_assets for each row execute function public.brief_assets_limit();

-- Tárhely: az ügyfél a saját brief/ mappájába tölthet fel képet vagy videót, és törölheti onnan
create policy media_client_brief_upload on storage.objects for insert
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = public.my_client_id()::text
    and (storage.foldername(name))[2] = 'brief'
    and lower(storage.extension(name)) in ('jpg','jpeg','png','webp','heic','heif','gif','mp4','mov','m4v','webm')
  );
create policy media_client_brief_delete on storage.objects for delete
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = public.my_client_id()::text
    and (storage.foldername(name))[2] = 'brief'
  );

-- Demó ügyfél: kitalált adatokkal feltöltött bemutató felület, amit csak az admin lát.
-- Ügyfél-felhasználó soha nem rendelhető hozzá.

alter table public.clients add column if not exists is_demo boolean not null default false;
create unique index if not exists clients_one_demo on public.clients ((true)) where is_demo;

-- Védelem: a demó ügyfélhez nem lehet profilt (belépő felhasználót) rendelni
create or replace function public.block_demo_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.client_id is not null and exists (select 1 from public.clients where id = new.client_id and is_demo) then
    raise exception 'A demó ügyfélhez nem lehet felhasználót rendelni';
  end if;
  return new;
end $$;
revoke execute on function public.block_demo_profile() from public, anon, authenticated;
drop trigger if exists profiles_block_demo on public.profiles;
create trigger profiles_block_demo before insert or update of client_id on public.profiles
  for each row execute function public.block_demo_profile();

-- Komment szerzője: belépett felhasználónál továbbra is a profilból jön (nem hamisítható).
-- Belépés nélkül (csak szerveroldali, adatbázis-szintű beszúrás, pl. a demó feltöltése) a megadott érték marad.
create or replace function public.set_comment_author()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  new.author_id := auth.uid();
  select full_name, role into new.author_name, new.author_role from public.profiles where id = auth.uid();
  return new;
end;
$$;

-- Demó visszaállítása: mindig az aktuális hónaphoz igazított, kitalált adatokkal tölt fel.
create or replace function public.reset_demo_client()
returns uuid language plpgsql security definer set search_path = public as $$
declare
  cid uuid;
  m date := date_trunc('month', now() at time zone 'Europe/Budapest')::date;
  pm date := (m - interval '1 month')::date;
  nm date := (m + interval '1 month')::date;
  p record;
  pid uuid;
  hn text[] := array['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Csak admin';
  end if;

  select id into cid from clients where is_demo;
  if cid is null then
    insert into clients (name, contact_name, is_demo) values ('Bazsalikom Bisztró', 'Kata', true) returning id into cid;
  end if;
  update clients set name = 'Bazsalikom Bisztró', contact_name = 'Kata', portal_mode = 'standard',
    billingo_partner_id = null, ad_invoices_url = null where id = cid;

  delete from posts where client_id = cid;
  delete from monthly_inputs where client_id = cid;
  delete from ad_reports where client_id = cid;
  delete from shop_reports where client_id = cid;
  delete from offer_requests where client_id = cid;
  delete from offers where client_id = cid;
  delete from activity_log where client_id = cid;

  insert into packages (client_id, name, monthly_fee, fee_note, since_label, contract_note, includes, terms, posts_quota, videos_quota, revisions_quota)
  values (cid, 'Growth csomag', 419000, '+ ÁFA, havonta számlázva', '2025. szeptember óta',
    'Határozatlan idejű, 30 napos felmondással.',
    array[
      'Havi 12 poszt Facebookra és Instagramra, ebből 4 rövid videó',
      'Havi tartalomnaptár és szövegírás, jóváhagyással',
      'Meta és Google hirdetéskezelés, havi riporttal',
      'AI-alapú kreatívgyártás és A/B tesztelés',
      'Havi 1 stratégiai egyeztetés (30 perc)'
    ],
    array[
      'Havonta 1 módosítási kör benne van a havidíjban: ebben az összes posztra egyszerre jelezheted a kéréseidet.',
      'Irányváltás (új téma, új koncepció) külön egyeztetés, és új munkának számít.',
      'Jóváhagyás 3 munkanapon belül. Ha addig nem jön visszajelzés, a publikálás csúszik.',
      'A következő havi brief és aktualitások a tárgyhónapot megelőző hónap 20-áig.',
      'A hirdetési keretet a havidíj nem tartalmazza, azt közvetlenül a Meta és a Google számlázza.'
    ], 12, 4, 1)
  on conflict (client_id) do update set name = excluded.name, monthly_fee = excluded.monthly_fee, fee_note = excluded.fee_note,
    since_label = excluded.since_label, contract_note = excluded.contract_note, includes = excluded.includes, terms = excluded.terms,
    posts_quota = excluded.posts_quota, videos_quota = excluded.videos_quota, revisions_quota = excluded.revisions_quota, updated_at = now();

  -- Előző hónap: minden poszt kiment
  -- Aktuális hónap: vegyes állapotok, hogy minden funkció látszódjon
  for p in
    select * from (values
      (1,  2,  'Instagram + Facebook', 'Poszt',  '4:5',  false, '/demo/post-01.jpg', 'Új reggeli menü', 'Új reggeli menüvel indulunk! 🍳 Minden nap 8-tól 11-ig várunk házi granolával, bazsalikomos tojásrántottával és frissen sült focacciával. Melyiket kóstolnád meg elsőként?', 'pub', 0),
      (2,  4,  'Instagram + Facebook', 'Poszt',  '4:5',  false, '/demo/post-02.jpg', 'A séf ajánlja', 'A séf kedvence ezen a héten: bazsalikomos rizottó pirított dióval és parmezánforgáccsal. Csak amíg a készlet tart, érdemes asztalt foglalni.', 'ok', 0),
      (3,  6,  'Instagram Reels',      'Reels',  '9:16', true,  '/demo/post-03.jpg', 'Egy nap a konyhán', 'Reggel hatkor még csend van. Fél nyolcra már illatozik a kenyér. Gyere velünk egy napra a konyhába, és nézd meg, hogyan készül minden, amit a tányérodon látsz.', 'ok', 0),
      (4,  9,  'Facebook',             'Poszt',  '4:5',  false, '/demo/post-04.jpg', 'Heti menü', 'Itt a heti menü! Hétfőtől péntekig leves, főétel és desszert már 2 990 Ft-tól. Elvitelre is kérheted, 11:30-tól.', 'var', 0),
      (5,  11, 'Instagram + Facebook', 'Poszt',  '4:5',  false, '/demo/post-05.jpg', '„A legjobb brunch a környéken.”', 'Kata szavai, nem a mieink. 💚 Köszönjük a sok kedves értékelést, minden egyes visszajelzést elolvasunk. Te jártál már nálunk hétvégén?', 'var', 0),
      (6,  13, 'Instagram Reels',      'Reels',  '9:16', true,  '/demo/post-06.jpg', 'Így készül a házi focaccia', '48 óra kovász, 3 perc videó. Megmutatjuk, hogyan lesz a lisztből és vízből a környék kedvenc focacciája. Mentsd el, ha otthon is kipróbálnád!', 'mod', 1),
      (7,  16, 'Facebook',             'Poszt',  '4:5',  false, '/demo/post-07.jpg', 'Céges ebéd 8–40 főre', 'Céges ebédet, csapatvacsorát szerveznél? 8 és 40 fő között külön termet és egyedi menüt adunk. Írj nekünk egy üzenetet, 24 órán belül küldjük az ajánlatot.', 'var', 0),
      (8,  18, 'Instagram + Facebook', 'Poszt',  '4:5',  false, '/demo/post-08.jpg', 'Bor és étel párban', 'Csütörtök esténként borpárosító vacsora a teraszon. Három fogás, három bor, egy helyi borász mesél hozzájuk. A helyek száma korlátozott.', 'var', 0),
      (9,  20, 'Instagram Reels',      'Reels',  '9:16', true,  '/demo/post-09.jpg', 'Ismerd meg a csapatot', 'Ő Marcsi, nálunk minden desszert az ő kezén megy át. Kérdezz tőle bátran kommentben, minden kérdésre válaszol!', 'keszul', 0),
      (10, 23, 'Instagram + Facebook', 'Poszt',  '4:5',  false, '/demo/post-10.jpg', 'Hétvégi brunch', 'Hétvégén is reggelizz velünk! Szombaton és vasárnap 9 és 14 óra között brunch menüvel várunk, gyerekeknek külön kínálattal.', 'keszul', 0),
      (11, 25, 'Instagram Reels',      'Reels',  '9:16', true,  null,                '3 tipp a tökéletes kávéhoz', 'Baristánk elárulja azt a három dolgot, amitől otthon is kávézós lesz a reggeli kávéd.', 'keszul', 0),
      (12, 27, 'Instagram + Facebook', 'Poszt',  '4:5',  false, null,                'Foglalj asztalt', 'Foglalj asztalt online, 30 másodperc alatt. A link a bióban vár.', 'keszul', 0)
    ) as t(num, day, platform, ctype, fmt, is_video, visual, headline, caption, status, revs)
  loop
    -- előző hónap
    insert into posts (client_id, number, platform, content_type, publish_date, format, is_video, visual_path, visual_headline, caption, status, revision_count)
    values (cid, p.num, p.platform, p.ctype, pm + (p.day - 1), p.fmt, p.is_video,
      coalesce(p.visual, '/demo/post-' || lpad(((p.num + 4) % 12 + 1)::text, 2, '0') || '.jpg'),
      p.headline, p.caption, 'pub', case when p.num in (3, 7) then 1 else 0 end);

    -- aktuális hónap
    insert into posts (client_id, number, platform, content_type, publish_date, format, is_video, visual_path, visual_headline, caption, status, revision_count,
      internal_note, caption_suggestion, caption_suggested_by, caption_suggested_at)
    values (cid, p.num, p.platform, p.ctype, m + (p.day - 1), p.fmt, p.is_video, p.visual, p.headline, p.caption, p.status::post_status, p.revs,
      case when p.num = 9 then 'Forgatás egyeztetve, Marcsival kedden 10-kor.' end,
      case when p.num = 7 then 'Céges ebédet, csapatvacsorát szerveznél? 8 és 40 fő között külön termet és egyedi menüt adunk, vegetáriánus és gluténmentes fogásokkal is. Írj nekünk, 24 órán belül küldjük az ajánlatot.' end,
      case when p.num = 7 then 'Kata' end,
      case when p.num = 7 then now() - interval '5 hours' end)
    returning id into pid;

    if p.num = 2 then
      insert into comments (post_id, author_name, author_role, body, created_at)
      values (pid, 'Kata', 'client', 'Szuper lett, mehet! 👏', now() - interval '2 days');
    elsif p.num = 4 then
      insert into comments (post_id, author_name, author_role, body, created_at)
      values (pid, 'Kata', 'client', 'A heti menü árát átírnátok 3 190 Ft-ra? Januártól emelünk.', now() - interval '20 hours'),
             (pid, 'Marci', 'admin', 'Persze, javítom a képen és a szövegben is, holnap délelőttre kész.', now() - interval '18 hours');
    elsif p.num = 6 then
      insert into comments (post_id, author_name, author_role, body, created_at, timecode)
      values (pid, 'Kata', 'client', 'Itt a végén a logó kicsit gyorsan eltűnik, hagyjuk fent 2 másodpercig?', now() - interval '1 day', 41.5),
             (pid, 'Marci', 'admin', 'Jó ötlet, a módosított verziót holnap feltöltjük.', now() - interval '22 hours', null);
    end if;
  end loop;

  -- Havi tervező: az aktuális hónapé elküldve, a következő hónapé félig kitöltve
  insert into monthly_inputs (client_id, month, answers, submitted, submitted_by_name, submitted_at, updated_at) values
  (cid, m, jsonb_build_object(
      'goal', 'Érdeklődők, foglalások, ajánlatkérések',
      'highlight', 'Céges ebédek és csapatvacsorák, valamint a hétvégi brunch.',
      'dates', jsonb_build_array(jsonb_build_object('date', (m + 17)::text, 'label', 'Borpárosító vacsora a teraszon')),
      'no_dates', false,
      'participation', jsonb_build_array('Fogadunk helyszíni fotózást vagy forgatást', 'Küldök saját fotót, videót'),
      'news', 'Új reggeli menü indul, és jön Marcsi, az új cukrászunk.',
      'feedback', 'Az előző havi videók nagyon tetszettek, ebből jöhet több.',
      'assets', 'https://drive.google.com/'),
    true, 'Kata', (pm + 17)::timestamptz + interval '10 hours', (pm + 17)::timestamptz + interval '10 hours'),
  (cid, nm, jsonb_build_object(
      'goal', 'Eladás, akció ösztönzése',
      'highlight', 'Ajándékkártya és az új szezonális menü.',
      'dates', jsonb_build_array(jsonb_build_object('date', (nm + 9)::text, 'label', 'Új szezonális menü bevezetése')),
      'no_dates', false,
      'participation', jsonb_build_array('Szerepelek videóban (reels, story, bemutató)')),
    false, null, null, now() - interval '3 hours');

  -- Hirdetési riportok (előző és aktuális hónap)
  insert into ad_reports (client_id, month, platform, spend, budget, impressions, reach, clicks, results, result_label, active_ads, summary,
    source, period_label, leads, leads_spend, engagements, new_followers, highlight, breakdown, intro, items, updated_at)
  select cid, x.mo, 'meta', round(186400 * x.k), 200000, round(148200 * x.k), round(61800 * x.k), round(2140 * x.k), round(57 * x.k),
    'Asztalfoglalás', 4,
    'A foglalási hirdetés hozta a legtöbb vendéget, egy foglalás átlagosan 1 990 Ft-ba került.' || chr(10) ||
    '312 új követő érkezett, többségük a környéken lakik vagy dolgozik.' || chr(10) ||
    'A focaccia videót több mint 18 ezren nézték meg.',
    'kézi', x.lbl, round(57 * x.k), round(113400 * x.k), round(9860 * x.k), round(312 * x.k),
    jsonb_build_object('title', 'Így készül a házi focaccia', 'subtitle', 'Instagram Reels', 'image_path', '/demo/post-06.jpg',
      'stats', jsonb_build_array(jsonb_build_object('value', '18 420', 'label', 'megtekintés'), jsonb_build_object('value', '1 284', 'label', 'interakció'), jsonb_build_object('value', '96', 'label', 'mentés')),
      'note', 'A hónap legtöbbet mentett tartalma: a nézők közel fele végignézte.'),
    jsonb_build_array(
      jsonb_build_object('label', 'Asztalfoglalás', 'spend', round(113400 * x.k), 'result', round(57 * x.k)::text || ' foglalás'),
      jsonb_build_object('label', 'Követőszerzés', 'spend', round(41000 * x.k), 'result', round(312 * x.k)::text || ' új követő'),
      jsonb_build_object('label', 'Videó elérés', 'spend', round(32000 * x.k), 'result', '18 420 megtekintés')),
    'Erős hónap: a foglalások száma nőtt, a foglalásonkénti költség csökkent.',
    jsonb_build_array(
      jsonb_build_object('name', 'Foglalj asztalt hétvégére', 'goal', 'Asztalfoglalás', 'spend', round(71200 * x.k), 'result', round(39 * x.k)::text || ' foglalás', 'cost', '1 826 Ft / foglalás', 'extra', '42 300 megjelenés · 2,1% átkattintás', 'star', true),
      jsonb_build_object('name', 'Céges ebéd ajánlat', 'goal', 'Asztalfoglalás', 'spend', round(42200 * x.k), 'result', round(18 * x.k)::text || ' ajánlatkérés', 'cost', '2 344 Ft / ajánlatkérés', 'extra', '21 900 megjelenés'),
      jsonb_build_object('name', 'Követőszerzés a környéken', 'goal', 'Új követők', 'spend', round(41000 * x.k), 'result', round(312 * x.k)::text || ' új követő', 'cost', '131 Ft / követő'),
      jsonb_build_object('name', 'Focaccia videó', 'goal', 'Videómegtekintés', 'spend', round(32000 * x.k), 'result', '18 420 megtekintés', 'cost', '1,7 Ft / megtekintés')),
    now() - interval '6 hours'
  from (values (pm, 1.0::numeric, hn[extract(month from pm)::int] || ' 1–' || extract(day from (m - 1))::text || '.'),
               (m, 0.42::numeric, hn[extract(month from m)::int] || ' 1–' || extract(day from now() at time zone 'Europe/Budapest')::text || '.')) as x(mo, k, lbl)
  union all
  select cid, x.mo, 'google', round(92800 * x.k), 100000, round(38600 * x.k), null, round(1720 * x.k), round(41 * x.k),
    'Asztalfoglalás', 3,
    'A „bisztró a közelemben” keresésekre a top 3-ban jelentünk meg.',
    'kézi', x.lbl, round(41 * x.k), round(70500 * x.k), 0, 0, null,
    jsonb_build_array(jsonb_build_object('label', 'Google keresés', 'spend', round(92800 * x.k), 'result', round(41 * x.k)::text || ' foglalás')),
    null,
    jsonb_build_array(
      jsonb_build_object('name', 'Bisztró a közelemben', 'goal', 'Keresési hirdetés', 'spend', round(54300 * x.k), 'result', round(27 * x.k)::text || ' foglalás', 'cost', '2 011 Ft / foglalás', 'star', true),
      jsonb_build_object('name', 'Brunch Budapest', 'goal', 'Keresési hirdetés', 'spend', round(24500 * x.k), 'result', round(10 * x.k)::text || ' foglalás'),
      jsonb_build_object('name', 'Céges ebéd', 'goal', 'Keresési hirdetés', 'spend', round(14000 * x.k), 'result', round(4 * x.k)::text || ' ajánlatkérés')),
    now() - interval '6 hours'
  from (values (pm, 1.0::numeric, hn[extract(month from pm)::int] || ' 1–' || extract(day from (m - 1))::text || '.'),
               (m, 0.42::numeric, hn[extract(month from m)::int] || ' 1–' || extract(day from now() at time zone 'Europe/Budapest')::text || '.')) as x(mo, k, lbl);

  -- Online rendelések (ajándékkártya, elviteles csomagok)
  insert into shop_reports (client_id, month, source, period_label, orders, revenue, net_sales, avg_order, channels, products, note, updated_at)
  select cid, x.mo, 'shopify', x.lbl, round(84 * x.k), round(1092000 * x.k), round(860000 * x.k), 13000,
    jsonb_build_array(
      jsonb_build_object('label', 'Instagram', 'orders', round(36 * x.k), 'revenue', round(468000 * x.k)),
      jsonb_build_object('label', 'Google', 'orders', round(27 * x.k), 'revenue', round(351000 * x.k)),
      jsonb_build_object('label', 'Közvetlen', 'orders', round(21 * x.k), 'revenue', round(273000 * x.k))),
    jsonb_build_array(
      jsonb_build_object('name', 'Ajándékkártya 10 000 Ft', 'orders', round(38 * x.k), 'revenue', round(380000 * x.k), 'unit', 'db'),
      jsonb_build_object('name', 'Brunch csomag két főre', 'orders', round(26 * x.k), 'revenue', round(416000 * x.k)),
      jsonb_build_object('name', 'Házi focaccia (elvitelre)', 'orders', round(20 * x.k), 'revenue', round(96000 * x.k))),
    'Az online rendelések harmada közvetlenül egy Instagram posztról érkezett.', now() - interval '6 hours'
  from (values (pm, 1.0::numeric, hn[extract(month from pm)::int] || ' 1–' || extract(day from (m - 1))::text || '.'), (m, 0.42::numeric, hn[extract(month from m)::int] || ' 1–' || extract(day from now() at time zone 'Europe/Budapest')::text || '.')) as x(mo, k, lbl);

  return cid;
end $$;
revoke execute on function public.reset_demo_client() from public, anon;
grant execute on function public.reset_demo_client() to authenticated;

select public.reset_demo_client();

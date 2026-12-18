-- Lapozós (carousel) posztok: a képek sorrendben. A visual_path marad a borító (= első kép).
alter table public.posts add column if not exists slides text[] not null default '{}';

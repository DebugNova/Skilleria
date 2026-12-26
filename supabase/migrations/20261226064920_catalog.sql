-- Phase 1. Repair forward: disable publication on the affected market first.
create table public.markets (
  slug text primary key check(slug ~ '^[a-z][a-z0-9-]{1,39}$'),
  name text not null, published boolean not null default false
);
create table public.localities (
  market text references public.markets(slug), slug text check(slug ~ '^[a-z][a-z0-9-]{1,39}$'),
  name text not null, published boolean not null default false, primary key (market,slug)
);
create table public.categories (
  slug text primary key check(slug in ('gig','part-time','full-time','contract','service','freelance')),
  name text not null, published boolean not null default false
);
create table public.market_categories (
  market text references public.markets(slug), category text references public.categories(slug),
  published boolean not null default false, enabled boolean not null default false,
  primary key (market,category), check(not enabled or published)
);
create index by_category on public.market_categories(category);
-- Public projection only. No contact, ownership, address or private fields.
create table public.catalog_entries (
  id integer generated always as identity primary key,
  market text not null, locality text not null, category text not null,
  title text not null check(length(trim(title)) between 1 and 100),
  hours text not null check(length(trim(hours)) between 1 and 80),
  pay_paise integer not null check(pay_paise > 0),
  currency text not null default 'INR' check(currency = 'INR'),
  unit text not null check(unit in ('hour','shift','month','milestone')),
  verified_business boolean not null default false,
  starts_at timestamptz not null, posted_at timestamptz not null default now(),
  expires_at timestamptz not null check(expires_at > posted_at),
  published boolean not null default false,
  foreign key(market,locality) references public.localities(market,slug),
  foreign key(market,category) references public.market_categories(market,category)
);
create index by_market on public.catalog_entries(market,id desc) where published;
create index by_locality on public.catalog_entries(market,locality);
create index by_kind on public.catalog_entries(market,category,starts_at);

alter table public.markets enable row level security;
alter table public.localities enable row level security;
alter table public.categories enable row level security;
alter table public.market_categories enable row level security;
alter table public.catalog_entries enable row level security;
create policy public_markets on public.markets for select to anon, authenticated using (published);
create policy public_categories on public.categories for select to anon, authenticated using (published);
create policy public_localities on public.localities for select to anon, authenticated using
  (published and exists (select from public.markets m where m.slug=market));
create policy public_settings on public.market_categories for select to anon, authenticated using
  (published and exists (select from public.markets m where m.slug=market)
    and exists (select from public.categories c where c.slug=category));
create policy public_listings on public.catalog_entries for select to anon, authenticated using
  (published and posted_at <= now() and expires_at > now()
   and exists (select from public.market_categories mc where mc.market=catalog_entries.market and mc.category=catalog_entries.category and mc.enabled)
   and exists (select from public.localities l where l.market=catalog_entries.market and l.slug=catalog_entries.locality));

revoke all on public.markets, public.localities, public.categories, public.market_categories,
  public.catalog_entries from public, anon, authenticated;
revoke all on sequence public.catalog_entries_id_seq from public, anon, authenticated;
grant select on public.markets, public.localities, public.categories, public.market_categories,
  public.catalog_entries to anon, authenticated;

insert into public.markets values ('guwahati','Guwahati',true);
insert into public.localities values ('guwahati','gs-road','GS Road',true),
  ('guwahati','dispur','Dispur',true),('guwahati','beltola','Beltola',true),
  ('guwahati','paltan-bazar','Paltan Bazar',true),('guwahati','ganeshguri','Ganeshguri',true);
insert into public.categories values ('gig','Gig',true),('part-time','Part-time',true),
  ('full-time','Full-time',true),('contract','Skilled contract',true),
  ('service','Local service',true),('freelance','Freelance',true);
insert into public.market_categories select 'guwahati',slug,true,false from public.categories;

create function public.search_catalog(q text, area text, kind text, after_id integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with matches as (
    select id, title, hours, pay_paise, unit, locality, category, posted_at, verified_business
    from public.catalog_entries e
    where market='guwahati' and char_length(q) <= 80 and (area='' or locality=area)
      and (after_id is null or id < after_id)
      and strpos(lower(title),lower(q))>0
      and case when kind in ('all','week') then category in ('gig','part-time','full-time','contract')
               else category=kind end
      and (kind <> 'week' or (starts_at >= now() and
           starts_at < (date_trunc('week',now() at time zone 'Asia/Kolkata') + interval '7 days') at time zone 'Asia/Kolkata'))
    order by id desc limit 13
  )
  select jsonb_build_object(
    'available',exists(select from public.markets where slug='guwahati'),
    'areas',coalesce((select jsonb_agg(slug order by name) from public.localities where market='guwahati'),'[]'),
    'items',coalesce((select jsonb_agg(to_jsonb(m) order by id desc) from matches m),'[]'))
$$;
revoke all on function public.search_catalog(text,text,text,integer) from public,anon,authenticated;
grant execute on function public.search_catalog(text,text,text,integer) to anon,authenticated;

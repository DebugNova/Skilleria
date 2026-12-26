-- Development only. To contain an incident revoke both RPCs and their private
-- entry points, preserve the evidence and repair forward.
create schema work_private;
revoke all on schema work_private from public,anon,authenticated;
grant usage on schema work_private to anon,authenticated;
set local search_path=work_private,identity_private,pg_catalog;

create table jobs (
  id uuid primary key default gen_random_uuid(), team uuid not null references teams,
  terms jsonb not null, state text not null default 'draft'
    check(state in ('draft','pending','rejected','open','paused','closed','cancelled')),
  version int not null default 1, posted timestamptz, filled timestamptz, reason text,
  reviewer uuid references staff
);
create index team_jobs on jobs(team);
create index board on jobs(state,posted desc);
create index job_reviewer on jobs(reviewer);
create table applications (
  id uuid primary key default gen_random_uuid(), job uuid not null references jobs,
  person uuid not null references accounts, version int not null default 1,
  state text not null default 'submitted' check(state in
   ('submitted','shortlisted','interview','interviewYes','interviewNo','offered','reserve',
    'accepted','withdrawn','rejected','declined','cancelled','complete','hired')),
  applied jsonb not null, cv uuid references documents on delete set null,
  proof uuid, portfolio text, qualification text, meeting timestamptz,
  offers jsonb not null default '[]', agreed jsonb, blocked boolean not null default false,
  unique(job,person)
);
create index my_applications on applications(person);
create index shared_cv on applications(cv);
create table shifts (
  id uuid primary key default gen_random_uuid(), application uuid not null references applications,
  slot tstzrange not null, state text not null default 'confirmed' check(state in
    ('confirmed','present','out','correction','absent','complete','cancelled')),
  pin bytea, until_at timestamptz, arrived timestamptz, departed timestamptz,
  minutes int check(minutes between 1 and 1440), worker_ok boolean default false,
  team_ok boolean default false, wage text check(wage in ('due','paid','acknowledged','disputed')),
  unique(application,slot)
);
create table records (
  id uuid primary key default gen_random_uuid(), application uuid unique not null references applications,
  outcome text not null check(outcome in ('complete','hired')), issued timestamptz not null default now(),
  visible boolean not null default true
);
alter table applications add foreign key(proof) references records;
create index selected_record on applications(proof);
create table events (
  id bigint primary key references audit, job uuid references jobs,
  application uuid references applications, shift uuid references shifts, detail text
);
create index job_events on events(job);
create index application_events on events(application);
create index shift_events on events(shift);
create table issues (
  id uuid primary key default gen_random_uuid(), job uuid not null references jobs,
  application uuid references applications, shift uuid references shifts, kind text not null,
  reason text not null, reporter uuid not null references accounts, reviewer uuid references staff,
  decision text, version int not null default 1
);
create index job_issues on issues(job);
create index issue_apps on issues(application);
create index issue_shift on issues(shift);
create index issue_reporter on issues(reporter);
create index issue_reviewer on issues(reviewer);
create table preferences (
  person uuid primary key references accounts, discover boolean not null default false,
  available_from timestamptz, available_to timestamptz, searches jsonb default '[]'
);
create table favourites (
  person uuid references accounts, job uuid references jobs, primary key(person,job)
);
create index liked_job on favourites(job);
create table shortlist (
  team uuid references teams, person uuid references accounts, primary key(team,person)
);
create index listed_person on shortlist(person);
do $rls$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname='work_private' loop
    execute format('alter table work_private.%I enable row level security',r.tablename);
  end loop;
end
$rls$;
revoke all on all tables in schema work_private from public,anon,authenticated;
revoke all on all sequences in schema work_private from public,anon,authenticated;

create function manages(t teams, who uuid) returns boolean language sql stable set search_path='' as $$
 select identity_private.badge(t)='approved' and t.valid_until>now() and
   (t.owner=who or exists(select from identity_private.members m where m.team=t.id and m.person=who and not m.revoked))
$$;
create function independent(t teams, who uuid) returns boolean language sql stable set search_path='' as $$
 select t.owner<>who and not exists(select from identity_private.members m where m.team=t.id and m.person=who)
$$;
create function clean(s text) returns boolean language sql immutable set search_path='' as $$
 select length(trim(s)) between 1 and 500 and s !~* '(@|[<>]|[0-9]([ .()+-]*[0-9]){6}|https?://|www\.)'
$$;
-- All instants from datetime-local fields are interpreted in India.
create function instant(s text) returns timestamptz language plpgsql immutable strict set search_path='' as $$
begin
 if s !~ '^\d{4}-\d\d-\d\dT[0-2]\d:[0-5]\d$' then raise exception 'INVALID'; end if;
 return s::timestamp at time zone 'Asia/Kolkata';
end $$;
create function slots(d jsonb) returns setof tstzrange language sql stable set search_path=pg_catalog,work_private as $$
 select tstzrange(instant(d->>'start')+n*interval '24 hours',instant(d->>'end')+n*interval '24 hours','[)')
 from generate_series(0,case when d->>'kind'='part-time' then (d->>'weeks')::int*7-1
   when d->>'kind'='contract' then (d->>'lastDay')::date-(d->>'start')::date else 0 end) n
 where d->>'kind'<>'part-time' or (
   (d->>'days') like '%'||extract(isodow from (d->>'start')::timestamp+n*interval '1 day')::text||'%'
   and to_char((d->>'start')::timestamp+n*interval '1 day','YYYY-MM-DD')<>coalesce(d->>'skip',''))
$$;
create function validate(d jsonb) returns void language plpgsql stable
set search_path=pg_catalog,work_private,pg_temp as $$
declare
 k text:=d->>'kind'; f text;
 required text[]:=array['title','duties','eligibility','responsible','area','experience','cycle','cancellation'];
 allowed text[]:=array['kind','unit','pay','seats','start','end','deadline','remote'];
 st timestamptz:=instant(d->>'start'); en timestamptz:=instant(d->>'end');
begin
 if k='gig' then
   required:=required||array['travel'];
   allowed:=allowed||array['break','cutoff','payDate','urgent'];
   if not coalesce((d->>'break')::int between 0 and 719 and (d->>'break')::int*interval '1 minute'<en-st
    and instant(d->>'cutoff')<=st and instant(d->>'payDate')>=en and d->>'urgent' in ('yes','no')
    and d->>'unit' in ('shift','hour'),false) then raise exception 'INVALID'; end if;
 elsif k='part-time' then
   allowed:=allowed||array['days','weeks','skip'];
   if not coalesce((d->>'weeks')::int between 1 and 26 and (d->>'days') ~ '^[1-7]{1,7}$'
     and (d->>'days') !~ '([1-7]).*\1' and strpos(d->>'days',extract(isodow from (d->>'start')::timestamp)::text)>0
     and d->>'unit' in ('hour','shift','month'),false) then raise exception 'INVALID'; end if;
   if d?'skip' and (d->>'skip' !~ '^\d{4}-\d\d-\d\d$' or
     (select count(*) from slots(d))<>length(d->>'days')*(d->>'weeks')::int-1
     or not exists(select from slots(d))) then raise exception 'INVALID'; end if;
 elsif k='full-time' then
   if extract(isodow from (d->>'start')::date)>5 then raise exception 'INVALID'; end if;
   required:=required||array['probation','benefits','workplace'];
   allowed:=allowed||array['maxPay'];
   if not coalesce((d->>'maxPay')::bigint between (d->>'pay')::bigint and 10000000000 and d->>'unit'='month',false)
     then raise exception 'INVALID'; end if;
 elsif k='contract' then
   allowed:=allowed||array['lastDay'];
   if ((d->>'lastDay')::date-(d->>'start')::date between 0 and 180) is not true then raise exception 'INVALID'; end if;
   required:=required||array['scope','certificate','safety','supervisor'];
   if not coalesce(d->>'unit' in ('hour','shift','contract') and length(trim(d->>'certificate'))>=3
      and lower(trim(d->>'certificate')) not in ('none','n/a','nil'),false) then raise exception 'INVALID'; end if;
 else raise exception 'INVALID'; end if;
 foreach f in array required loop
   if clean(d->>f) is not true then raise exception 'INVALID'; end if;
 end loop;
 if exists(select from jsonb_each(d) where not key=any(allowed||required) or jsonb_typeof(value) not in ('string','number'))
   or not coalesce(st>now() and en>st and en-st<=interval '12 hours'
    and instant(d->>'deadline') between now() and st and (d->>'seats')::int between 1 and 100
    and (d->>'pay')::bigint between 1 and 10000000000 and d->>'remote' in ('yes','no')
    and d->>'experience' in ('entry','experienced')
    and exists(select from public.localities l join public.markets m on m.slug=l.market
      join public.market_categories c on c.market=l.market join public.categories b on b.slug=c.category
      where m.slug='guwahati' and l.slug=d->>'area' and c.category=k and l.published and m.published and c.published and b.published),false)
    then raise exception 'INVALID'; end if;
end $$;

create function seats(j uuid) returns int language sql stable set search_path='' as $$
 select count(*)::int from work_private.applications where job=j and state in ('accepted','complete','hired')
$$;
create function status(j jobs) returns text language sql stable set search_path=pg_catalog,work_private as $$
 select case when j.state in ('open','paused') and instant(j.terms->>'deadline')<=now() then 'expired'
   when j.state='open' and seats(j.id)>=(j.terms->>'seats')::int then 'filled' else j.state end
$$;
create function listing(j jobs,t teams) returns jsonb language sql stable set search_path=pg_catalog,work_private as $$
 select jsonb_build_object('id',j.id,'label',case when clean(t.label) then t.label else '—' end,'terms',j.terms,'version',j.version,'posted',j.posted,
   'remaining',(j.terms->>'seats')::int-seats(j.id),'state',status(j),'valid',t.valid_until)
$$;
create function available(j jobs,t teams) returns boolean language sql stable
set search_path=pg_catalog,work_private,identity_private as $$
 select status(j)='open' and badge(t)='approved' and t.valid_until>now()
 and exists(select from public.localities l join public.markets m on m.slug=l.market
  join public.market_categories c on c.market=l.market join public.categories b on b.slug=c.category
  where m.slug='guwahati' and l.slug=j.terms->>'area' and c.category=j.terms->>'kind'
    and l.published and m.published and c.published and b.published)
$$;
create function browse() returns jsonb language sql stable security definer
set search_path=pg_catalog,work_private,identity_private,pg_temp as $$
 select coalesce(jsonb_agg(listing(j,t) order by j.posted desc),'[]')
 from jobs j join teams t on t.id=j.team where j.state='open' and available(j,t)
$$;
create function public.work_board_v1() returns jsonb language sql stable security invoker set search_path='' as $$
 select work_private.browse()
$$;


-- A recurring permanent role reserves weekdays from its first shift onwards.
create function overlaps_work(x jsonb,y jsonb) returns boolean language plpgsql stable
set search_path=pg_catalog,work_private as $$
declare first_day date; last_day date; z jsonb; a_slot tstzrange;
begin
 if x->>'kind'='full-time' and y->>'kind'='full-time' then
   return exists(select from generate_series(-1,1) n where
     tstzrange(instant(x->>'start'),instant(x->>'end')) &&
     tstzrange(instant(y->>'start')+((x->>'start')::date-(y->>'start')::date+n)*interval '24 hours',
       instant(y->>'end')+((x->>'start')::date-(y->>'start')::date+n)*interval '24 hours'));
 end if;
 if y->>'kind'='full-time' then z:=y; y:=x; x:=z; end if;
 if x->>'kind'='full-time' then
   for a_slot in select * from slots(y) loop
     first_day:=(lower(a_slot) at time zone 'Asia/Kolkata')::date;
     last_day:=(x->>'start')::date;
     if exists(select from generate_series(-1,1) n where first_day+n>=last_day and extract(isodow from first_day+n)<=5
       and a_slot && tstzrange(instant(x->>'start')+(first_day+n-last_day)*interval '24 hours',
          instant(x->>'end')+(first_day+n-last_day)*interval '24 hours')) then return true; end if;
   end loop;
   return false;
 end if;
 return exists(select from slots(x) u,slots(y) v where u && v);
end $$;
create function matches(d jsonb,f jsonb) returns boolean language sql stable set search_path=pg_catalog,work_private as $$
 select strpos(lower(concat_ws(' ',d->>'title',d->>'duties')),lower(coalesce(f->>'q','')))>0
 and (coalesce(f->>'kind','all')='all' or f->>'kind'=d->>'kind' or
  (f->>'kind'='week' and (d->>'start')::timestamp<date_trunc('week',now() at time zone 'Asia/Kolkata')+interval '7 days'))
 and not exists(select from unnest(array['unit','experience','area','remote']) k where coalesce(f->>k,'')<>'' and f->>k<>d->>k)
 and (coalesce(f->>'day','')='' or exists(select from slots(d) u where to_char(lower(u) at time zone 'Asia/Kolkata','YYYY-MM-DD')=f->>'day'))
 and (coalesce(f->>'duration','')='' or (instant(d->>'end')-instant(d->>'start')<=interval '6 hours')=(f->>'duration'='short'))
$$;
-- Consent withdrawal stops discovery and optional alerts even after re-enabling updates.
create function stop_sharing() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.choice in ('withdraw','close') then
   update work_private.preferences set discover=false,searches='[]' where person=new.person;
   update work_private.records set visible=false where application in
      (select id from work_private.applications where person=new.person);
 end if;
 return new;
end $$;
create trigger end_discovery after insert on identity_private.consents for each row execute function stop_sharing();

create function history(aid uuid) returns jsonb language sql stable
set search_path=pg_catalog,work_private,identity_private as $$
 select coalesce(jsonb_agg(jsonb_build_object('cmd',h.command,'worker',h.actor=(select person from applications where id=aid),'at',h.recorded,'detail',e.detail,
  'before',h.before_state,'after',h.after_state) order by h.id),'[]')
 from events e join audit h on h.id=e.id where e.application=aid and h.command not in ('reportWork','claimIssue')
$$;
create function proof_of(r records) returns jsonb language sql stable
set search_path=pg_catalog,work_private,identity_private as $$
 select jsonb_build_object('id',r.id,'label',case when clean(t.label) then t.label else '—' end,'title',a.agreed->>'title','kind',a.agreed->>'kind',
   'outcome',r.outcome,'issued',r.issued,'visible',r.visible)
 from applications a join jobs j on j.id=a.job join teams t on t.id=j.team where a.id=r.application
$$;
create function snapshot(me uuid, moderator boolean) returns jsonb language sql stable
set search_path=pg_catalog,work_private,identity_private as $$
 select jsonb_build_object(
 'jobs',coalesce((select jsonb_agg(listing(j,t)||jsonb_build_object('team',j.team,'reason',j.reason,
    'mine',manages(t,me),'claimed',j.reviewer=me,'filled',j.filled,'completed',(select count(*) from applications b where b.job=j.id and b.state='complete'),
    'cancelled',(select count(*) from applications b where b.job=j.id and b.state in ('withdrawn','cancelled'))) order by j.posted desc)
   from jobs j join teams t on t.id=j.team where manages(t,me)
   or (moderator and j.state='pending' and independent(t,me) and (j.reviewer is null or j.reviewer=me))),'[]'),
 'apps',coalesce((select jsonb_agg((to_jsonb(a)-'person'-'proof'-'cv')||jsonb_build_object(
    'mine',a.person=me,'listing',listing(j,t),'cv',case when not a.blocked then doc.body end,
    'proof',case when r.visible and not a.blocked then proof_of(r) end,
    'events',history(a.id),'candidate',left(a.id::text,8),'shifts',coalesce((select jsonb_agg((to_jsonb(s)-'pin'-'slot')||jsonb_build_object('start',lower(s.slot),'end',upper(s.slot)) order by lower(slot)) from shifts s where s.application=a.id),'[]')))
   from applications a join jobs j on j.id=a.job join teams t on t.id=j.team
   left join documents doc on doc.id=a.cv left join records r on r.id=a.proof
   where a.person=me or manages(t,me)),'[]'),
 'records',coalesce((select jsonb_agg(proof_of(r)) from records r join applications a on a.id=r.application where a.person=me),'[]'),
 'prefs',(select to_jsonb(p) from preferences p where p.person=me),
 'saved',coalesce((select jsonb_agg(job) from favourites where person=me),'[]'),
 'talent',coalesce((select jsonb_agg(jsonb_build_object('id',p.person,'profile',passport(a.profile,a.visible),
   'start',p.available_from,'end',p.available_to,'teams',array(select s.team from shortlist s join teams t on s.team=t.id
     where s.person=p.person and manages(t,me))))
   from preferences p join accounts a on a.id=p.person where p.discover and a.eligible and not a.restricted
    and a.closure is null and p.available_to>now() and exists(select from teams t where manages(t,me) and independent(t,p.person)
     and not exists(select from applications b join jobs j on j.id=b.job where j.team=t.id and b.person=p.person and b.blocked))),'[]'),
 'issues',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'version',i.version,
   'claimed',i.reviewer=me,'title',j.terms->>'title','evidence',case when i.reviewer=me then
     jsonb_build_object('reason',i.reason,'terms',coalesce(a.agreed,j.terms),'events',history(i.application),
        'shift',(to_jsonb(s)-'pin'-'slot')||jsonb_build_object('start',lower(s.slot),'end',upper(s.slot))) end))
   from issues i join jobs j on j.id=i.job join teams t on t.id=j.team
   left join applications a on a.id=i.application left join shifts s on s.id=i.shift
   where moderator and i.decision is null and independent(t,me) and me<>i.reporter and a.person is distinct from me
     and (i.reviewer is null or i.reviewer=me)),'[]'))
$$;

create function act(cmd text,p jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,work_private,identity_private,pg_temp as $$
declare
 me uuid:=auth.uid(); w jsonb:=perform_action('load','{}'); moderator boolean:=w->>'authority' is not null;
 rid uuid:=(p->>'request')::uuid; fp bytea:=token_hash('work:'||cmd||p::text);
 j jobs; t teams; a applications; s shifts; i issues;
 d jsonb:=p->'terms'; note text:=nullif(trim(p->>'note'),''); prev text; nxt text;
 member_ok boolean; own boolean; ev bigint; recipient_id uuid;
begin
 if (w#>>'{account,eligible}')::boolean is not true or (w#>>'{account,restricted}')::boolean
    or w#>>'{account,closure}' is not null then raise exception 'DENIED'; end if;
 if cmd='load' then return snapshot(me,moderator); end if;
 if cmd is null or rid is null or octet_length(p::text)>14000 or length(note)>500 then raise exception 'INVALID'; end if;
 if exists(select from audit h where h.actor=me and h.request=rid) then
   if not exists(select from audit h where h.actor=me and h.request=rid and h.fingerprint=fp)
     then raise exception 'CONFLICT'; end if;
   return '{}';
 end if;
 if (select count(*) from audit h where h.actor=me and recorded>now()-interval '1 minute')>=90 then raise exception 'LIMIT'; end if;

 if cmd not in ('approve','rejectJob','closeJob','cancelJob','reject','message','reportWork','withdrawApp','release','correct','noShow','dispute','resolve') then note:=null; end if;
 if cmd in ('message','reject','release','withdrawApp','correct','dispute','noShow','resolve') and clean(note) is not true then raise exception 'INVALID'; end if;
 if cmd in ('discover','saveSearch','removeSearch','hideProof','showProof') and (p?'team' or p?'job') then raise exception 'INVALID'; end if;
 if p?'job' then
   select * into j from jobs where id=(p->>'job')::uuid for update;
   if not found then raise exception 'DENIED'; end if;
 end if;
 if j.id is not null or p?'team' then
   select * into t from teams where id=coalesce(j.team,(p->>'team')::uuid) for share;
   if not found then raise exception 'DENIED'; end if;
   member_ok:=manages(t,me);
 end if;
 if p?'shift' and cmd not in ('code','in','out','correct','confirm','noShow','paid','acknowledge','dispute') then raise exception 'INVALID'; end if;
 if p?'app' then
   select * into a from applications where id=(p->>'app')::uuid and job=j.id for update;
   if not found then raise exception 'DENIED'; end if;
   own:=a.person=me;
   if (own or member_ok) is not true then raise exception 'DENIED'; end if;
   if a.version is distinct from (p->>'version')::int then raise exception 'STALE'; end if;
   if p?'shift' then
     select * into s from shifts where id=(p->>'shift')::uuid and application=a.id for update;
     if not found then raise exception 'DENIED'; end if;
   end if;
 elsif j.id is not null and j.version is distinct from (p->>'version')::int then raise exception 'STALE'; end if;

 if cmd in ('draft','edit','duplicate','submitJob','approve','rejectJob','pause','resumeJob','closeJob','cancelJob') then
   if p?'app' or (cmd='draft')<>(j.id is null) then raise exception 'INVALID'; end if;
   if cmd in ('approve','rejectJob') then
     if (moderator and independent(t,me) and j.state='pending' and badge(t)='approved') is not true then raise exception 'DENIED'; end if;
     if note is null or not clean(note) then raise exception 'INVALID'; end if;
   elsif member_ok is not true then raise exception 'DENIED'; end if;
   prev:=j.state;
   if cmd in ('draft','duplicate') then
     if cmd='duplicate' then d:=j.terms; end if;
     if cmd='draft' then perform validate(d); end if;
     insert into jobs(team,terms) values(t.id,d) returning * into j;
   else
     if cmd='edit' and j.state in ('draft','rejected','paused') and seats(j.id)=0 then
       perform validate(d);
       if exists(select from applications where job=j.id and state not in ('withdrawn','rejected','cancelled','declined')) then raise exception 'CONFLICT'; end if;
       j.terms:=d; j.state:='draft'; j.reviewer:=null;
     elsif cmd='submitJob' and j.state='draft' then perform validate(j.terms); j.state:='pending';
     elsif cmd='approve' then if not clean(t.label) then raise exception 'INVALID'; end if; perform validate(j.terms); j.posted:=now(); j.state:='open'; j.reviewer:=me;
     elsif cmd='rejectJob' then j.state:='rejected'; j.reviewer:=me;
     elsif cmd='pause' and j.state='open' then j.state:='paused';
     elsif cmd='resumeJob' and j.state='paused' then perform validate(j.terms); j.state:='open';
     elsif cmd in ('cancelJob','closeJob') and j.state in ('open','paused','pending','draft','rejected') and note is not null then
       if exists(select from applications where job=j.id and state='accepted') then raise exception 'CONFLICT'; end if;
       j.state:=case when cmd='cancelJob' then 'cancelled' else 'closed' end;
       update applications set state='cancelled',version=version+1 where job=j.id and state in
         ('submitted','shortlisted','interview','interviewYes','interviewNo','offered','reserve');
     else raise exception 'INVALID'; end if;
     update jobs set version=version+1,state=j.state,terms=j.terms,posted=j.posted,reason=note,reviewer=j.reviewer where id=j.id;
   end if;
   nxt:=j.state; recipient_id:=t.owner;
 elsif cmd='apply' then
   if a.id is not null or (available(j,t) and independent(t,me) and j.reviewer is distinct from me) is not true then raise exception 'DENIED'; end if;
   if j.terms->>'kind'='contract' and not exists(select from accounts ac where ac.id=me
       and lower(j.terms->>'certificate')=any(regexp_split_to_array(lower(ac.profile->>'certifications'),'\s*,\s*')))
     then raise exception 'QUALIFICATION'; end if;
   if p->>'cv' is not null and not exists(select from documents where id=(p->>'cv')::uuid and person=me and team is null)
    then raise exception 'DENIED'; end if;
   if p->>'proof' is not null and not exists(select from records rr join applications aa on aa.id=rr.application
      where rr.id=(p->>'proof')::uuid and aa.person=me and rr.visible) then raise exception 'DENIED'; end if;
   insert into applications(job,person,applied,cv,proof,portfolio,qualification)
    values(j.id,me,j.terms,(p->>'cv')::uuid,(p->>'proof')::uuid,
      case when p->>'portfolio'='yes' then passport(w#>'{account,profile}',array['portfolio'])->>'portfolio' end,
      j.terms->>'certificate') returning * into a;
   nxt:=a.state; recipient_id:=t.owner;
 elsif cmd in ('discover','saveSearch','removeSearch','favourite','unfavourite','addTalent','removeTalent','hideProof','showProof') then
   if a.id is not null then raise exception 'INVALID'; end if;
   if cmd='discover' then
     if (jsonb_typeof(p->'discover')='boolean' and (p->>'discover'='false' or
       instant(p->>'from')<instant(p->>'to') and instant(p->>'to')>now())) is not true then raise exception 'INVALID'; end if;
     insert into preferences(person,discover,available_from,available_to)
       values(me,(p->>'discover')::boolean,instant(p->>'from'),instant(p->>'to'))
       on conflict(person) do update set discover=excluded.discover,available_from=excluded.available_from,available_to=excluded.available_to;
   elsif cmd in ('saveSearch','removeSearch') then
     if jsonb_typeof(p->'filter') is distinct from 'object' or octet_length((p->'filter')::text)>600 then raise exception 'INVALID'; end if;
     if exists(select from jsonb_each(p->'filter') where key not in ('kind','q','area','unit','remote','experience','duration','day')
       or jsonb_typeof(value)<>'string') then raise exception 'INVALID'; end if;
     insert into preferences(person) values(me) on conflict do nothing;
     if cmd='saveSearch' then
       update preferences set searches=searches||jsonb_build_array(p->'filter') where person=me
        and jsonb_array_length(searches)<10 and not exists(select from jsonb_array_elements(searches) f where f=p->'filter');
       if not found then raise exception 'LIMIT'; end if;
     else update preferences set searches=coalesce((select jsonb_agg(f) from jsonb_array_elements(searches) f where f<>p->'filter'),'[]') where person=me;
     end if;
   elsif cmd='favourite' and available(j,t) then insert into favourites values(me,j.id);
   elsif cmd='unfavourite' then delete from favourites where person=me and job=j.id;
   elsif cmd in ('addTalent','removeTalent') and member_ok then
     if cmd='addTalent' then
       insert into shortlist select t.id,ac.id from accounts ac join preferences pf on pf.person=ac.id
        where ac.id=(p->>'person')::uuid and pf.discover and pf.available_to>now()
         and not exists(select from applications b join jobs x on x.id=b.job where x.team=t.id and b.person=ac.id and b.blocked) and ac.eligible and ac.closure is null and not ac.restricted and independent(t,ac.id);
       if not found then raise exception 'DENIED'; end if;
     else delete from shortlist where team=t.id and person=(p->>'person')::uuid; end if;
   elsif cmd in ('hideProof','showProof') then
     update records set visible=cmd='showProof' where id=(p->>'record')::uuid and application in(select id from applications where person=me);
     if not found then raise exception 'DENIED'; end if;
   else raise exception 'DENIED'; end if;
 elsif cmd in ('claimIssue','resolve') then
   select * into i from issues where id=(p->>'issue')::uuid and decision is null for update;
   if not found or not moderator or j.id is not null or me=i.reporter or i.version is distinct from (p->>'version')::int then raise exception 'DENIED'; end if;
   select * into j from jobs where id=i.job for update;
   select * into t from teams where id=j.team for share;
   select * into a from applications where id=i.application for update;
   if not independent(t,me) or a.person=me then raise exception 'DENIED'; end if;
   if cmd='claimIssue' and i.reviewer is null then
     update issues set reviewer=me,version=version+1 where id=i.id;
   elsif cmd='resolve' and i.reviewer=me and note is not null then
     update issues set decision=note,version=version+1 where id=i.id;
     if i.kind='noShow' then
       if p->>'decision'='excuse' then
         update shifts set state='confirmed' where id=i.shift and state='absent';
       elsif p->>'decision'='uphold' then
         update shifts set state='cancelled' where id=i.shift and state='absent';
         if not exists(select from shifts where application=a.id and state<>'cancelled') then
           update applications set state='cancelled' where id=a.id;
         elsif not exists(select from shifts where application=a.id and state not in ('complete','cancelled')) then
           update applications set state='complete' where id=a.id;
           insert into records(application,outcome) values(a.id,'complete') on conflict(application) do nothing;
         end if;
       else raise exception 'INVALID'; end if;
     elsif i.kind='dispute' then
       update shifts set wage='due' where id=i.shift and wage='disputed';
     end if;
     update applications set version=version+1 where id=a.id;
     recipient_id:=i.reporter;
   else raise exception 'DENIED'; end if;
 elsif cmd='reportWork' then
   if note is null or (case when a.id is null then available(j,t) else own or member_ok end) is not true then raise exception 'DENIED'; end if;
   if (select count(*) from issues where reporter=me and decision is null)>=5 then raise exception 'LIMIT'; end if;
   insert into issues(job,application,reporter,kind,reason) values(j.id,a.id,me,cmd,note);
 elsif a.id is not null and (own or member_ok) then
   prev:=a.state;
   recipient_id:=case when own then t.owner else a.person end;
   if cmd='block' then a.blocked:=true;
   elsif cmd='message' and not a.blocked and a.state not in ('rejected','withdrawn','cancelled','declined') and clean(note) then null;
   elsif member_ok and not own and cmd='reject' and note is not null and a.state in
       ('submitted','shortlisted','interview','interviewYes','interviewNo','offered','reserve') then a.state:='rejected';
   elsif (cmd='withdrawApp' and own or cmd='release' and member_ok and not own) and note is not null
      and a.state not in ('hired','complete','withdrawn','cancelled','rejected','declined') then
     if exists(select from shifts where application=a.id and state<>'confirmed') then raise exception 'CONFLICT'; end if;
     update shifts set state='cancelled',pin=null where application=a.id;
     a.state:=case when own then 'withdrawn' else 'cancelled' end;
   elsif cmd='hire' and member_ok and not own and a.state='accepted' and a.agreed->>'kind'='full-time' then a.state:='hired';
   elsif cmd='remind' and member_ok and not own and not a.blocked and a.state in ('offered','interview','accepted') then
     if exists(select from events e join audit h on h.id=e.id where e.application=a.id and h.command='remind'
        and h.recorded>now()-interval '1 hour') then raise exception 'LIMIT'; end if;
   elsif cmd in ('code','in','out','correct','confirm','noShow','paid','acknowledge','dispute') and s.id is not null then
     prev:=coalesce(s.wage,s.state);
     if cmd='code' and member_ok and not own and s.state='confirmed' and p->>'pin' ~ '^[0-9]{8}$'
       and now() between lower(s.slot)-interval '30 minutes' and upper(s.slot) then
       s.pin:=token_hash(p->>'pin'); s.until_at:=least(now()+interval '5 minutes',upper(s.slot));
     elsif cmd='in' and own and s.state='confirmed' and s.until_at>now() and s.pin=token_hash(p->>'pin') then
       s.arrived:=now(); s.state:='present'; s.pin:=null;
     elsif cmd='out' and own and s.state='present' then
       s.departed:=now(); s.minutes:=greatest(1,floor(extract(epoch from now()-s.arrived)/60)::int-coalesce((a.agreed->>'break')::int,0));
       s.state:='out';
     elsif cmd='correct' and s.state in ('present','out','correction','confirmed') and note is not null
         and now()>=lower(s.slot) and (p->>'minutes')::int between 1 and 1440 then
       s.minutes:=(p->>'minutes')::int; s.state:='correction'; s.worker_ok:=false; s.team_ok:=false; s.pin:=null;
       note:=s.minutes||' min · '||note;
     elsif cmd='noShow' and member_ok and not own and s.state='confirmed' and now()>lower(s.slot) and note is not null then
       s.state:='absent'; s.pin:=null;
     elsif cmd='confirm' and s.state in ('out','correction') then
       if own and not s.worker_ok then s.worker_ok:=true;
       elsif member_ok and not own and not s.team_ok then s.team_ok:=true;
       else raise exception 'DENIED'; end if;
       if s.team_ok and s.worker_ok then s.state:='complete'; s.wage:='due'; end if;
     elsif cmd='paid' and member_ok and not own and s.wage='due' then s.wage:='paid';
     elsif cmd='acknowledge' and own and s.wage='paid' then s.wage:='acknowledged';
     elsif cmd='dispute' and own and s.wage in ('paid','due') and note is not null then s.wage:='disputed';
     else raise exception 'DENIED'; end if;
     if cmd in ('noShow','dispute') then
       insert into issues(job,application,shift,reporter,kind,reason) values(j.id,a.id,s.id,me,cmd,note);
     end if;
     update shifts set state=s.state,arrived=s.arrived,departed=s.departed,minutes=s.minutes,pin=s.pin,until_at=s.until_at,
       worker_ok=s.worker_ok,team_ok=s.team_ok,wage=s.wage where id=s.id;
     if a.state='accepted' and s.state='complete' and not exists(select from shifts where application=a.id and state not in ('complete','cancelled')) then
       a.state:='complete';
     end if;
     nxt:=coalesce(s.wage,s.state);
   elsif j.state='open' and badge(t)='approved' and instant(j.terms->>'deadline')>now() then
     if member_ok and not own and cmd in ('shortlist','reserve','interview','offer') and not a.blocked
       and a.state in ('submitted','shortlisted','interview','interviewYes','interviewNo','offered','reserve','accepted') then
       if a.state='accepted' and (cmd<>'offer' or exists(select from shifts where application=a.id and state<>'confirmed'))
         then raise exception 'CONFLICT'; end if;
       if cmd='shortlist' then a.state:='shortlisted';
       elsif cmd='reserve' then a.state:='reserve';
       elsif cmd='interview' then
         a.meeting:=instant(p->>'meeting');
         if (a.meeting between now() and instant(j.terms->>'deadline')) is not true then raise exception 'INVALID'; end if;
         a.state:='interview';
       else
         d:=coalesce(d,j.terms); perform validate(d);
         if (d-array['pay','start','end','skip'])<>(j.terms-array['pay','start','end','skip'])
            or d->>'kind'='full-time' and (d->>'pay')::bigint<(j.terms->>'pay')::bigint then raise exception 'INVALID'; end if;
         a.offers:=a.offers||jsonb_build_array(d);
         if a.state<>'accepted' then a.state:='offered'; end if;
       end if;
     elsif own and cmd in ('interviewYes','interviewNo') and a.state='interview' and a.meeting>=now() then a.state:=cmd;
     elsif own and independent(t,me) and cmd in ('acceptOffer','decline') and (a.state='offered' or a.state='accepted' and a.agreed<>a.offers->-1) then
       d:=a.offers->-1;
       if cmd='decline' then
         if a.state='accepted' then a.offers:=a.offers||jsonb_build_array(a.agreed); else a.state:='declined'; end if;
       else
         if a.state<>'accepted' and seats(j.id)>=(j.terms->>'seats')::int then raise sqlstate 'PT409' using message='SHIFT_FULL'; end if;
         if exists(select from shifts where application=a.id and state<>'confirmed') then raise exception 'CONFLICT'; end if;
         if exists(select from applications b where b.person=me and b.id<>a.id and b.state in ('accepted','hired','complete')
           and overlaps_work(d,b.agreed)) then raise exception 'OVERLAP'; end if;
         if d->>'kind'='contract' and not exists(select from accounts ac where ac.id=me
             and lower(d->>'certificate')=any(regexp_split_to_array(lower(ac.profile->>'certifications'),'\s*,\s*')))
           then raise exception 'QUALIFICATION'; end if;
         if p->'consent' is distinct from 'true'::jsonb then raise exception 'CONSENT'; end if;
         a.state:='accepted'; a.agreed:=d;
         if exists(select from shifts x join events e on e.shift=x.id where x.application=a.id) then raise exception 'CONFLICT'; end if;
         delete from shifts where application=a.id;
         if d->>'kind'<>'full-time' then
           insert into shifts(application,slot) select a.id,u from slots(d) u;
         end if;
       end if;
     else raise exception 'DENIED'; end if;
   else raise exception 'EXPIRED'; end if;
   update applications set version=version+1,state=a.state,blocked=a.blocked,meeting=a.meeting,offers=a.offers,agreed=a.agreed where id=a.id;
   if a.state in ('complete','hired') and a.state is distinct from prev then
     insert into records(application,outcome) values(a.id,a.state) on conflict(application) do nothing;
   end if;
   if cmd='acceptOffer' and seats(j.id)=(j.terms->>'seats')::int then update jobs set filled=coalesce(filled,now()) where id=j.id; end if;
   nxt:=coalesce(nxt,a.state);
 else raise exception 'DENIED'; end if;

 insert into audit(actor,request,command,fingerprint,team,before_state,after_state,reason)
 values(me,rid,cmd,fp,t.id,prev,nxt,case when cmd not in ('message','reportWork') then note end) returning id into ev;
 insert into events values(ev,j.id,a.id,s.id,note);
 if recipient_id is not null and recipient_id<>me then
   insert into outbox(recipient,event,kind) values(recipient_id,ev,cmd);
 end if;
 if cmd in ('approve','resumeJob') then
   insert into outbox(recipient,event,kind)
   select pf.person,ev,'match' from preferences pf join accounts ac on ac.id=pf.person
   where ac.updates and ac.closure is null and not ac.restricted and independent(t,pf.person)
   and exists(select from jsonb_array_elements(pf.searches) f where matches(j.terms,f))
   on conflict do nothing;
 elsif cmd in ('closeJob','cancelJob','resolve') then
   insert into outbox(recipient,event,kind)
   select b.person,ev,cmd from applications b where b.job=j.id and (cmd<>'resolve' or b.id=a.id)
   union select t.owner,ev,cmd on conflict do nothing;
 end if;
 return '{}';
exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range
 then raise exception 'INVALID';
 when unique_violation then raise exception 'CONFLICT';
end $$;
create function public.work_v1(cmd text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select work_private.act(cmd,payload)
$$;
revoke all on all functions in schema work_private from public,anon,authenticated;
revoke all on function public.work_v1(text,jsonb),public.work_board_v1() from public,anon,authenticated;
grant execute on function work_private.act(text,jsonb),public.work_v1(text,jsonb) to authenticated;
grant execute on function work_private.browse(),public.work_board_v1() to anon,authenticated;

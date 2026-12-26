-- Phase 2. Forward repair: revoke wrapper execution, preserve private records.
create schema identity_private;
revoke all on schema identity_private from public, anon, authenticated;
grant usage on schema identity_private to anon, authenticated;
set local search_path = identity_private, pg_catalog;
create table accounts (
  id uuid primary key references auth.users,
  version integer not null default 0,
  profile jsonb not null default '{}',
  visible text[] not null default '{}',
  active_role text not null default 'worker' check(active_role in ('worker','provider','recruiter','customer','freelancer','client')),
  roles text[] not null default '{worker}',
  locale text not null default 'en' check(locale in ('en','as','hi')),
  eligible boolean not null default false, terms text, privacy text,
  marketing boolean not null default false, updates boolean not null default true,
  restricted boolean not null default false, closure timestamptz
);
create table consents (
  person uuid not null references accounts, recorded timestamptz not null default now(),
  choice text not null, value text not null, primary key(person,recorded,choice)
);
create table staff (
  person uuid primary key references accounts, authority text not null check(authority in ('reviewer','lead')),
  factor uuid not null
);
create table shares (
  id uuid primary key default gen_random_uuid(), person uuid not null references accounts,
  digest bytea not null unique, scope text[] not null, expires timestamptz not null, revoked boolean not null default false
);
create index shares_by_person on shares(person);
create table teams (
  id uuid primary key default gen_random_uuid(), label text not null check(length(trim(label)) between 2 and 80),
  owner uuid not null references accounts, version integer not null default 1,
  contact text, state text not null default 'draft' check(state in ('draft','submitted','reviewing','changes','rejected','approved','revoked','expired')),
  reviewer uuid references staff, review_until timestamptz, valid_until timestamptz, reason text
);
create index teams_by_owner on teams(owner);
create index teams_by_reviewer on teams(reviewer);
create table members (
  team uuid references teams, person uuid references accounts, revoked boolean not null default false,
  primary key(team,person)
);
create index membership on members(person);
create table invites (
  id uuid primary key default gen_random_uuid(), team uuid not null references teams,
  digest bytea not null unique, recipient bytea not null, expires timestamptz not null, used boolean not null default false
);
create index team_invites on invites(team);
-- Immutable UTF-8 document storage. No bearer object URLs or public bucket.
create table documents (
  id uuid primary key default gen_random_uuid(), person uuid not null references accounts,
  team uuid references teams, body text not null check(octet_length(body) between 1 and 65536),
  created timestamptz not null default now()
);
create index team_docs on documents(team);
create index own_docs on documents(person);
create table reports (
  id uuid primary key default gen_random_uuid(), person uuid not null references accounts,
  team uuid not null references teams, reason text not null, created timestamptz not null default now(),
  escalated boolean not null default false
);
create index reports_by_person on reports(person,created);
create index reports_by_team on reports(team);
create table audit (
  id bigint generated always as identity primary key, actor uuid not null references accounts,
  request uuid not null, command text not null, fingerprint bytea not null,
  team uuid references teams, before_state text, after_state text, reason text,
  recorded timestamptz not null default clock_timestamp(), unique(actor,request)
);
create index audit_team on audit(team);
create table outbox (
  id bigint generated always as identity primary key, recipient uuid not null references accounts,
  event bigint not null references audit, kind text not null,
  created timestamptz not null default now(), delivered timestamptz, seen boolean not null default false,
  unique(recipient,event)
);
create index outbox_event on outbox(event);

do $rls$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname='identity_private' loop
    execute format('alter table identity_private.%I enable row level security',r.tablename);
  end loop;
end
$rls$;
revoke all on all tables in schema identity_private from public,anon,authenticated;
revoke all on all sequences in schema identity_private from public,anon,authenticated;

create function token_hash(value text) returns bytea language sql immutable strict set search_path='' as $$
  select sha256(convert_to(value,'UTF8'))
$$;
create function passport(fields jsonb, allowed text[]) returns jsonb language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each_text(fields)
  where key=any(allowed) and key in ('name','skills','locality','availability','experience','education','languages','certifications','references','portfolio','areas')
    and trim(value)<>'' and value !~* '(@|[0-9][ .()+-]*[0-9]([ .()+-]*[0-9]){5}|https?://|www\.|[[:<:]](road|lane|house|street|flat|apartment)[[:>:]])'
$$;
-- Anonymous capability accepts only a random secret. Never expose actor IDs or files.
create function read_share(secret text) returns jsonb language sql stable security definer
set search_path=pg_catalog,identity_private,pg_temp as $$
  select passport(a.profile,array(select unnest(s.scope) intersect select unnest(a.visible)))
  from shares s join accounts a on a.id=s.person
  where length(secret)=64 and s.digest=token_hash(secret) and not s.revoked and s.expires>now()
    and a.closure is null and not a.restricted and a.eligible
$$;
create function public.passport_v1(secret text) returns jsonb language sql stable security invoker set search_path='' as $$
  select identity_private.read_share(secret)
$$;

create function badge(t teams) returns text language sql stable set search_path='' as $$
  select case when t.state='approved' and (t.valid_until<=now() or not exists(
    select from auth.users u join identity_private.accounts a on a.id=u.id
    where u.id=t.owner and u.email=t.contact and u.email_confirmed_at is not null and a.closure is null and not a.restricted
  )) then 'expired' else t.state end
$$;
create function assigned(t teams, actor uuid, authority text) returns boolean language sql stable set search_path='' as $$
  select authority is not null and t.reviewer=actor and t.review_until>now() and t.state='reviewing'
    and t.owner<>actor and not exists(select from identity_private.members where team=t.id and person=actor)
$$;

-- Internal projections are invoker-only, reachable solely from the checked dispatcher.
create function workspace(a accounts, authority text) returns jsonb language sql stable set search_path=pg_catalog,identity_private,pg_temp as $$
  select jsonb_build_object(
    'account',to_jsonb(a), 'preview',passport(a.profile,a.visible),
    'shares',coalesce((select jsonb_agg(jsonb_build_object('id',id,'expires',expires,'scope',scope))
      from shares where person=a.id and not revoked and expires>now()),'[]'),
    'teams',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'label',t.label,'version',t.version,
      'state',badge(t),'owner',t.owner=a.id,'valid_until',t.valid_until,
      'reason',case when t.owner=a.id then t.reason end,
      'invites',case when t.owner=a.id then (select jsonb_agg(jsonb_build_object('id',i.id,'expires',i.expires))
        from invites i where i.team=t.id and not used and expires>now()) end,
      'members',case when t.owner=a.id then (select jsonb_agg(jsonb_build_object('id',m.person,'name',p.profile->>'name'))
        from members m join accounts p on p.id=m.person where m.team=t.id and not m.revoked) end))
      from teams t where t.owner=a.id or exists(select from members m where m.person=a.id and m.team=t.id and not m.revoked)),'[]'),
    'files',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'team',d.team,'created',d.created) order by d.created desc)
      from documents d left join teams t on t.id=d.team where
      (d.person=a.id and (d.team is null or t.owner=a.id)) or (assigned(t,a.id,authority) and d.person=t.owner)),'[]'),
    'messages',coalesce((select jsonb_agg(to_jsonb(n) order by n.id desc) from
      (select id,kind,created,seen from outbox where recipient=a.id and delivered is not null order by id desc limit 100) n),'[]'),
    'authority',authority,
    'queue',case when authority is not null then coalesce((select jsonb_agg(jsonb_build_object(
      'id',t.id,'label',t.label,'subject',case when authority='lead' then t.owner end,'version',t.version,'state',badge(t),'assigned',assigned(t,a.id,authority),
      'canRevoke',t.state='approved' and (t.reviewer=a.id or authority='lead'),
      'claimable',t.state='submitted' or (t.state='reviewing' and t.review_until<=now()),
      'contact',case when assigned(t,a.id,authority) then t.contact end))
      from teams t where t.state in ('submitted','reviewing','approved') and t.owner<>a.id
        and not exists(select from members where team=t.id and person=a.id)),'[]') end,
    'reports',case when authority='lead' then (select jsonb_agg(to_jsonb(r)||jsonb_build_object('subject',t.owner)) from reports r join teams t on t.id=r.team where t.owner<>a.id and not exists(select from members where team=t.id and person=a.id))
      when authority='reviewer' then (select jsonb_agg(to_jsonb(r)) from reports r join teams t on t.id=r.team where assigned(t,a.id,authority)) end,
    'audit',case when authority is not null then (select jsonb_agg(to_jsonb(h)) from
      (select actor,command,team,before_state,after_state,reason,recorded from audit
       where (authority='lead' or actor=a.id) and command in ('claim','review','restrict','escalate','read','submit','close')
       order by id desc limit 100) h) end
  )
$$;

create function perform_action(cmd text, payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,identity_private,pg_temp as $$
<<ctx>>
declare
  actor uuid := auth.uid();
  email_address text;
  authority text;
  a accounts;
  t teams;
  file documents;
  request_id uuid := (payload->>'request')::uuid;
  fingerprint_value bytea := token_hash(cmd||payload::text);
  target uuid;
  recipient_id uuid;
  reason_text text := nullif(trim(payload->>'reason'),'');
  old_state text;
  event_id bigint;
  result jsonb := '{}';
  fields jsonb;
  allowed text[];
  role_name text;
  next_state text;
  secret text := payload->>'secret';
begin
  select u.email, s.authority into email_address,authority
  from auth.users u join auth.sessions v on u.id=v.user_id
  left join staff s on s.person=u.id and s.factor=v.factor_id and auth.jwt()->>'aal'='aal2'
    and exists(select from auth.mfa_factors f where f.id=s.factor and f.user_id=u.id and f.status='verified')
  where u.id=actor and v.id=(auth.jwt()->>'session_id')::uuid and u.email_confirmed_at is not null
    and (v.not_after is null or v.not_after>now()) and (u.banned_until is null or u.banned_until<=now()) and u.deleted_at is null;
  if email_address is null then raise exception 'SESSION'; end if;
  if cmd is null or jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>140000 then raise exception 'INVALID'; end if;

  insert into accounts(id) values(actor) on conflict do nothing;
  select * into strict a from accounts where id=actor for update;
  if a.restricted or a.closure is not null then authority:=null; end if;
  if cmd='export' then
    return jsonb_build_object('account',to_jsonb(a),'email',email_address,
      'consents',(select jsonb_agg(to_jsonb(c)) from consents c where person=actor),
      'documents',(select jsonb_agg(to_jsonb(d)) from documents d where person=actor and
         (team is null or exists(select from teams where id=d.team and owner=actor))),
      'reports',(select jsonb_agg(to_jsonb(r)-'escalated') from reports r where person=actor),
      'memberships',(select jsonb_agg(jsonb_build_object('team',id,'owner',owner=actor)) from teams org
        where owner=actor or exists(select from members m where m.team=org.id and m.person=actor and not m.revoked)),
      'notifications',(select jsonb_agg(to_jsonb(o)-'event') from outbox o where recipient=actor));
  end if;
  if cmd='load' then
    if a.closure is not null or a.restricted then
      return jsonb_build_object('account',to_jsonb(a),'teams','[]'::jsonb,'files','[]'::jsonb,'messages','[]'::jsonb,'shares','[]'::jsonb);
    end if;
    -- Atomic in-app delivery. A failed transaction leaves pending rows for the next poll.
    update outbox set delivered=now() where recipient=actor and delivered is null;
    return workspace(a,authority);
  end if;
  if request_id is null then raise exception 'INVALID'; end if;
  if a.closure is not null or (a.restricted and cmd not in ('withdraw','close')) then raise exception 'DENIED'; end if;
  if not a.eligible and cmd not in ('consent','close','withdraw') then raise exception 'CONSENT'; end if;

  if (select count(*) from audit h where h.actor=ctx.actor and recorded>now()-interval '1 minute')>=60 then raise exception 'LIMIT'; end if;
  if cmd='read' then
    select * into file from documents where id=(payload->>'id')::uuid;
    if not found then raise exception 'DENIED'; end if;
    if file.team is not null then select * into t from teams where id=file.team for share; end if;
    if ((file.person=actor and (file.team is null or t.owner=actor)) or (assigned(t,actor,authority) and file.person=t.owner)) is not true then raise exception 'DENIED'; end if;
    insert into audit(actor,request,command,fingerprint,team) values(actor,request_id,cmd,fingerprint_value,file.team);
    return jsonb_build_object('body',file.body);
  end if;
  if exists(select from audit h where h.actor=ctx.actor and request=request_id) then
    if not exists(select from audit h where h.actor=ctx.actor and h.request=request_id and h.fingerprint=fingerprint_value) then raise exception 'CONFLICT'; end if;
    return result;
  end if;
  if a.version is distinct from (payload->>'version')::int then raise exception 'STALE'; end if;
  if cmd in ('invite','cancelInvite','remove','transfer','submit','claim','review','escalate','report','evidence','leave') then
    select * into t from teams where id=(payload->>'team')::uuid for update;
    if not found then raise exception 'DENIED'; end if;
    old_state:=t.state;
    if cmd in ('invite','cancelInvite','remove','transfer','submit','evidence') and t.owner<>actor then raise exception 'DENIED'; end if;
    if cmd in ('claim','review','escalate') and (authority is null or t.owner=actor or exists(select from members where team=t.id and person=actor)) then raise exception 'DENIED'; end if;
    if cmd<>'report' and t.version is distinct from (payload->>'teamVersion')::int then raise exception 'STALE'; end if;
  end if;
  if cmd in ('share','invite','accept') and (secret is null or secret !~ '^[a-f0-9]{64}$') then raise exception 'INVALID'; end if;
  if cmd in ('review','restrict','escalate','report') and coalesce(length(reason_text),0) not between 5 and 500 then raise exception 'INVALID'; end if;
  case cmd
  when 'consent' then
    if (payload->'eligible'='true' and payload->>'terms'='dev-1' and payload->>'privacy'='dev-1') is not true then raise exception 'INVALID'; end if;
    insert into consents values(actor,now(),'eligible','true'),(actor,now(),'terms','dev-1'),(actor,now(),'privacy','dev-1');
    update accounts set eligible=true,terms='dev-1',privacy='dev-1' where id=actor;
  when 'preferences' then
    if jsonb_typeof(payload->'marketing') is distinct from 'boolean' or jsonb_typeof(payload->'updates') is distinct from 'boolean' then raise exception 'INVALID'; end if;
    insert into consents values(actor,now(),'marketing',payload->>'marketing'),(actor,now(),'updates',payload->>'updates');
    update accounts set marketing=(payload->>'marketing')::boolean,updates=(payload->>'updates')::boolean,locale=payload->>'locale' where id=actor;
  when 'withdraw','close' then
    if cmd='close' and (payload->'confirm') is distinct from 'true'::jsonb then raise exception 'INVALID'; end if;
    insert into consents values(actor,now(),'marketing','false'),(actor,now(),'updates','false'),(actor,now(),cmd,'true');
    update accounts set marketing=false,updates=false,visible='{}',closure=case when cmd='close' then now() end where id=actor;
    update shares set revoked=true where person=actor;
    if cmd='close' then
      update invites set used=true where team in(select id from teams where owner=actor);
      update members set revoked=true where person=actor;
      update teams set state='revoked',version=version+1 where owner=actor;
    end if;
  when 'profile' then
    fields:=payload->'profile';
    if jsonb_typeof(fields) is distinct from 'object' or jsonb_typeof(payload->'visible') is distinct from 'array' then raise exception 'INVALID'; end if;
    if exists(select from jsonb_each(fields) where key not in
      ('name','skills','locality','availability','experience','education','languages','certifications','references','portfolio','areas')
      or jsonb_typeof(value)<>'string' or length(value#>>'{}')>500)
      or length(fields->>'name')>80 or (coalesce(fields->>'locality','')<>'' and not exists(
        select from public.localities where market='guwahati' and published and slug=fields->>'locality')) then raise exception 'INVALID'; end if;
    allowed:=array(select distinct jsonb_array_elements_text(payload->'visible'));
    if cardinality(allowed)<> (select count(*) from jsonb_object_keys(passport(fields,allowed))) then raise exception 'PRIVATE'; end if;
    update accounts set profile=fields,visible=allowed where id=actor;
    -- Narrow outstanding scopes permanently when a field becomes private.
    update shares s set scope=array(select unnest(s.scope) intersect select unnest(allowed)) where person=actor and not revoked;
  when 'role' then
    role_name:=payload->>'role';
    update accounts set active_role=role_name,roles=case when role_name=any(roles) then roles else array_append(roles,role_name) end where id=actor;
  when 'share' then
    if cardinality(a.visible)=0 or coalesce((payload->>'days')::int,0) not in (1,7,30) then raise exception 'INVALID'; end if;
    insert into shares(person,digest,scope,expires) values(actor,token_hash(secret),a.visible,now()+make_interval(days=>(payload->>'days')::int));
  when 'revoke' then
    update shares set revoked=true where person=actor and id=(payload->>'id')::uuid and not revoked;
    if not found then raise exception 'DENIED'; end if;
  when 'create' then
    insert into teams(label,owner) values(trim(payload->>'label'),actor) returning * into t;
  when 'invite' then
    if coalesce(payload->>'email','') !~ '^[^@[:space:]]{1,64}@[^@[:space:]]{1,180}$' or lower(payload->>'email')=lower(email_address) then raise exception 'INVALID'; end if;
    insert into invites(team,digest,recipient,expires) values(t.id,token_hash(secret),token_hash(lower(payload->>'email')),now()+interval '48 hours');
  when 'cancelInvite' then
    update invites set used=true where team=t.id and id=(payload->>'id')::uuid and not used;
    if not found then raise exception 'DENIED'; end if;
  when 'accept' then
    select * into t from teams where id=(select team from invites where digest=token_hash(secret)) for update;
    if not found or t.owner=actor or t.reviewer=actor or not exists(select from accounts where id=t.owner and not restricted and closure is null) then raise exception 'DENIED'; end if;
    update invites set used=true where team=t.id and digest=token_hash(secret) and recipient=token_hash(lower(email_address)) and not used and expires>now();
    if not found then raise exception 'EXPIRED'; end if;
    insert into members values(t.id,actor,false) on conflict(team,person) do update set revoked=false;
    recipient_id:=t.owner;
  when 'leave' then
    update members set revoked=true where team=t.id and person=actor and not revoked and actor<>t.owner;
    if not found then raise exception 'DENIED'; end if;
    recipient_id:=t.owner;
  when 'remove','transfer' then
    target:=(payload->>'id')::uuid;
    update members set revoked=true where team=t.id and person=target and not revoked and target<>t.owner;
    if not found then raise exception 'DENIED'; end if;
    update invites set used=true where team=t.id;
    if cmd='transfer' then
      if not exists(select from accounts where id=target and not restricted and closure is null) then raise exception 'DENIED'; end if;
      insert into members values(t.id,actor,false) on conflict(team,person) do update set revoked=false;
      update teams set owner=target,state='draft',contact=null,reviewer=null,reason=null,valid_until=null where id=t.id;
    end if;
    recipient_id:=target;
  when 'resume','evidence' then
    if cmd='evidence' and badge(t) not in ('draft','changes','rejected','revoked','expired') then raise exception 'DENIED'; end if;
    if payload->>'mime' is distinct from 'text/plain' or jsonb_typeof(payload->'body') is distinct from 'string'
      or trim(payload->>'body')='' or (payload->>'body') ~ '[<>]' or translate(payload->>'body',E'\r\n\t','') ~ '[[:cntrl:]]'
      or (select count(*) from documents where person=actor)>=50 then raise exception 'INVALID'; end if;
    insert into documents(person,team,body) values(actor,t.id,payload->>'body');
  when 'discard' then
    delete from documents where id=(payload->>'id')::uuid and person=actor and team is null;
    if not found then raise exception 'DENIED'; end if;
  when 'submit' then
    if badge(t) not in ('draft','changes','rejected','revoked','expired') or not exists(select from documents where team=t.id and person=actor)
      or payload->'authorized' is distinct from 'true'::jsonb then raise exception 'INVALID'; end if;
    update teams set state='submitted',contact=email_address,reviewer=null,review_until=null,valid_until=null,reason=null where id=t.id;
  when 'claim' then
    if not (t.state='submitted' or (t.state='reviewing' and t.review_until<=now())) then raise exception 'DENIED'; end if;
    update teams set state='reviewing',reviewer=actor,review_until=now()+interval '24 hours' where id=t.id;
  when 'review' then
    next_state:=payload->>'state';
    if ((assigned(t,actor,authority) and next_state in ('changes','approved','rejected'))
      or (t.state='approved' and (t.reviewer=actor or authority='lead') and (next_state='revoked' or (next_state='expired' and badge(t)='expired')))) is not true then raise exception 'DENIED'; end if;
    if next_state='approved' and not exists(select from auth.users u join accounts p on p.id=u.id
      where u.id=t.owner and u.email=t.contact and u.email_confirmed_at is not null and not p.restricted and p.closure is null)
      then raise exception 'STALE'; end if;
    update teams set state=next_state,reason=reason_text,valid_until=case when next_state='approved' then now()+interval '90 days' end where id=t.id;
    recipient_id:=t.owner;
  when 'report' then
    if (select count(*) from reports where person=actor and created>now()-interval '1 day')>=5 then raise exception 'LIMIT'; end if;
    insert into reports(person,team,reason) values(actor,t.id,reason_text);
  when 'escalate' then
    if assigned(t,actor,authority) is not true then raise exception 'DENIED'; end if;
    update reports set escalated=true where team=t.id and id=(payload->>'id')::uuid and not escalated;
    if not found then raise exception 'DENIED'; end if;
  when 'restrict' then
    target:=(payload->>'id')::uuid;
    if authority is distinct from 'lead' or target=actor or exists(select from staff where person=target)
      or jsonb_typeof(payload->'restricted') is distinct from 'boolean' then raise exception 'DENIED'; end if;
    update accounts set restricted=(payload->>'restricted')::boolean,version=version+1,marketing=false
      where id=target and closure is null and restricted<>(payload->>'restricted')::boolean;
    if not found then raise exception 'DENIED'; end if;
    update shares set revoked=true where person=target;
    reason_text:=target::text||' '||(payload->>'restricted')||' '||reason_text;
  when 'seen' then
    update outbox set seen=true where recipient=actor and delivered is not null;
  else raise exception 'INVALID';
  end case;
  if t.id is not null and cmd not in ('report','create') then
    update teams set version=version+1 where id=t.id returning * into t;
  end if;
  update accounts set version=version+1 where id=actor;
  insert into audit(actor,request,command,fingerprint,team,before_state,after_state,reason)
    values(actor,request_id,cmd,fingerprint_value,t.id,old_state,t.state,case when cmd in ('review','restrict','escalate') then reason_text end) returning id into event_id;
  if cmd in ('review','accept','leave','remove','transfer','submit','report','create','consent') then
    insert into outbox(recipient,event,kind)
      select id,event_id,cmd from accounts where id=coalesce(recipient_id,actor) and updates and closure is null;
  end if;
  return result;
end
$$;

create function public.identity_v1(cmd text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$
  select identity_private.perform_action(cmd,payload)
$$;
revoke all on all functions in schema identity_private from public,anon,authenticated;
revoke all on function public.identity_v1(text,jsonb),public.passport_v1(text) from public,anon,authenticated;
grant execute on function identity_private.perform_action(text,jsonb),public.identity_v1(text,jsonb) to authenticated;
grant execute on function identity_private.read_share(text),public.passport_v1(text) to anon,authenticated;
reset search_path;

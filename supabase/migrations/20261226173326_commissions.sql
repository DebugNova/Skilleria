-- Development only. Revoke public and private entry points to contain, repair forward.
create schema commission_private;
revoke all on schema commission_private from public,anon,authenticated;
grant usage on schema commission_private to anon,authenticated;
set local search_path=commission_private,identity_private,work_private,pg_catalog;

create table services (
 id uuid primary key default gen_random_uuid(), provider uuid not null references accounts,
 terms jsonb not null, credential text not null, version int not null default 1,
 state text not null default 'pending' check(state in ('pending','approved','rejected','paused')),
 reason text, valid_until timestamptz
);
create index provider_services on services(provider);
create index service_review on services(state,valid_until);
create table projects (
 id uuid primary key default gen_random_uuid(), buyer uuid not null references accounts,
 local_job boolean not null, terms jsonb not null, address text, expires timestamptz not null,
 version int not null default 1, state text not null check(state in
 ('draft','pending','rejected','open','reserved','scheduled','arrived','delivered','active','complete','disputed','cancelled','absent')),
 winner uuid, slot tstzrange, pending_change jsonb, changes jsonb not null default '[]',
 extras bigint not null default 0, evidence text, reason text,
 check(local_job=(address is not null))
);
create index buyer_projects on projects(buyer);
create index project_review on projects(state,expires);
create table bids (
 id uuid primary key default gen_random_uuid(), project uuid not null references projects,
 seller uuid not null references accounts, service uuid references services,
 label text not null, version int not null default 1, offers jsonb not null default '[]',
 shortlisted boolean not null default false, closed boolean not null default false,
 buyer_read bigint default 0, seller_read bigint default 0,
 unique(project,seller), unique(project,id)
);
alter table projects add foreign key(id,winner) references bids(project,id);
create index seller_bids on bids(seller);
create index service_bids on bids(service);
create table milestones (
 id uuid primary key default gen_random_uuid(), project uuid not null references projects,
 seq int not null, terms jsonb not null, state text not null default 'agreed'
 check(state in ('agreed','started','submitted','revision','accepted','disputed','cancelled')),
 revisions int not null default 0, reason text, unique(project,seq)
);
create table files (
 id uuid primary key default gen_random_uuid(), project uuid not null references projects,
 bid uuid references bids, milestone uuid references milestones,
 created timestamptz not null default clock_timestamp(), body jsonb not null
);
create index project_files on files(project);
create index bid_files on files(bid);
create index delivery_files on files(milestone,created);
create table posts (
 id bigint generated always as identity primary key, bid uuid not null references bids,
 from_buyer boolean not null, body text not null, attachment uuid references files,
 created timestamptz not null default clock_timestamp()
);
create index thread_pages on posts(bid,id desc);
create index attached_file on posts(attachment);
create table timeline (
 id bigint primary key references audit, project uuid references projects, bid uuid references bids,
 service uuid references services, step uuid references milestones, detail jsonb
);
create index project_events on timeline(project);
create index bid_events on timeline(bid);
create index service_events on timeline(service);
create index delivery_events on timeline(step);
do $rls$
declare r record;
begin
 for r in select tablename from pg_tables where schemaname='commission_private' loop
   execute format('alter table commission_private.%I enable row level security',r.tablename);
 end loop;
end $rls$;
revoke all on all tables in schema commission_private from public,anon,authenticated;
revoke all on all sequences in schema commission_private from public,anon,authenticated;

create function active(person uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from identity_private.accounts where id=person and eligible and closure is null and not restricted)
$$;
create function listed(s services) returns boolean language sql stable
set search_path=pg_catalog,commission_private,work_private as $$
 select s.state='approved' and s.valid_until>now() and instant(s.terms->>'end')>now() and active(s.provider)
$$;
create function description(d jsonb, keys text[]) returns void language plpgsql immutable
set search_path=pg_catalog,work_private as $$
declare k text;
begin
 foreach k in array keys loop
   if (jsonb_typeof(d->k)='string' and clean(d->>k)) is not true then raise exception 'INVALID'; end if;
 end loop;
end $$;
create function amount(v text, minimum int default 1) returns bigint language plpgsql immutable set search_path='' as $$
begin
 if (v ~ '^[0-9]{1,10}$' and v::bigint>=minimum) is not true then raise exception 'INVALID'; end if;
 return v::bigint;
end $$;
-- Files contain plain text or exactly w*h RGB pixels. No original container, URL, markup or metadata.
create function save_file(pid uuid,bid_id uuid,mid uuid,d jsonb) returns uuid language plpgsql
set search_path=pg_catalog,commission_private as $$
declare fid uuid; w int:=(d->>'width')::int; h int:=(d->>'height')::int;
begin
 if jsonb_typeof(d->'text')='string' and d-'text'='{}'::jsonb and (bid_id is not null or mid is not null) then
   if octet_length(trim(d->>'text')) not between 1 and 65536 or
      regexp_replace(d->>'text',E'[\n\r\t]','','g') ~ '[<>[:cntrl:]]' then raise exception 'INVALID'; end if;
 elsif (w between 1 and 320 and h between 1 and 320 and jsonb_typeof(d->'rgb')='string'
   and octet_length(decode(d->>'rgb','base64'))=w*h*3) then
   d:=jsonb_build_object('width',w,'height',h,'rgb',d->>'rgb');
 else raise exception 'INVALID'; end if;
 insert into files(project,bid,milestone,body) values(pid,bid_id,mid,d) returning id into fid;
 return fid;
end $$;

-- Use one transaction lock per provider in BOTH directions, including salary and recurring shifts.
create function slot_terms(r tstzrange) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('kind','service','start',to_char(lower(r) at time zone 'Asia/Kolkata','YYYY-MM-DD"T"HH24:MI'),
 'end',to_char(upper(r) at time zone 'Asia/Kolkata','YYYY-MM-DD"T"HH24:MI'))
$$;
create function guard_work() returns trigger language plpgsql
set search_path=pg_catalog,commission_private,work_private,pg_temp as $$
begin
 if new.state in ('accepted','hired') then
   perform pg_advisory_xact_lock(hashtextextended(new.person::text,4));
   if exists(select from projects j join bids b on b.id=j.winner where b.seller=new.person
      and j.state in ('reserved','scheduled','arrived','delivered') and overlaps_work(new.agreed,slot_terms(j.slot)))
      then raise exception 'OVERLAP'; end if;
 end if;
 return new;
end $$;
create trigger protect_booking before insert or update of agreed,state on work_private.applications
 for each row execute function guard_work();

create function reserve_slot(s services,j projects,d jsonb,buffer int) returns tstzrange language plpgsql
set search_path=pg_catalog,commission_private,work_private as $$
declare a timestamptz:=instant(d->>'start'); z timestamptz:=instant(d->>'end');
 pad interval:=make_interval(mins=>greatest(buffer,(s.terms->>'buffer')::int)); r tstzrange;
begin
 if (listed(s) and a>clock_timestamp() and z>a and z-a<=interval '8 hours'
   and s.terms->'areas' ? (j.terms->>'area') and s.terms->>'category'=j.terms->>'category') is not true
   then raise exception 'INVALID'; end if;
 r:=tstzrange(a-pad,z+pad);
 if not (r <@ tstzrange(instant(s.terms->>'start'),instant(s.terms->>'end'))) or
   (s.terms?'pause' and r && tstzrange(instant(s.terms->>'pause'),instant(s.terms->>'resume')))
   then raise exception 'OVERLAP'; end if;
 perform pg_advisory_xact_lock(hashtextextended(s.provider::text,4));
 if exists(select from projects x join bids b on b.id=x.winner where x.id<>j.id and b.seller=s.provider
   and x.state in ('reserved','scheduled','arrived','delivered') and x.slot && r)
   or exists(select from applications where person=s.provider and state in ('accepted','hired')
      and overlaps_work(agreed,slot_terms(r))) then raise exception 'OVERLAP'; end if;
 return r;
end $$;

create function price(j projects,s services,d jsonb) returns jsonb language plpgsql
set search_path=pg_catalog,commission_private,work_private as $$
declare total bigint:=0; item jsonb; due timestamptz:=now(); cutoff timestamptz:=instant(d->>'expires'); plan jsonb:='[]';
begin
 if (cutoff>now() and cutoff<=j.expires) is not true then raise exception 'EXPIRED'; end if;
 perform description(d,array['scope','exclusions']);
 if j.local_job then
   if d-array['start','end','base','visit','materials','expires','scope','exclusions']<>'{}' then raise exception 'INVALID'; end if;
   if cutoff>instant(d->>'start') then raise exception 'INVALID'; end if;
   perform reserve_slot(s,j,d,0);
   total:=amount(d->>'base')+amount(d->>'visit',0)+amount(d->>'materials',0);
   d:=jsonb_build_object('start',d->>'start','end',d->>'end','base',amount(d->>'base'),'visit',amount(d->>'visit',0),
     'materials',amount(d->>'materials',0),'buffer',(s.terms->>'buffer')::int,'scope',d->>'scope','exclusions',d->>'exclusions');
 else
   if d-array['plan','availability','portfolio','total','scope','exclusions','expires']<>'{}' then raise exception 'INVALID'; end if;
   perform description(d,array['portfolio','availability']);
   if (jsonb_array_length(d->'plan') between 1 and 8) is not true then raise exception 'INVALID'; end if;
   for item in select value from jsonb_array_elements(d->'plan') loop
     perform description(item,array['title']);
     if (instant(item->>'due')>greatest(cutoff,due) and instant(item->>'due')<=instant(j.terms->>'deadline')
       and amount(item->>'limit',0)<=10) is not true then raise exception 'INVALID'; end if;
     due:=instant(item->>'due');
     total:=total+amount(item->>'rate');
     plan:=plan||jsonb_build_object('title',item->>'title','due',item->>'due','limit',amount(item->>'limit',0),'rate',amount(item->>'rate'));
   end loop;
   if total<>(amount(d->>'total')) or total>amount(j.terms->>'budget') then raise exception 'INVALID'; end if;
   d:=jsonb_build_object('plan',plan,'scope',d->>'scope','exclusions',d->>'exclusions',
     'portfolio',d->>'portfolio','availability',d->>'availability');
 end if;
 return d||jsonb_build_object('total',total,'expires',to_char(cutoff at time zone 'Asia/Kolkata','YYYY-MM-DD"T"HH24:MI'),
   'currency','INR','payment','disabled','fee',0,'discount',0,'payoutBasis',total);
end $$;

create function board() returns jsonb language sql stable security definer
set search_path=pg_catalog,commission_private,pg_temp as $$
 select jsonb_build_object(
 'services',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'terms',s.terms,'version',s.version,'valid',s.valid_until)
   order by s.id) from services s where listed(s)),'[]'),
 'briefs',coalesce((select jsonb_agg(jsonb_build_object('id',j.id,'terms',j.terms,'version',j.version)
   order by j.expires,j.id) from projects j where not local_job and state='open' and expires>now() and active(buyer)),'[]'))
$$;
create function member(j projects,b bids,who uuid) returns boolean language sql stable
set search_path=pg_catalog,commission_private as $$
 select coalesce(b.project=j.id and not b.closed and who in (j.buyer,b.seller) and active(j.buyer) and active(b.seller)
   and (j.winner=b.id or (j.winner is null and j.state='open' and j.expires>now())),false)
$$;
create function page(b bids,own boolean,cursor_id bigint) returns jsonb language sql stable
set search_path=pg_catalog,commission_private as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by id),'[]') from (
   select id,from_buyer=own mine,body,attachment,created from posts where bid=b.id
    and (cursor_id is null or id<cursor_id) order by id desc limit 20) x
$$;
create function desk(who uuid,moderator boolean) returns jsonb language sql stable
set search_path=pg_catalog,commission_private,identity_private,work_private as $$
 select jsonb_build_object(
 'services',coalesce((select jsonb_agg((to_jsonb(s)-'provider')||jsonb_build_object('mine',provider=who,'listed',listed(s)) order by s.id)
   from services s where provider=who or (moderator and state in ('pending','approved'))),'[]'),
 'projects',coalesce((select jsonb_agg(jsonb_build_object(
   'id',j.id,'terms',j.terms,'version',j.version,'mine',buyer=who,'local',local_job,
   'state',case when j.state='open' and j.expires<=now() then 'expired' else j.state end,
   'address',case when buyer=who or (j.state in ('reserved','scheduled','arrived')
     and exists(select from bids b where b.id=j.winner and member(j,b,who))) then j.address end,
   'photo',(select f.id from files f where f.project=j.id and f.bid is null and f.milestone is null),
   'reason',j.reason,'winner',j.winner,'changes',j.changes,'pending',j.pending_change,
   'extras',j.extras,'evidence',j.evidence,
   'summary',(select jsonb_build_object('total',(b.offers->-1->>'total')::bigint+j.extras,
       'currency','INR','payment','disabled','revision',jsonb_array_length(j.changes)+1,
       'payoutBasis',(b.offers->-1->>'total')::bigint+j.extras) from bids b where b.id=j.winner),
   'bids',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'service',b.service,'label',b.label,
     'version',b.version,'offers',b.offers,'shortlisted',b.shortlisted,'closed',not member(j,b,who),
     'unread',case when member(j,b,who) then (select count(*) from posts where bid=b.id
       and from_buyer<>(j.buyer=who) and id>case when j.buyer=who then b.buyer_read else b.seller_read end) else 0 end,
     'messages',case when member(j,b,who) then page(b,j.buyer=who,null) else '[]' end) order by b.id)
     from bids b where b.project=j.id and who in (j.buyer,b.seller)),'[]'),
   'steps',coalesce((select jsonb_agg((to_jsonb(m)-'project')||jsonb_build_object('files',
     coalesce((select jsonb_agg(jsonb_build_object('id',id,'created',created) order by created) from files f where f.milestone=m.id),'[]'))
     order by m.seq) from milestones m where m.project=j.id),'[]'),
   'history',coalesce((select jsonb_agg(jsonb_build_object('action',a.command,'at',a.recorded,'note',a.reason,'step',t.step,'detail',t.detail)
     order by a.id) from timeline t join audit a on a.id=t.id where t.project=j.id and
     (t.bid is null or j.buyer=who or t.bid=j.winner) and a.command not in ('post','readPosts','reportTask','block','removeBid')),'[]')
 ) order by j.expires desc,j.id) from projects j where buyer=who or exists(
    select from bids b where b.project=j.id and b.seller=who and (member(j,b,who) or b.id=j.winner))),'[]'),
 'review',case when moderator then coalesce((select jsonb_agg(jsonb_build_object('id',id,'terms',terms,'version',version))
   from projects where not local_job and buyer<>who and state='pending'),'[]') else '[]' end,
 'issues',case when moderator then coalesce((select jsonb_agg(x) from (
   select j.id,case when j.expires<=now() then 'expired' else 'conflict' end kind,null::text note from projects j
    where j.state='open' and (expires<=now() or exists(
      select from bids b join projects k on k.winner=b.id join bids q on q.seller=b.seller
      where q.project=j.id and not q.closed and k.state in ('reserved','scheduled','arrived','delivered')
       and k.slot && tstzrange(instant(q.offers->-1->>'start'),instant(q.offers->-1->>'end')) and q.service is not null and q.offers<>'[]'))
   union all select project,'stalled',null from milestones where state not in ('accepted','cancelled') and instant(terms->>'due')<now()
   union all select coalesce(e.project,e.service),a.command,a.reason from timeline e join audit a using(id)
     where a.command in ('reportTask','complaint','disputeStep','prohibit','absent') and a.actor<>who
 ) x),'[]') else '[]' end)
$$;

create function act(cmd text,p jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,commission_private,identity_private,work_private,pg_temp as $$
declare
 me uuid:=auth.uid(); w jsonb:=perform_action('load','{}'); moderator boolean:=w->>'authority' is not null;
 rid uuid:=(p->>'request')::uuid; fp bytea:=token_hash('commission:'||cmd||p::text);
 s services; j projects; b bids; m milestones; f files;
 d jsonb:=p->'terms'; note text:=nullif(trim(p->>'note'),''); own boolean; invited jsonb;
 prior text; detail jsonb; recipient_id uuid; ev bigint; fid uuid; item jsonb; n int:=0;
 touch boolean:=true; available_now boolean; price_terms jsonb; choice boolean:=p->'consent'='true'::jsonb;
begin
 if not active(me) then raise exception 'DENIED'; end if;
 if cmd='load' then return desk(me,moderator); end if;
 if cmd='preview' then
   select * into f from files where id=(p->>'file')::uuid;
   select * into j from projects where id=f.project;
   if f.id is null or not (
      (f.bid is null and f.milestone is null and j.buyer=me) or exists(select from bids x where x.project=j.id and member(j,x,me)
        and (f.bid=x.id or f.bid is null))) then raise exception 'DENIED'; end if;
   return f.body;
 end if;
 if cmd='older' then
   select * into b from bids where id=(p->>'bid')::uuid;
   select * into j from projects where id=b.project;
   if not member(j,b,me) then raise exception 'DENIED'; end if;
   return page(b,j.buyer=me,(p->>'before')::bigint);
 end if;
 if p?'file' and cmd not in ('requestQuotes','post','submitStep') then raise exception 'INVALID'; end if;
 if (p ?| array['total','base','fee','extras','payment','payoutBasis']) or (p?'amount' and cmd<>'extra')
   or (p?'terms' and cmd not in ('brief','requestQuotes','bid','move','offerService')) then raise exception 'INVALID'; end if;
 if cmd is null or rid is null or octet_length(p::text)>450000 or octet_length(coalesce(d::text,''))>16000
    or length(note)>500 then raise exception 'INVALID'; end if;
 if exists(select from audit where actor=me and request=rid) then
   if not exists(select from audit where actor=me and request=rid and fingerprint=fp) then raise exception 'CONFLICT'; end if;
   return '{}';
 end if;
 if (select count(*) from audit where actor=me and recorded>now()-interval '1 minute')>=90 then raise exception 'LIMIT'; end if;
 if cmd in ('reportTask','complaint','disputeStep','prohibit','absent','approveService','publishBrief','cancelProject',
    'post','refuse','revise','deliver','amend','extra','block','removeBid') then
   if clean(note) is not true then raise exception 'INVALID'; end if;
 else note:=null; end if;
 if cmd in ('offerService','pauseService','approveService','prohibit') and not (cmd='prohibit' and p?'project') then
   if cmd='offerService' then
     perform description(d,array['title','basis']);
     if (d->>'category' in ('cleaning','organising') and clean(p->>'credential')
       and jsonb_array_length(d->'areas') between 1 and 5
       and not exists(select from jsonb_array_elements_text(d->'areas') v where not exists(
        select from public.localities where slug=v and published and market='guwahati'))
       and instant(d->>'start')<instant(d->>'end') and instant(d->>'end')>now()
       and amount(d->>'buffer',0)<=180 and amount(d->>'rate')>0
       and (not (d ?| array['pause','resume']) or (instant(d->>'pause')>=instant(d->>'start')
         and instant(d->>'resume')>instant(d->>'pause') and instant(d->>'resume')<=instant(d->>'end')))
       and not exists(select from jsonb_each(d-'areas') where jsonb_typeof(value) not in ('string','number'))
       and d-array['category','areas','title','basis','start','end','pause','resume','buffer','rate']='{}'::jsonb) is not true
       then raise exception 'INVALID'; end if;
     insert into services(provider,terms,credential) values(me,d,p->>'credential') returning * into s;
   else
     select * into s from services where id=(p->>'service')::uuid for update;
     if not found then raise exception 'DENIED'; end if;
     prior:=s.state;
     if cmd='pauseService' and s.provider=me and s.state='approved' then s.state:='paused';
     elsif moderator and me<>s.provider and cmd='approveService' and s.state='pending' then
       s.state:='approved'; s.valid_until:=now()+interval '90 days';
     elsif moderator and me<>s.provider and cmd='prohibit' and s.state in ('pending','approved') then s.state:='rejected';
     else raise exception 'DENIED'; end if;
     if s.version is distinct from (p->>'version')::int then raise exception 'STALE'; end if;
     update services set state=s.state,reason=note,version=version+1,valid_until=s.valid_until where id=s.id;
     recipient_id:=s.provider;
   end if;
 elsif cmd='requestQuotes' then
   perform description(d,array['title','scope']);
   if (choice and instant(d->>'start')<instant(d->>'end') and instant(d->>'expires')>now()
     and instant(d->>'expires')<=instant(d->>'start') and length(trim(p->>'address')) between 3 and 500
     and jsonb_array_length(p->'services') between 1 and 5
     and not exists(select from jsonb_each(d) where jsonb_typeof(value) not in ('string','number'))
     and d-array['title','scope','area','category','start','end','expires']='{}'::jsonb) is not true then raise exception 'INVALID'; end if;
   insert into projects(buyer,local_job,terms,address,expires,state) values(me,true,d,p->>'address',instant(d->>'expires'),'open') returning * into j;
   for invited in select value from jsonb_array_elements(p->'services') order by value->>'id' loop
     select * into s from services where id=(invited->>'id')::uuid for share;
     if (listed(s) and s.provider<>me and s.version=(invited->>'version')::int
       and s.terms->'areas' ? (d->>'area') and s.terms->>'category'=d->>'category') is not true then raise exception 'DENIED'; end if;
     insert into bids(project,seller,service,label) values(j.id,s.provider,s.id,s.terms->>'title');
   end loop;
   s.id:=null;
   if p?'file' then perform save_file(j.id,null,null,p->'file'); end if;
 elsif cmd='brief' then
   perform description(d,array['title','scope','skills','ownership','confidentiality']);
   if (amount(d->>'budget')>0 and instant(d->>'expires')>now() and instant(d->>'deadline')>instant(d->>'expires')
      and not exists(select from jsonb_each(d) where jsonb_typeof(value) not in ('string','number'))
     and d-array['title','scope','skills','ownership','confidentiality','budget','expires','deadline']='{}'::jsonb) is not true
      then raise exception 'INVALID'; end if;
   insert into projects(buyer,local_job,terms,expires,state) values(me,false,d,instant(d->>'expires'),'draft') returning * into j;
 else
   select * into j from projects where id=(p->>'project')::uuid for update;
   if not found then raise exception 'DENIED'; end if;
   own:=j.buyer=me; prior:=j.state;
   available_now:=j.state='open' and j.expires>clock_timestamp() and active(j.buyer);
   if p?'bid' then
     select * into b from bids where id=(p->>'bid')::uuid and project=j.id;
     if not found or me not in (j.buyer,b.seller) then raise exception 'DENIED'; end if;
     recipient_id:=case when own then b.seller else j.buyer end;
   end if;
   if cmd in ('post','readPosts','block','removeBid','reportTask') then
     if cmd='reportTask' then
       if b.id is null and not (not j.local_job and available_now) then raise exception 'DENIED'; end if;
       if (select count(*) from audit where actor=me and command='reportTask' and recorded>now()-interval '1 day')>=5 then raise exception 'LIMIT'; end if;
       recipient_id:=null;
     elsif not member(j,b,me) then raise exception 'DENIED';
     elsif cmd='post' then
       if choice is not true then raise exception 'DENIED'; end if;
       if p?'file' then fid:=save_file(j.id,b.id,null,p->'file'); end if;
       insert into posts(bid,from_buyer,body,attachment) values(b.id,own,note,fid);
       note:=null;
     elsif cmd='readPosts' then
       if not exists(select from posts where bid=b.id and id=(p->>'through')::bigint) then raise exception 'INVALID'; end if;
       update bids set buyer_read=case when own then greatest(buyer_read,(p->>'through')::bigint) else buyer_read end,
         seller_read=case when not own then greatest(seller_read,(p->>'through')::bigint) else seller_read end where id=b.id;
       recipient_id:=null;
     elsif cmd='block' or (own and j.winner is null) then
       update bids set closed=true,version=version+1 where id=b.id;
       recipient_id:=null;
     else raise exception 'DENIED'; end if;
     touch:=false;
   elsif j.version is distinct from (p->>'version')::int then raise exception 'STALE';
   elsif cmd='submitBrief' and own and j.state='draft' and j.expires>now() then j.state:='pending';
   elsif cmd in ('publishBrief','prohibit') and moderator and not own and j.state='pending' and not j.local_job then
     j.state:=case when cmd='publishBrief' then 'open' else 'rejected' end;
     j.reason:=case when cmd='prohibit' then note end; recipient_id:=j.buyer;
   elsif cmd='cancelProject' and (own or b.id=j.winner) and j.state in ('draft','open','pending','reserved','scheduled','active') then
     j.state:='cancelled'; j.reason:=note;
     update milestones set state='cancelled' where project=j.id and state<>'accepted';
   elsif cmd in ('bid','refuse','shortlistBid','award') then
     if not available_now then raise exception 'EXPIRED'; end if;
     if b.id is null and cmd='bid' and not own and not j.local_job then
       if clean(p->>'label') is not true then raise exception 'INVALID'; end if;
       insert into bids(project,seller,label) values(j.id,me,p->>'label') returning * into b;
       recipient_id:=j.buyer;
     elsif not member(j,b,me) then raise exception 'DENIED';
     elsif b.version is distinct from (p->>'bidVersion')::int then raise exception 'STALE'; end if;
     touch:=false;
     if j.local_job then select * into s from services where id=b.service for share; end if;
     if cmd='refuse' and not own then b.closed:=true;
     elsif cmd='shortlistBid' and own and b.offers<>'[]' then b.shortlisted:=true;
     elsif cmd='bid' and not own and choice then
       b.offers:=b.offers||price(j,s,d); b.shortlisted:=false;
     elsif cmd='award' and own and choice and b.offers<>'[]' then
       price_terms:=b.offers->-1;
       if instant(price_terms->>'expires')<=clock_timestamp() then raise exception 'EXPIRED'; end if;
       touch:=true; j.winner:=b.id;
       if j.local_job then
         j.slot:=reserve_slot(s,j,price_terms,(price_terms->>'buffer')::int);
         if instant(price_terms->>'expires')<=clock_timestamp() then raise exception 'EXPIRED'; end if;
         j.state:='reserved';
       else
         j.state:='active';
         for item in select value from jsonb_array_elements(price_terms->'plan') loop
           n:=n+1;
           insert into milestones(project,seq,terms) values(j.id,n,item);
         end loop;
       end if;
       update bids set closed=true where project=j.id and id<>b.id;
     else raise exception 'DENIED'; end if;
     update bids set version=version+1,closed=b.closed,offers=b.offers,shortlisted=b.shortlisted where id=b.id;
   elsif b.id=j.winner and cmd='complaint' and j.state in ('reserved','scheduled','arrived','delivered','complete','absent','active') then
     j.state:='disputed'; j.reason:=note;
   elsif b.id=j.winner and member(j,b,me) then
     price_terms:=b.offers->-1;
     if cmd='confirmBooking' and not own and j.state='reserved' then j.state:='scheduled';
     elsif cmd='remind' and j.state='scheduled' then touch:=false;
     elsif cmd='absent' and j.state='scheduled' and now()>=lower(j.slot)+make_interval(mins=>(price_terms->>'buffer')::int+15) then
       j.state:='absent'; j.reason:=note;
     elsif cmd in ('move','extra','amend') and j.pending_change is null and choice then
       if cmd='move' and j.state='scheduled' then
         select * into s from services where id=b.service for share;
         perform reserve_slot(s,j,d,(price_terms->>'buffer')::int);
         detail:=jsonb_build_object('start',d->>'start','end',d->>'end');
       elsif cmd='extra' and j.state in ('scheduled','arrived') then
         if j.extras+amount(p->>'amount')>9999999999 then raise exception 'INVALID'; end if;
         detail:=jsonb_build_object('amount',amount(p->>'amount'),'note',note);
       elsif cmd='amend' and j.state='active' then detail:=jsonb_build_object('note',note);
       else raise exception 'DENIED'; end if;
       j.pending_change:=detail||jsonb_build_object('kind',cmd,'buyer',own);
     elsif cmd in ('agree','declineChange') and j.pending_change is not null and j.state in ('scheduled','arrived','active') then
       detail:=j.pending_change;
       if cmd='agree' then
         if (detail->>'buyer')::boolean=own or choice is not true then raise exception 'DENIED'; end if;
         if detail->>'kind'='move' then
           select * into s from services where id=b.service for share;
           j.slot:=reserve_slot(s,j,detail,(price_terms->>'buffer')::int);
         elsif detail->>'kind'='extra' then j.extras:=j.extras+amount(detail->>'amount'); end if;
         j.changes:=j.changes||detail;
       end if;
       j.pending_change:=null;
     elsif j.pending_change is not null then raise exception 'CONFLICT';
     elsif cmd='arrive' and not own and j.state='scheduled' and
       now() between lower(j.slot)+make_interval(mins=>(price_terms->>'buffer')::int-30) and upper(j.slot) then j.state:='arrived';
     elsif cmd='deliver' and not own and j.state='arrived' and choice then j.evidence:=note; j.state:='delivered';
     elsif cmd='finish' and own and choice and j.state='delivered' then j.state:='complete';
     elsif j.state='active' then
       select * into m from milestones where project=j.id and id=(p->>'step')::uuid;
       if not found then raise exception 'DENIED'; end if;
       prior:=m.state;
       if cmd='beginStep' and not own and m.state='agreed' then m.state:='started';
       elsif cmd='submitStep' and not own and m.state in ('started','revision') and choice then
         perform save_file(j.id,null,m.id,p->'file'); m.state:='submitted'; m.reason:=null;
       elsif cmd='revise' and own and m.state='submitted' and m.revisions<(m.terms->>'limit')::int then
         m.revisions:=m.revisions+1; m.state:='revision'; m.reason:=note;
       elsif cmd='approveStep' and own and choice and m.state='submitted' then m.state:='accepted';
       elsif cmd='disputeStep' and m.state in ('started','submitted','revision') then
         m.state:='disputed'; m.reason:=note; j.state:='disputed';
       else raise exception 'DENIED'; end if;
       update milestones set state=m.state,revisions=m.revisions,reason=m.reason where id=m.id;
       if not exists(select from milestones where project=j.id and state<>'accepted') then j.state:='complete'; end if;
     else raise exception 'DENIED'; end if;
   else raise exception 'DENIED'; end if;
   if touch then
     update projects set version=version+1,state=j.state,winner=j.winner,slot=j.slot,pending_change=j.pending_change,
       changes=j.changes,extras=j.extras,evidence=j.evidence,reason=j.reason where id=j.id;
   end if;
 end if;

 insert into audit(actor,request,command,fingerprint,before_state,after_state,reason)
 values(me,rid,cmd,fp,prior,coalesce(m.state,j.state,s.state),note) returning id into ev;
 insert into timeline values(ev,j.id,b.id,s.id,m.id,detail);
 if cmd in ('requestQuotes','award','cancelProject') then
   insert into outbox(recipient,event,kind)
     select seller,ev,'commission.'||cmd from bids where project=j.id and seller<>me and (not closed or cmd='award')
     union select j.buyer,ev,'commission.'||cmd where j.buyer<>me;
 elsif recipient_id is not null and recipient_id<>me then
   insert into outbox(recipient,event,kind) values(recipient_id,ev,'commission.'||cmd);
 end if;
 return '{}';
exception when data_exception or not_null_violation then raise exception 'INVALID';
 when unique_violation then raise exception 'CONFLICT';
end $$;

create function public.commission_board_v1() returns jsonb language sql stable security invoker set search_path='' as $$
 select commission_private.board()
$$;
create function public.commission_v1(cmd text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select commission_private.act(cmd,payload)
$$;
revoke all on all functions in schema commission_private from public,anon,authenticated;
revoke all on function public.commission_v1(text,jsonb),public.commission_board_v1() from public,anon,authenticated;
grant execute on function commission_private.act(text,jsonb),public.commission_v1(text,jsonb) to authenticated;
grant execute on function commission_private.board(),public.commission_board_v1() to anon,authenticated;

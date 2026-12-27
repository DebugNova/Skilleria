-- Synthetic development only. Revoke both commerce entry points to contain.
-- Preserve journal and case history. No public payment ingestion or staff grants.
create schema commerce_private;
revoke all on schema commerce_private from public,anon,authenticated;
grant usage on schema commerce_private to authenticated;
set local search_path=commerce_private,identity_private,pg_catalog;

create table prices (
 version text primary key, currency text not null check(currency='INR'),
 price int not null check(price>0), days int not null check(days>0),
 grace int not null check(grace>=0), trial int not null check(trial=0),
 listings int not null, seats int not null, tax text not null, refunds text not null,
 success_fee boolean not null default false, tools boolean not null default false,
 service_fee boolean not null default false, freelance_fee boolean not null default false,
 promotion boolean not null default false,
 -- No alternate fee or placement may be enabled before a reviewed migration.
 check(not (success_fee or tools or service_fee or freelance_fee or promotion))
);
insert into prices(version,currency,price,days,grace,trial,listings,seats,tax,refunds)
 values('test-1','INR',49900,30,3,0,25,8,'unassessed','manual');
create table orders (
 id uuid primary key default gen_random_uuid(), payer uuid not null references accounts,
 team uuid references teams, project uuid references commission_private.projects,
 seller uuid references accounts, terms jsonb not null, amount bigint not null check(amount between 1 and 99999999999),
 created timestamptz not null default clock_timestamp(), paid timestamptz, through_at timestamptz,
 cancelled boolean not null default false, previous uuid references orders,
 state text not null default 'pending' check(state in ('pending','failed','cancelled','timeout','paid','partial','refunded','chargeback')),
 transfer text not null default 'none' check(transfer in ('none','eligible','processing','failed','settled','reversed')),
 returned bigint not null default 0, sent bigint not null default 0, held boolean not null default false,
 check(returned>=0 and sent>=0 and returned+sent<=amount),
 check((team is not null and project is null and seller is null) or
       (team is null and project is not null and seller is not null and payer<>seller))
);
create unique index pending_plan on orders(team) where state='pending';
create unique index one_collection on orders(project) where state not in ('failed','cancelled','timeout');
create index payer_orders on orders(payer);
create index seller_orders on orders(seller);
create index team_orders on orders(team,through_at desc);
create index project_orders on orders(project);
create index previous_order on orders(previous);

create table approvals (
 id uuid primary key default gen_random_uuid(), proposer uuid not null references staff,
 approver uuid references staff, purchase uuid references orders, target uuid references accounts,
 action text not null check(action in ('suspend','restore','refund')), amount bigint,
 reason text not null, decision text, created timestamptz not null default now(),
 state text not null default 'pending' check(state in ('pending','approved','declined','posted')),
 check(approver<>proposer),
 check((action='refund' and amount>0 and purchase is not null and target is null)
    or (action<>'refund' and purchase is null and target is not null))
);
create index proposal_staff on approvals(proposer);
create index decision_staff on approvals(approver);
create index target_actions on approvals(target);
create index order_actions on approvals(purchase);
create unique index open_restriction on approvals(target) where state='pending';
create unique index open_refund on approvals(purchase) where state in ('pending','approved');

create table events (
 id uuid primary key, purchase uuid not null, operation uuid not null, kind text not null,
 fingerprint bytea not null, received timestamptz not null default clock_timestamp(),
 result text not null default 'exception'
);
create index event_purchase on events(purchase);
create unique index operation_once on events(operation,kind) where result='posted';
-- A row is a matched debit and credit in the same currency and amount.
create table journal (
 event uuid primary key references events, purchase uuid not null references orders,
 debit text not null, credit text not null, amount bigint not null check(amount>0),
 currency text not null default 'INR' check(currency='INR'), check(debit<>credit)
);
create index order_journal on journal(purchase);
create table statements (
 id uuid primary key, purchase uuid not null references orders,
 collected bigint not null, returned bigint not null, sent bigint not null,
 matched boolean not null, checked timestamptz not null default clock_timestamp()
);
create index order_checks on statements(purchase,checked);

create table reviews (
 id uuid primary key default gen_random_uuid(), project uuid references commission_private.projects,
 record uuid references work_private.records, author uuid not null references accounts,
 subject uuid not null references accounts, stars int not null check(stars between 1 and 5),
 body text not null, reply text, removed boolean not null default false,
 check(author<>subject and num_nonnulls(project,record)=1),
 unique(project,author), unique(record,author)
);
create index authored on reviews(author);
create index received on reviews(subject);
create table cases (
 id uuid primary key default gen_random_uuid(), reporter uuid not null references accounts,
 kind text not null, reason text not null, urgent boolean not null default false,
 review uuid references reviews, issue uuid unique references work_private.issues,
 project uuid references commission_private.projects, team uuid references teams, purchase uuid references orders,
 assigned uuid references staff, first_reviewer uuid references staff,
 due timestamptz not null default now()+interval '24 hours', version int not null default 1,
 state text not null default 'open' check(state in ('open','assigned','decided','appealed','closed')),
 created timestamptz not null default clock_timestamp()
);
create index reporter_cases on cases(reporter,created);
create index assigned_cases on cases(assigned);
create index previous_reviewer on cases(first_reviewer);
create index review_cases on cases(review);
create unique index one_challenge on cases(review) where state<>'closed';
create index project_cases on cases(project);
create index team_cases on cases(team);
create index payment_cases on cases(purchase);
create table history (
 id bigint generated always as identity primary key, ticket uuid not null references cases,
 actor uuid not null references accounts, action text not null, note text not null,
 recorded timestamptz not null default clock_timestamp()
);
create index case_history on history(ticket,id);
create index history_actor on history(actor);

do $$
declare r record;
begin
 for r in select tablename from pg_tables where schemaname='commerce_private' loop
  execute format('alter table commerce_private.%I enable row level security',r.tablename);
 end loop;
end $$;
revoke all on all tables in schema commerce_private from public,anon,authenticated;
revoke all on all sequences in schema commerce_private from public,anon,authenticated;

-- Only the new countersigned path can restrict an account. Preserve existing session checks.
alter function identity_private.perform_action(text,jsonb) rename to legacy_action;
revoke execute on function identity_private.legacy_action(text,jsonb) from public,anon,authenticated;
create function identity_private.perform_action(cmd text,payload jsonb) returns jsonb
 language plpgsql security definer set search_path='' as $$
begin
 if cmd='restrict' then raise exception 'DENIED'; end if;
 return identity_private.legacy_action(cmd,payload);
end $$;
revoke all on function identity_private.perform_action(text,jsonb) from public,anon;
grant execute on function identity_private.perform_action(text,jsonb) to authenticated;

-- Do not grant a paid benefit on order creation, a redirect, or approval of work.
create function plan(tid uuid) returns jsonb language sql stable set search_path=pg_catalog,commerce_private as $$
 with last_term as (
 select * from orders where team=tid and paid is not null order by through_at desc limit 1
 ), status as (
 select *,case when state in ('refunded','chargeback') then 'expired'
 when through_at>now() then case when cancelled then 'ending' else 'active' end
 when not cancelled and through_at+(terms->>'grace')::int*interval '1 day'>now()
 and exists(select from orders n where n.previous=last_term.id and n.state in ('failed','timeout')) then 'grace'
 else 'expired' end as benefit from last_term
 )
 select coalesce((select jsonb_build_object('state',benefit,'through',through_at,
 'listings',case when benefit='expired' then 10 else (terms->>'listings')::int end,
 'seats',case when benefit='expired' then 3 else (terms->>'seats')::int end) from status),
 '{"state":"free","listings":10,"seats":3}'::jsonb)
$$;
create function enforce_limit() returns trigger language plpgsql set search_path=pg_catalog,commerce_private as $$
declare limits jsonb;
begin
 perform from identity_private.teams where id=new.team for update;
 limits:=plan(new.team);
 if tg_table_name='members' then
  if tg_op='UPDATE' and not old.revoked and not new.revoked then return new; end if;
  if not new.revoked and (select count(*)+1 from identity_private.members where team=new.team and not revoked and person<>new.person)>=(limits->>'seats')::int then raise exception 'LIMIT'; end if;
 elsif tg_op='UPDATE' and old.state in ('open','pending') and new.state in ('open','pending') then return new;
 elsif new.state in ('open','pending') and (select count(*) from work_private.jobs where team=new.team and id<>new.id and state in ('open','pending'))>=(limits->>'listings')::int then raise exception 'LIMIT'; end if;
 return new;
end $$;
create trigger seat_limit before insert or update of revoked on identity_private.members for each row execute function enforce_limit();
create trigger listing_limit before insert or update of state on work_private.jobs for each row execute function enforce_limit();

-- Trusted test harness only. Normalized, authenticated fixture events, never browser data.
create function ingest(e jsonb) returns text language plpgsql
set search_path=pg_catalog,commerce_private,identity_private as $$
declare
 eid uuid:=(e->>'event')::uuid; oid uuid:=(e->>'order')::uuid; op uuid:=(e->>'operation')::uuid;
 k text:=e->>'kind'; n bigint:=(e->>'amount')::bigint; o orders; fp bytea:=token_hash(e::text);
 outcome text:='exception'; dr text; cr text; account_name text; ev bigint;
begin
 if e->>'mode' is distinct from 'synthetic' or n is null or n<=0 then raise exception 'INVALID'; end if;
 insert into events(id,purchase,operation,kind,fingerprint) values(eid,oid,op,k,fp) on conflict(id) do nothing;
 if not found then
  if not exists(select from events where id=eid and fingerprint=fp) then raise exception 'CONFLICT'; end if;
  return 'duplicate';
 end if;
 select * into o from orders where id=oid for update;
 if not found then return outcome; end if;
 if e->>'payer' is distinct from o.payer::text or e->>'currency' is distinct from 'INR'
  or e->>'seller' is distinct from o.seller::text then
  update orders set held=true where id=oid;
  return outcome;
 end if;
 account_name:=case when o.team is null then 'payable' else 'plan' end;
 if exists(select from events where operation=op and kind=k and result='posted') then
  if exists(select from events where operation=op and kind=k and purchase=oid and result='posted'
   and fingerprint=token_hash(jsonb_set(e,'{event}',to_jsonb(id))::text)) then outcome:='duplicate'; end if;
 elsif k in ('failed','timeout','cancelled','paid') and n=o.amount then
  if o.state='pending' then
   if k='paid' then
    dr:='clearing'; cr:=account_name;
    update orders set state=k,paid=now(),
     transfer=case when team is null then 'eligible' else 'none' end,
     through_at=case when team is not null then greatest(now(),(select through_at from orders where id=o.previous))
       +(terms->>'days')::int*interval '1 day' end where id=oid;
   else update orders set state=k where id=oid;
   end if;
   outcome:='posted';
  elsif k<>'paid' then outcome:='ignored';
  end if;
 elsif k in ('refund','chargeback') and o.state in ('paid','partial') and n<=o.amount-o.returned-o.sent
  and o.transfer<>'processing' and (k='chargeback' or (not o.held and exists(
    select from approvals where id=op and purchase=oid and amount=n and state='approved'))) then
  dr:=account_name; cr:='clearing';
  update orders set returned=returned+n,state=case when k='chargeback' then 'chargeback'
   when returned+n=amount then 'refunded' else 'partial' end,held=held or k='chargeback',
   transfer=case when returned+n=amount then 'none' else transfer end where id=oid;
  if k='refund' then update approvals set state='posted' where id=op;
  else insert into cases(reporter,kind,reason,purchase) values(o.payer,'refund','chargeback',oid); end if;
  outcome:='posted';
 elsif o.seller is not null and e->>'seller'=o.seller::text and o.state in ('paid','partial') then
  if k='processing' and not o.held and o.transfer in ('eligible','failed','reversed') and n=o.amount-o.returned
   and exists(select from commission_private.projects where id=o.project and state='complete')
   and not exists(select from approvals where purchase=oid and state in ('pending','approved'))
   and not exists(select from events where operation=op and result='posted') then
   update orders set transfer=k where id=oid; outcome:='posted';
  elsif k in ('settled','failedTransfer') and o.transfer='processing' and n=o.amount-o.returned
   and exists(select from events where purchase=oid and operation=op and kind='processing' and result='posted')
   and not exists(select from events where operation=op and kind in ('failedTransfer','settled') and result='posted') then
   if k='settled' then
    dr:='payable'; cr:='clearing';
    update orders set transfer=k,sent=n where id=oid;
   else update orders set transfer='failed',held=true where id=oid;
   end if;
   outcome:='posted';
  elsif k='reversed' and o.transfer='settled' and n=o.sent
    and exists(select from events where purchase=oid and operation=op and kind='settled' and result='posted') then
   dr:='clearing'; cr:='payable';
   update orders set transfer=k,sent=0,held=true where id=oid; outcome:='posted';
  end if;
 end if;
 if outcome='posted' then
  if dr is not null then insert into journal(event,purchase,debit,credit,amount) values(eid,oid,dr,cr,n); end if;
  insert into audit(actor,request,command,fingerprint,before_state,after_state)
    values(o.payer,eid,'synthetic.'||k,fp,o.state,k) returning id into ev;
  insert into outbox(recipient,event,kind) select id,ev,'desk.invoice' from accounts
   where id in (o.payer,o.seller) and updates and closure is null;
 end if;
 if outcome='exception' then update orders set held=true where id=oid; end if;
 update events set result=outcome where id=eid;
 return outcome;
end $$;

-- Compare independent gross collection, returns and net transfers with both order and postings.
create function reconcile(run_id uuid,oid uuid,gross bigint,refunds bigint,payout bigint) returns boolean
 language plpgsql set search_path=pg_catalog,commerce_private as $$
declare o orders; ok boolean;
begin
 select * into strict o from orders where id=oid for update;
 select gross=case when o.paid is null then 0 else o.amount end and refunds=o.returned and payout=o.sent
  and gross=coalesce(sum(j.amount) filter(where e.kind='paid'),0)
  and refunds=coalesce(sum(j.amount) filter(where e.kind in ('refund','chargeback')),0)
  and payout=coalesce(sum(case e.kind when 'settled' then j.amount when 'reversed' then -j.amount else 0 end),0)
  and gross-refunds-payout=coalesce(sum(case when j.debit='clearing' then j.amount else -j.amount end),0)
 into ok from journal j join events e on e.id=j.event where j.purchase=oid;
 insert into statements(id,purchase,collected,returned,sent,matched) values(run_id,oid,gross,refunds,payout,ok);
 update orders set held=not ok or state='chargeback' where id=oid;
 return ok;
end $$;

-- Link legacy reports to one persistent support trail. Attendance and wage remedies
-- continue through work_v1, so a case resolution cannot manufacture a wage receipt.
create function track() returns trigger language plpgsql
 set search_path=pg_catalog,commerce_private,identity_private as $$
declare h audit; cid uuid;
begin
 if tg_table_name='issues' then
  if tg_op='INSERT' then
   insert into cases(reporter,kind,reason,issue,team)
    select new.reporter,case when new.kind='dispute' then 'wage' else 'work' end,new.reason,new.id,j.team
    from work_private.jobs j where j.id=new.job;
  else
   update cases set assigned=new.reviewer,state=case when new.decision is null then 'assigned' else 'decided' end,
    version=version+1 where issue=new.id returning id into cid;
   insert into history(ticket,actor,action,note) values(cid,new.reviewer,
    case when new.decision is null then 'claim' else 'decide' end,coalesce(new.decision,''));
  end if;
 elsif tg_table_name='reports' then
  insert into cases(reporter,kind,reason,team) values(new.person,'abuse',new.reason,new.team);
 else
  select * into h from audit where id=new.id;
  if h.command in ('reportTask','complaint','disputeStep') then
   insert into cases(reporter,kind,reason,project) values(h.actor,'project',h.reason,new.project);
  end if;
 end if;
 return new;
end $$;
create trigger work_cases after insert or update on work_private.issues for each row execute function track();
create trigger business_cases after insert on identity_private.reports for each row execute function track();
create trigger commission_cases after insert on commission_private.timeline for each row execute function track();

create function outcomes(who uuid) returns table(project uuid,record uuid,subject uuid,title text)
language sql stable set search_path=pg_catalog as $$
 select p.id,null::uuid,case when who=p.buyer then b.seller else p.buyer end,p.terms->>'title'
 from commission_private.projects p join commission_private.bids b on b.id=p.winner
 where p.state='complete' and who in (p.buyer,b.seller)
 union all
 select null::uuid,r.id,case when who=a.person then t.owner else a.person end,j.terms->>'title'
 from work_private.records r join work_private.applications a on a.id=r.application
 join work_private.jobs j on j.id=a.job join identity_private.teams t on t.id=j.team
 where r.outcome='complete' and a.state='complete' and who in (a.person,t.owner)
 and work_private.independent(t,a.person) and exists(select from identity_private.audit h
 join work_private.events e on e.id=h.id where e.application=a.id and h.actor=t.owner and h.command='confirm')
$$;

create function independent(c cases,who uuid) returns boolean language sql stable
set search_path=pg_catalog,commerce_private as $$
 select who<>c.reporter and who is distinct from c.first_reviewer
 and not exists(select from reviews where id=c.review and who in (author,subject))
 and not exists(select from reviews v join work_private.records z on z.id=v.record
   join work_private.applications a on a.id=z.application join work_private.jobs j on j.id=a.job
   join identity_private.teams t on t.id=j.team where v.id=c.review and not work_private.independent(t,who))
 and not exists(select from identity_private.teams t where t.id=c.team and not work_private.independent(t,who))
 and not exists(select from work_private.issues i join work_private.applications a on a.id=i.application where i.id=c.issue and a.person=who)
 and not exists(select from commission_private.projects p left join commission_private.bids b on b.project=p.id
   where p.id=c.project and (p.buyer=who or b.seller=who))
 and not exists(select from orders o left join identity_private.teams t on t.id=o.team
   where o.id=c.purchase and (who in (o.payer,o.seller) or (o.team is not null and not work_private.independent(t,who))))
$$;

-- Explicit finance assignment in addition to live factor-bound staff authority.
create table finance(person uuid primary key references staff);
alter table finance enable row level security;
revoke all on finance from public,anon,authenticated;

create function billing(who uuid,fin boolean) returns jsonb language sql stable
 set search_path=pg_catalog,commerce_private,identity_private as $$
 select jsonb_build_object(
 'price',(select to_jsonb(p) from prices p where version='test-1'),
 'plans',coalesce((select jsonb_agg(plan(t.id)||jsonb_build_object('team',t.id,'title',t.label,'renew',not exists(select from orders where team=t.id and (state='pending' or (state in ('paid','partial') and through_at>now()+interval '3 days')))))
  from teams t where owner=who and badge(t)='approved' and valid_until>now()),'[]'),
 'projects',coalesce((select jsonb_agg(jsonb_build_object('project',p.id,'title',p.terms->>'title',
  'amount',(b.offers->-1->>'total')::bigint+p.extras,'local',p.local_job))
  from commission_private.projects p join commission_private.bids b on b.id=p.winner
  where p.buyer=who and p.state='complete' and not exists(select from orders where project=p.id
   and state not in ('failed','cancelled','timeout'))),'[]'),
 'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'amount',o.amount,'state',o.state,
  'transfer',o.transfer,'terms',o.terms,'paid',o.paid,'created',o.created,'sent',o.sent,'returned',o.returned,
  'held',o.held,'payer',o.payer=who,'participant',coalesce(who in (o.payer,o.seller),false),'team',o.team,'matched',(select matched from statements
   where purchase=o.id order by checked desc limit 1)) order by created desc)
  from orders o where who in (o.payer,o.seller) or fin),'[]'),
 'exceptions',case when fin then (select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'order',purchase,'date',received))
  from events e where result='exception' and not exists(select from statements st
    where st.purchase=e.purchase and st.matched and st.checked>e.received)) end)
$$;

create function desk(who uuid,level_name text,fin boolean) returns jsonb language sql stable
 set search_path=pg_catalog,commerce_private,identity_private as $$
 select jsonb_build_object(
 'finance',fin,
 'outcomes',coalesce((select jsonb_agg(to_jsonb(x)-'subject') from outcomes(who) x
  where not exists(select from reviews where author=who and (project=x.project or record=x.record))),'[]'),
 'ratings',coalesce((select jsonb_agg(jsonb_build_object('stars',stars,'count',n)) from
  (select stars,count(*) n from reviews where subject=who and not removed group by stars) d),'[]'),
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'mine',author=who,'stars',stars,
  'body',body,'reply',reply,'removed',removed,'title',coalesce(p.terms->>'title',j.terms->>'title')))
  from reviews r left join commission_private.projects p on p.id=r.project
  left join work_private.records rec on rec.id=r.record left join work_private.applications a on a.id=rec.application
  left join work_private.jobs j on j.id=a.job where who in (author,subject)),'[]'),
 'cases',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'version',c.version,'kind',c.kind,'state',c.state,
  'urgent',c.urgent,'due',c.due,'created',c.created,'review',c.review,'issue',c.issue,'subject',case when who in (r.author,r.subject) then r.body end,
  'mine',c.reporter=who or coalesce(who in (r.author,r.subject),false),
  'owner',coalesce(c.assigned=who and level_name is not null and independent(c,who),false),
  'canClaim',coalesce(c.assigned is null and level_name is not null and independent(c,who)
     and (not c.urgent or level_name='lead') and (c.issue is null or c.first_reviewer is not null),false),
  'appealed',c.first_reviewer is not null,
  'reason',case when c.reporter=who or c.assigned=who then c.reason end,
  'evidence',case when c.assigned=who then concat_ws(' · ',c.project,c.team,c.purchase,r.body,r.reply) end,
  'history',(select jsonb_agg(jsonb_build_object('action',action,'note',note,'date',recorded) order by h.id)
   from history h where ticket=c.id and (c.assigned=who or h.actor=who or
     (action in ('decide','remove','retain','closeCase') and (c.reporter=who or who in (r.author,r.subject))))))
  order by c.urgent desc,c.due) from cases c left join reviews r on c.review=r.id
  where c.reporter=who or who in (r.author,r.subject) or
    (level_name is not null and independent(c,who) and (not c.urgent or level_name='lead'))),'[]'),
 'approvals',coalesce((select jsonb_agg(to_jsonb(d)||jsonb_build_object('mine',proposer=who) order by created desc)
  from approvals d where level_name is not null and (action<>'refund' or fin)),'[]'),
 'stats',case when level_name is not null then jsonb_build_object('users',(select count(*) from accounts),
  'teams',(select count(*) from teams),'listings',(select count(*) from work_private.jobs),
  'open',(select count(*) from cases where state<>'closed'),'overdue',(select count(*) from cases where state in ('open','assigned','appealed') and due<now()),
  'urgent',(select count(*) from cases where urgent and state<>'closed'),
  'categories',(select jsonb_object_agg(category,enabled) from public.market_categories where market='guwahati')) end,
 'users',case when level_name is not null then (select jsonb_agg(jsonb_build_object('id',id,'restricted',restricted))
  from accounts where closure is null and not exists(select from staff where person=id)) end)
$$;

create function act(cmd text,p jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,commerce_private,identity_private,pg_temp as $$
declare
 me uuid:=auth.uid(); w jsonb:=perform_action('load','{}'); authority_name text:=w->>'authority';
 fin boolean:=authority_name is not null and exists(select from finance where person=me);
 rid uuid:=(p->>'request')::uuid; fp bytea:=token_hash('desk:'||cmd||p::text);
 tid uuid:=(p->>'team')::uuid; pid uuid:=(p->>'project')::uuid; obj uuid:=(p->>'id')::uuid;
 detail text:=nullif(trim(p->>'note'),''); k text:=p->>'kind'; amount_due bigint;
 t teams; o orders; prior orders; v prices; d approvals; r reviews; c cases; x record;
 recipient_id uuid; ev bigint; before_status text; after_status text;
begin
 if (w#>>'{account,eligible}')::boolean is not true or (w#>>'{account,restricted}')::boolean
   or w#>>'{account,closure}' is not null then raise exception 'DENIED'; end if;
 if cmd='load' then
  if p->>'view'='billing' then return billing(me,false); end if;
  if p->>'view'='contact' then return desk(me,null,false); end if;
  return desk(me,authority_name,fin)||billing(me,fin);
 end if;
 if cmd is null or rid is null or octet_length(p::text)>14000 then raise exception 'INVALID'; end if;
 if exists(select from audit where actor=me and request=rid) then
  if not exists(select from audit where actor=me and request=rid and fingerprint=fp) then raise exception 'CONFLICT'; end if;
  return '{}';
 end if;
 if (select count(*) from audit where actor=me and recorded>now()-interval '1 minute')>=90 then raise exception 'LIMIT'; end if;
 if cmd not in ('order','cancelPlan','cancelOrder') and work_private.clean(detail) is not true then raise exception 'INVALID'; end if;

 if cmd in ('order','cancelPlan') then
  select * into strict v from prices where version='test-1';
  if tid is not null then
   select * into t from teams where id=tid and owner=me and badge(teams)='approved' and valid_until>now() for update;
   if not found or pid is not null then raise exception 'DENIED'; end if;
   select * into prior from orders where team=tid and paid is not null order by through_at desc limit 1 for update;
  end if;
  if cmd='cancelPlan' then
   update orders set cancelled=true where id=prior.id and not cancelled and not exists(
    select from orders where team=tid and state='pending');
   if not found then raise exception 'DENIED'; end if;
  else
   if p->'consent' is distinct from 'true'::jsonb or p->>'price' is distinct from v.version or
    p-array['request','team','project','consent','price','expected']<>'{}' then raise exception 'INVALID'; end if;
   if t.id is not null then
    if prior.through_at>now()+interval '3 days' and prior.state in ('paid','partial') then raise exception 'DENIED'; end if;
    amount_due:=v.price;
    insert into orders(payer,team,terms,amount,previous) values(me,tid,to_jsonb(v)||jsonb_build_object('title',t.label),amount_due,
     case when prior.state in ('paid','partial') and not prior.cancelled then prior.id end);
   else
    select b.seller,pj.terms->>'title' title,(b.offers->-1->>'total')::bigint+pj.extras total,pj.local_job into x
     from commission_private.projects pj join commission_private.bids b on b.id=pj.winner
     where pj.id=pid and pj.buyer=me and pj.state='complete' for update of pj;
    if not found then raise exception 'DENIED'; end if;
    amount_due:=x.total;
    insert into orders(payer,project,seller,terms,amount) values(me,pid,x.seller,
     jsonb_build_object('title',x.title,'version',v.version,'currency','INR','tax',v.tax,
     'fee',0,'discount',0,'refunds',v.refunds,'local',x.local_job,'payout',amount_due),amount_due);
   end if;
   if amount_due is distinct from (p->>'expected')::bigint then raise exception 'STALE'; end if;
  end if;
  recipient_id:=me;
 elsif cmd='cancelOrder' then
  update orders set state='cancelled' where id=obj and payer=me and state='pending';
  if not found then raise exception 'DENIED'; end if;
 elsif cmd in ('suspend','restore','refund') then
  if authority_name is null then raise exception 'DENIED'; end if;
  if cmd='refund' then
   select * into o from orders where id=obj for update;
   amount_due:=(p->>'amount')::bigint;
   if (fin and o.payer<>me and me is distinct from o.seller and not o.held and o.transfer<>'processing'
    and o.state in ('paid','partial') and amount_due between 1 and o.amount-o.returned-o.sent
    and not exists(select from teams t1 where t1.id=o.team and not work_private.independent(t1,me))) is not true then raise exception 'DENIED'; end if;
   insert into approvals(action,purchase,amount,reason,proposer) values(cmd,obj,amount_due,detail,me);
  else
   if not exists(select from accounts where id=obj and restricted=(cmd='restore') and closure is null)
     or exists(select from staff where person=obj) then raise exception 'DENIED'; end if;
   insert into approvals(action,target,reason,proposer) values(cmd,obj,detail,me);
  end if;
 elsif cmd in ('approve','decline') then
  select * into d from approvals where id=obj and state='pending' for update;
  if not found or authority_name is distinct from 'lead' or d.proposer=me
    or (cmd='approve' and not exists(select from accounts a join staff s on s.person=a.id
        join auth.mfa_factors f on f.id=s.factor and f.user_id=s.person and f.status='verified'
        where a.id=d.proposer and a.eligible and a.closure is null and not a.restricted)) or (d.action='refund' and not fin)
    then raise exception 'DENIED'; end if;
  if d.action='refund' then
   select * into strict o from orders where id=d.purchase for update;
   if me in (o.payer,o.seller) or exists(select from teams t1 where t1.id=o.team and not work_private.independent(t1,me))
    then raise exception 'DENIED'; end if;
   if cmd='approve' and (exists(select from teams z where z.id=o.team and not work_private.independent(z,d.proposer))
    or o.held or o.transfer='processing' or d.amount>o.amount-o.returned-o.sent or
    not exists(select from finance where person=d.proposer)) then raise exception 'STALE'; end if;
  elsif cmd='approve' then
   if exists(select from staff where person=d.target) then raise exception 'DENIED'; end if;
   update accounts set restricted=d.action='suspend',version=version+1,marketing=false
    where id=d.target and closure is null and restricted=(d.action='restore');
   if not found then raise exception 'STALE'; end if;
   update shares set revoked=true where person=d.target;
  end if;
  update approvals set state=case when cmd='approve' then 'approved' else 'declined' end,approver=me,decision=detail where id=obj;
 elsif cmd='rate' then
  select * into x from outcomes(me) where coalesce(project,record)=obj;
  if not found then raise exception 'DENIED'; end if;
  insert into reviews(project,record,author,subject,stars,body) values(x.project,x.record,me,x.subject,(p->>'stars')::int,detail);
  recipient_id:=x.subject;
 elsif cmd in ('reply','challenge') then
  select * into r from reviews where id=obj and me in (author,subject) for update;
  if not found then raise exception 'DENIED'; end if;
  if cmd='reply' then
   if me<>r.subject or r.reply is not null or r.removed then raise exception 'DENIED'; end if;
   update reviews set reply=detail where id=r.id;
   recipient_id:=r.author;
  else
   insert into cases(reporter,kind,reason,review) values(me,'review',detail,r.id) returning * into c;
  end if;
 elsif cmd='report' then
  if k is null or k not in ('wage','unsafe','abuse','harassment','refund','support') then raise exception 'INVALID'; end if;
  if (select count(*) from cases where reporter=me and created>now()-interval '1 day')>=10 then raise exception 'LIMIT'; end if;
  if obj is not null then
   select * into o from orders where id=obj and me in (payer,seller);
   if not found or k<>'refund' then raise exception 'DENIED'; end if;
  end if;
  insert into cases(reporter,kind,reason,purchase,urgent,due) values(me,k,detail,obj,k in ('unsafe','harassment'),
   case when k in ('unsafe','harassment') then now() else now()+interval '24 hours' end) returning * into c;
  recipient_id:=me;
 else
  select * into c from cases where id=obj for update;
  if not found then raise exception 'DENIED'; end if;
  if c.version is distinct from (p->>'version')::int then raise exception 'STALE'; end if;
  before_status:=c.state;
  if c.review is not null then select * into strict r from reviews where id=c.review for update; end if;
  if cmd in ('attach','appeal') then
   if (me=c.reporter or me in (r.author,r.subject)) is not true then raise exception 'DENIED'; end if;
   if cmd='appeal' then
    if c.state not in ('closed','decided') or c.first_reviewer is not null then raise exception 'DENIED'; end if;
    c.state:='appealed'; c.first_reviewer:=c.assigned; c.assigned:=null;
    c.due:=case when c.urgent then now() else now()+interval '24 hours' end;
   elsif c.state not in ('open','assigned','appealed') then raise exception 'DENIED'; end if;
  elsif authority_name is not null and independent(c,me) and (not c.urgent or authority_name='lead') then
   if cmd='claim' and c.assigned is null and (c.issue is null or c.first_reviewer is not null) then
    c.state:='assigned'; c.assigned:=me;
   elsif c.assigned=me and c.state='assigned' and (c.issue is null or c.first_reviewer is not null) then
    if cmd='escalate' and not c.urgent then
     c.urgent:=true; c.due:=now(); c.assigned:=null; c.state:='open';
    elsif cmd in ('remove','retain') and r.id is not null then
     update reviews set removed=cmd='remove' where id=c.review;
     c.state:='decided';
    elsif cmd='decide' and r.id is null then c.state:='decided';
    else raise exception 'DENIED'; end if;
   elsif cmd='closeCase' and c.assigned=me and c.state='decided' then c.state:='closed';
   else raise exception 'DENIED'; end if;
   recipient_id:=c.reporter;
  else raise exception 'DENIED'; end if;
  update cases set assigned=c.assigned,first_reviewer=c.first_reviewer,state=c.state,due=c.due,urgent=c.urgent,
    version=version+1 where id=c.id;
  insert into history(ticket,actor,action,note) values(c.id,me,cmd,detail);
 end if;
 after_status:=c.state;
 insert into audit(actor,request,command,fingerprint,before_state,after_state)
  values(me,rid,'desk.'||cmd,fp,before_status,after_status) returning id into ev;
 insert into outbox(recipient,event,kind)
  select a.id,ev,case when c.urgent then 'desk.urgent' when c.id is not null then 'desk.case'
    when cmd in ('rate','reply') then 'desk.review' else 'desk.invoice' end
  from accounts a where a.closure is null and a.updates and
   (a.id=recipient_id or (a.id=c.assigned and cmd='attach') or (a.id in (r.author,r.subject) and cmd in ('retain','remove','closeCase'))
   or (c.urgent and c.assigned is null and exists(select from staff where person=a.id and authority='lead' and independent(c,a.id))));
 return '{}';
exception when data_exception or not_null_violation or check_violation then raise exception 'INVALID';
 when unique_violation then raise exception 'CONFLICT';
end $$;

create function public.commerce_v1(cmd text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select commerce_private.act(cmd,payload)
$$;
revoke all on all functions in schema commerce_private from public,anon,authenticated;
revoke all on function public.commerce_v1(text,jsonb) from public,anon,authenticated;
grant execute on function commerce_private.act(text,jsonb),public.commerce_v1(text,jsonb) to authenticated;
reset search_path;

-- Server-side opening search. Repair forward: revoke work_find_v1 and work_private.find, then
-- restore the previous matches(jsonb,jsonb) body. No table data depends on this migration.
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
set local search_path=work_private,identity_private,pg_catalog;

-- How people say it → what an employer is likely to have typed. An empty list is a filler word.
create table aliases (
  word text primary key check(word=lower(word) and length(word) between 1 and 40),
  means text[] not null
);
alter table aliases enable row level security;
revoke all on aliases from public,anon,authenticated;
insert into aliases(word,means) values
 ('kaam','{}'),('kam','{}'),('naukri','{}'),('nokri','{}'),('job','{}'),('jobs','{}'),('work','{}'),('in','{}'),('near','{}'),('me','{}'),
 ('chahiye','{}'),('wala','{}'),('ka','{}'),('ki','{}'),('ke','{}'),('for','{}'),('the','{}'),('a','{}'),('guwahati','{}'),
 ('काम','{}'),('नौकरी','{}'),('चाहिए','{}'),('का','{}'),('की','{}'),('के','{}'),('में','{}'),('কাম','{}'),('চাকৰি','{}'),('লাগে','{}'),
 ('bijli','{electric}'),('bijlee','{electric}'),('mistri','{electrician,plumber,mason,carpenter,technician}'),('mistry','{electrician,plumber,mason,carpenter,technician}'),
 ('बिजली','{electric}'),('मिस्त्री','{electrician,plumber,mason,carpenter,technician}'),('इलेक्ट्रीशियन','{electric}'),('বিজুলী','{electric}'),('মিস্ত্ৰী','{electrician,plumber,mason,carpenter,technician}'),
 ('nal','{plumb}'),('नल','{plumb}'),('प्लंबर','{plumb}'),('raj','{mason}'),('राजमिस्त्री','{mason}'),('ৰাজমিস্ত্ৰী','{mason}'),
 ('driver','{driv}'),('gadi','{driv,vehicle}'),('gaadi','{driv,vehicle}'),('ड्राइवर','{driv}'),('गाड़ी','{driv,vehicle}'),('চালক','{driv}'),('গাড়ী','{driv,vehicle}'),
 ('rasoi','{kitchen,cook,chef}'),('rasoiya','{cook,chef,kitchen}'),('khana','{cook,chef,food}'),('रसोइया','{cook,chef,kitchen}'),('खाना','{cook,chef,food}'),('ৰান্ধনি','{cook,chef,kitchen}'),
 ('cook','{chef,kitchen}'),('chef','{cook,kitchen}'),('waiter','{server,serving,banquet}'),('वेटर','{server,serving,banquet}'),('ৱেইটাৰ','{server,serving,banquet}'),
 ('safai','{clean,housekeep}'),('jhadu','{clean,housekeep}'),('सफाई','{clean,housekeep}'),('চাফাই','{clean,housekeep}'),('cleaner','{clean,housekeep}'),('cleaning','{clean,housekeep}'),
 ('dukaan','{shop,store,retail}'),('dukan','{shop,store,retail}'),('दुकान','{shop,store,retail}'),('দোকান','{shop,store,retail}'),('shop','{store,retail}'),
 ('chowkidar','{guard,security}'),('चौकीदार','{guard,security}'),('চকীদাৰ','{guard,security}'),('guard','{security}'),
 ('majdoor','{helper,labour,loading}'),('mazdoor','{helper,labour,loading}'),('majduri','{helper,labour,loading}'),('मजदूर','{helper,labour,loading}'),('শ্ৰমিক','{helper,labour,loading}'),('labour','{helper,loading}'),('labor','{labour,helper,loading}'),
 ('hisab','{account,book-keep,bookkeep}'),('हिसाब','{account,bookkeep}'),('হিচাপ','{account,bookkeep}'),('accountant','{account}'),('tally','{account}'),
 ('padhana','{tutor,teach}'),('teacher','{tutor,teach}'),('tuition','{tutor,teach}'),('शिक्षक','{tutor,teach}'),('শিক্ষক','{tutor,teach}'),
 ('darzi','{tailor,stitch}'),('दर्जी','{tailor,stitch}'),('দৰ্জী','{tailor,stitch}'),('nurse','{nursing,care}'),('नर्स','{nurs}'),('নাৰ্ছ','{nurs}'),
 ('computer','{data,developer,office}'),('कंप्यूटर','{data,developer,office}'),('receptionist','{front desk,reception}'),('hotel','{front desk,banquet,kitchen}'),('होटल','{front desk,banquet,kitchen}');

create function plain(s text) returns text language sql immutable set search_path='' as $$
 select ' '||trim(regexp_replace(translate(lower(coalesce(s,'')),'.,;:()/·–—"''’“”?!।़','                 '),'\s+',' ','g'))||' '
$$;
-- Every meaningful word has to be found: as typed, by a known alias, or as a near miss.
create function finds(doc text,q text) returns boolean language sql stable set search_path='' as $$
 select coalesce(bool_and(
   strpos(doc,case when length(w)<4 then ' '||w else w end)>0
   or exists(select from work_private.aliases a where a.word=w and (a.means='{}'
     or exists(select from unnest(a.means) m where strpos(doc,' '||m)>0)))
   or (length(w)>=5 and extensions.word_similarity(w,doc)>=.58)),true)
 from regexp_split_to_table(trim(work_private.plain(q)),' ') w where w<>''
$$;
create or replace function matches(d jsonb,f jsonb) returns boolean language sql stable set search_path=pg_catalog,work_private as $$
 select finds(plain(concat_ws(' ',d->>'title',d->>'duties',d->>'scope',d->>'certificate')),coalesce(f->>'q',''))
 and (coalesce(f->>'kind','all')='all' or f->>'kind'=d->>'kind' or
  (f->>'kind'='week' and (d->>'start')::timestamp<date_trunc('week',now() at time zone 'Asia/Kolkata')+interval '7 days'))
 and not exists(select from unnest(array['unit','experience','area','remote']) k where coalesce(f->>k,'')<>'' and f->>k<>d->>k)
 and (coalesce(f->>'day','')='' or exists(select from slots(d) u where to_char(lower(u) at time zone 'Asia/Kolkata','YYYY-MM-DD')=f->>'day'))
 and (coalesce(f->>'duration','')='' or (instant(d->>'end')-instant(d->>'start')<=interval '6 hours')=(f->>'duration'='short'))
$$;

create function find(f jsonb) returns jsonb language plpgsql stable security definer
set search_path=pg_catalog,work_private,identity_private,pg_temp as $$
declare size int; skip int; picked uuid[]; result jsonb;
begin
 begin
   size:=coalesce((f->>'limit')::int,12); skip:=coalesce((f->>'offset')::int,0);
   if f?'ids' then select coalesce(array_agg(value::uuid),'{}') into picked from jsonb_array_elements_text(f->'ids'); end if;
 exception when others then raise exception 'INVALID'; end;
 if (jsonb_typeof(f)='object' and length(coalesce(f->>'q',''))<=80 and size between 1 and 48 and skip between 0 and 5000
   and coalesce(f->>'sort','new') in ('new','soon') and coalesce(cardinality(picked),0)<=200
   and coalesce(f->>'day','') ~ '^(\d{4}-\d\d-\d\d)?$') is not true then raise exception 'INVALID'; end if;
 with hits as (
   select j.id,listing(j,t) item,j.posted,j.terms->>'start' starts
   from jobs j join teams t on t.id=j.team
   where j.state='open' and (picked is null or j.id=any(picked)) and available(j,t) and matches(j.terms,f)
 ), shown as (
   select item,row_number() over (order by case when f->>'sort'='soon' then starts end,posted desc,id) n from hits
 )
 select jsonb_build_object('total',(select count(*) from hits),
   'items',coalesce((select jsonb_agg(item order by n) from shown where n>skip and n<=skip+size),'[]'),
   'next',case when (select count(*) from hits)>skip+size then skip+size end) into result;
 return result;
end $$;
create function public.work_find_v1(filters jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
 select work_private.find(filters)
$$;
revoke all on function plain(text),finds(text,text),find(jsonb),public.work_find_v1(jsonb) from public,anon,authenticated;
grant execute on function find(jsonb),public.work_find_v1(jsonb) to anon,authenticated;

-- Reported by the performance advisor.
create index winning_bid on commission_private.projects(id,winner);

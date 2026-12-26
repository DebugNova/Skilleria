begin;
insert into public.markets(slug,name,published) values ('hidden-check','Synthetic',false);
set local role anon;
do $$
begin
  if exists (select from public.markets where slug='hidden-check') then raise exception 'Hidden market exposed'; end if;
  if (select count(*) from public.categories) <> 6 then raise exception 'Missing categories'; end if;
  begin
    insert into public.markets values ('write-check','Synthetic',false);
    raise exception 'Unexpected write';
  exception when insufficient_privilege then null;
  end;
end $$;
select current_user as actor, count(*) as markets, 'hidden read and insert denied' as checks from public.markets;
rollback;

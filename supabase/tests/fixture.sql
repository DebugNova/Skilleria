-- In-memory test databases only. Destroy by closing the database.
insert into public.markets values ('hidden','Test only',false);
insert into public.localities values ('hidden','hidden','Test only',true),('guwahati','hidden','Test only',false);
insert into public.market_categories values ('hidden','gig',true,true);
update public.market_categories set enabled=true where market='guwahati' and category='gig';
insert into public.catalog_entries(market,locality,category,title,hours,pay_paise,unit,starts_at,expires_at,published)
select m,l,c,t,'4–9 pm IST',70000,'shift',now()+interval '1 hour', now()+interval '2 days',p from (values
  ('hidden','hidden','gig','Invisible market',true),('guwahati','gs-road','gig','Draft',false),
  ('guwahati','hidden','gig','Hidden locality',true),('guwahati','gs-road','contract','Disabled',true),
  ('guwahati','gs-road','gig','Synthetic server',true)) as v(m,l,c,t,p);

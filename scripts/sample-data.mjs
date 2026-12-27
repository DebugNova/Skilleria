// Clearly labelled sample listings for the DEVELOPMENT database only.
//   node --env-file=.env.development.local scripts/sample-data.mjs add|remove     (needs SUPABASE_ACCESS_TOKEN)
//   node scripts/sample-data.mjs sql                                              (prints the statements)
import {createHash} from 'node:crypto'
const mode=process.argv[2]
const id=name=>{const h=createHash('sha256').update('skilleria-sample:'+name).digest('hex');return [h.slice(0,8),h.slice(8,12),'4'+h.slice(13,16),'8'+h.slice(17,20),h.slice(20,32)].join('-')}
// Weekday-safe local times: day offset from today, then an IST clock time.
const at=(days,time,weekday=false)=>{
  const d=new Date(Date.now()+19800000+days*86400000)
  while(weekday&&[0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1)
  return d.toISOString().slice(0,10)+'T'+time
}
const people=['cafe','events','clinic','builders','school','aruna','rekha','studio']
const mail=k=>'sample-'+k+'@example.invalid'
const teams={cafe:'Sample Riverside Cafe',events:'Sample Xaaj Events',clinic:'Sample Hillview Clinic',builders:'Sample Brick and Beam',school:'Sample Little Steps Tuition'}
const base={eligibility:'Adults who can reach the area on time',responsible:'Shift lead on site',cancellation:'Tell the team a day before. Unfilled places reopen.',experience:'entry',remote:'no',cycle:'Paid by the employer after the shift'}
const gig=(day,from,to,o)=>({...base,kind:'gig',unit:'shift',travel:'Own travel',break:30,urgent:'no',start:at(day,from),end:at(day,to),deadline:at(day-1,'18:00'),cutoff:at(day-1,'12:00'),payDate:at(day+1,'18:00'),...o})
const part=(day,from,to,o)=>{const start=at(day,from,true),w=new Date(start.slice(0,10)).getUTCDay();return {...base,kind:'part-time',unit:'month',weeks:12,days:[...new Set([w,w%5+1,(w+1)%5+1])].sort().join(''),start,end:start.slice(0,11)+to,deadline:at(day-2,'18:00'),cycle:'Monthly, by the fifth',...o}}
const full=(day,o)=>{const start=at(day,'09:30',true);return {...base,kind:'full-time',unit:'month',start,end:start.slice(0,11)+'18:00',deadline:at(day-4,'18:00'),cycle:'Monthly, on the last working day',probation:'Three months',benefits:'Paid leave and festival bonus',workplace:'On site',experience:'experienced',...o}}
const contract=(day,last,o)=>({...base,kind:'contract',unit:'shift',start:at(day,'08:30'),end:at(day,'17:00'),lastDay:at(day+last,'00:00').slice(0,10),deadline:at(day-3,'18:00'),supervisor:'Site engineer',safety:'Helmet, gloves and harness provided',experience:'experienced',cycle:'Weekly, every Saturday',...o})
const jobs=[
  ['cafe',gig(9,'16:00','22:00',{title:'Banquet server',duties:'Serve dinner, clear tables and refill water for a wedding party',area:'gs-road',pay:90000,seats:4,urgent:'yes'})],
  ['cafe',part(14,'07:00','12:00',{title:'Morning barista',duties:'Make coffee, take orders and open the counter',area:'ganeshguri',pay:1150000,seats:1})],
  ['cafe',gig(12,'10:00','16:00',{title:'Kitchen helper',duties:'Wash and chop vegetables, keep the kitchen clean',area:'gs-road',pay:70000,seats:2})],
  ['events',gig(16,'14:00','22:00',{title:'Event usher',duties:'Check passes, guide guests and manage the queue at a concert',area:'dispur',pay:85000,seats:12})],
  ['events',gig(15,'08:00','18:00',{title:'Stage and lighting helper',duties:'Load equipment and help the lighting crew set up',area:'dispur',pay:110000,seats:5})],
  ['events',contract(20,40,{title:'Sound technician',duties:'Set up and run live sound for a college festival season',area:'beltola',pay:180000,seats:1,scope:'Eight evening shows with setup and pack down',certificate:'Audio engineering certificate or two references'})],
  ['clinic',full(24,{title:'Front desk executive',duties:'Greet patients, book visits and handle billing',area:'paltan-bazar',pay:1800000,maxPay:2400000,seats:1})],
  ['clinic',full(28,{title:'Staff nurse',duties:'Care for patients on the day ward and keep records',area:'paltan-bazar',pay:2400000,maxPay:3200000,seats:2,eligibility:'Registered nurse with GNM or BSc Nursing'})],
  ['clinic',part(18,'18:00','21:00',{title:'Evening cleaner',duties:'Clean the waiting area and two consulting rooms',area:'paltan-bazar',pay:750000,seats:1})],
  ['builders',contract(18,60,{title:'Electrician',duties:'Wire two floors of a new shop building and test every circuit',area:'beltola',pay:140000,seats:2,scope:'Complete internal wiring for twelve shop units',certificate:'ITI Electrician or wireman licence'})],
  ['builders',contract(21,75,{title:'Mason',duties:'Brickwork and plaster for boundary and partition walls',area:'beltola',pay:120000,seats:4,scope:'Boundary wall and first floor partitions',certificate:'Five years of site references'})],
  ['builders',full(30,{title:'Accounts assistant',duties:'Enter bills in Tally, follow up payments and prepare monthly reports',area:'gs-road',pay:1900000,maxPay:2600000,seats:1})],
  ['school',part(13,'16:00','19:00',{title:'Maths tutor, class 8 to 10',duties:'Teach small groups and set weekly practice papers',area:'ganeshguri',pay:1400000,seats:2,experience:'experienced'})],
  ['school',full(32,{title:'Web developer',duties:'Build and look after the student portal and parent app',area:'gs-road',pay:3500000,maxPay:5500000,seats:1,remote:'yes',workplace:'Remote, with one office day a week'})],
]
const services=[
  ['aruna',{title:'Aruna Home Cleaning (sample)',category:'cleaning',basis:'Per visit, up to three rooms. Supplies included.',areas:['beltola','dispur','ganeshguri'],rate:89900}],
  ['aruna',{title:'Kitchen deep clean (sample)',category:'cleaning',basis:'Per kitchen, including chimney surface and tiles.',areas:['beltola','dispur'],rate:149900}],
  ['rekha',{title:'Wardrobe and store room organising (sample)',category:'organising',basis:'Per half day visit. Boxes charged at cost.',areas:['gs-road','paltan-bazar'],rate:120000}],
].map(([who,t])=>[who,{...t,start:at(3,'09:00'),end:at(75,'18:00'),buffer:30}])
const briefs=[
  ['studio',{title:'Logo and packaging for a tea brand (sample)',scope:'One logo, three pack designs and print-ready files',skills:'Branding, packaging, Illustrator',budget:2500000}],
  ['studio',{title:'Assamese and English product copy (sample)',scope:'Write descriptions for forty handloom products in both languages',skills:'Writing, Assamese, translation',budget:1200000}],
  ['studio',{title:'Booking website for a homestay (sample)',scope:'Five pages, an enquiry form and a photo gallery that loads on slow phones',skills:'Web development, design',budget:4500000}],
].map(([who,t])=>[who,{...t,expires:at(35,'18:00'),deadline:at(70,'18:00'),ownership:'Transfers to the client on final approval',confidentiality:'Do not share drafts publicly'}])
const text=v=>"'"+String(v).replaceAll("'","''")+"'",json=v=>text(JSON.stringify(v))+'::jsonb'
const ids=list=>list.map(x=>text(id(x))).join()

const remove=`
delete from work_private.favourites where job in (${ids(jobs.map((_,i)=>'job'+i))});
update work_private.jobs set state='closed' where id in (${ids(jobs.map((_,i)=>'job'+i))});
delete from work_private.jobs j where id in (${ids(jobs.map((_,i)=>'job'+i))}) and not exists(select from work_private.applications where job=j.id) and not exists(select from work_private.events where job=j.id);
update commission_private.services set state='paused' where id in (${ids(services.map((_,i)=>'service'+i))});
delete from commission_private.services s where id in (${ids(services.map((_,i)=>'service'+i))}) and not exists(select from commission_private.bids where service=s.id) and not exists(select from commission_private.timeline where service=s.id);
update commission_private.projects set state='cancelled' where id in (${ids(briefs.map((_,i)=>'brief'+i))}) and winner is null;
delete from commission_private.projects p where id in (${ids(briefs.map((_,i)=>'brief'+i))}) and not exists(select from commission_private.bids where project=p.id) and not exists(select from commission_private.timeline where project=p.id);`
const add=`
insert into auth.users(id,email,email_confirmed_at) values ${people.map(k=>`(${text(id(k))},${text(mail(k))},now())`).join()} on conflict(id) do nothing;
-- The hosted auth service expects empty strings here, never nulls. These accounts have no password.
do $fill$ begin
 if exists(select from information_schema.columns where table_schema='auth' and table_name='users' and column_name='confirmation_token') then
  update auth.users set aud='authenticated',role='authenticated',instance_id='00000000-0000-0000-0000-000000000000',
   confirmation_token='',recovery_token='',email_change_token_new='',email_change='',raw_app_meta_data='{}',raw_user_meta_data='{}'
  where id in (${ids(people)});
 end if;
end $fill$;
insert into identity_private.accounts(id,eligible) values ${people.map(k=>`(${text(id(k))},true)`).join()} on conflict(id) do nothing;
insert into identity_private.teams(id,label,owner,contact,state,valid_until) values ${Object.entries(teams).map(([k,label])=>`(${text(id('team-'+k))},${text(label)},${text(id(k))},${text(mail(k))},'approved',now()+interval '90 days')`).join()}
 on conflict(id) do update set state='approved',valid_until=excluded.valid_until;
${jobs.map(([,t])=>`select work_private.validate(${json(t)});`).join('\n')}
insert into work_private.jobs(id,team,terms,state,posted) values ${jobs.map(([team,t],i)=>`(${text(id('job'+i))},${text(id('team-'+team))},${json(t)},'open',now()-interval '${i*3+1} hours')`).join()}
 on conflict(id) do update set terms=excluded.terms,state='open',posted=excluded.posted,version=jobs.version+1;
insert into commission_private.services(id,provider,terms,credential,state,valid_until) values ${services.map(([who,t],i)=>`(${text(id('service'+i))},${text(id(who))},${json(t)},'Sample reference checked','approved',now()+interval '90 days')`).join()}
 on conflict(id) do update set terms=excluded.terms,state='approved',valid_until=excluded.valid_until;
insert into commission_private.projects(id,buyer,local_job,terms,expires,state) values ${briefs.map(([who,t],i)=>`(${text(id('brief'+i))},${text(id(who))},false,${json(t)},work_private.instant(${text(t.expires)}),'open')`).join()}
 on conflict(id) do update set terms=excluded.terms,expires=excluded.expires,state='open';`
const sql='begin;'+(mode==='remove'?remove:add)+'\ncommit;'
if(mode==='sql')console.log(sql)
else if(mode==='add'||mode==='remove'){
  const {APP_ENV:env,NEXT_PUBLIC_SUPABASE_URL:url,SUPABASE_ACCESS_TOKEN:token}=process.env
  const ref=/^https:\/\/([a-z0-9]+)\.supabase\.co/.exec(url??'')?.[1]
  if(env!=='development'||!ref||!token)throw Error('Development configuration and SUPABASE_ACCESS_TOKEN are required')
  const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
  const project=await (await fetch('https://api.supabase.com/v1/projects/'+ref,{headers})).json()
  if(!/-dev$/.test(project.name??''))throw Error('Refusing: this is not a development project')
  const res=await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`,{method:'POST',headers,body:JSON.stringify({query:sql}),signal:AbortSignal.timeout(50000)})
  if(!res.ok)throw Error((await res.text()).slice(0,300))
  console.log(mode==='add'?`Added ${jobs.length} jobs, ${services.length} services and ${briefs.length} briefs to ${project.name}`:'Removed sample listings from '+project.name)
}else throw Error('Use add, remove or sql')

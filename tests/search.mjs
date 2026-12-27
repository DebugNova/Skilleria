import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {freshDatabase} from '../scripts/database.mjs'
const db=await freshDatabase()
const one=async(sql,p=[])=>(await db.query(sql,p)).rows[0]
const stamp=hours=>new Date(Date.now()+(hours+5.5)*3600000).toISOString().slice(0,16)
try{
  const owner=randomUUID(),email=owner+'@example.invalid'
  await db.query('insert into auth.users values($1,$2,now(),null,null)',[owner,email])
  await db.query('insert into identity_private.accounts(id,eligible) values($1,true)',[owner])
  const {id:team}=await one("insert into identity_private.teams(owner,label,contact,state,valid_until) values($1,'Test caterer',$2,'approved',now()+interval '60 days') returning id",[owner,email])
  const add=async(title,duties,extra={},state='open')=>(await one(`insert into work_private.jobs(team,terms,state,posted) values($1,$2,$3,clock_timestamp()) returning id`,[team,
    {kind:'gig',area:'gs-road',title,duties,start:stamp(30),end:stamp(35),deadline:stamp(20),unit:'shift',pay:70000,seats:2,experience:'entry',remote:'no',...extra},state])).id
  const server=await add('Banquet server','Serve dinner and clear tables')
  const electric=await add('Electrician','Wire a shop floor',{area:'beltola',start:stamp(26),end:stamp(36)})
  await add('Kitchen helper','Wash and chop vegetables',{area:'dispur'})
  await add('Hidden draft','Never shown',{},'draft')
  await add('Expired server','Too late',{deadline:stamp(-1)})
  const find=async(filters={})=>(await one('select public.work_find_v1($1) data',[filters])).data
  const titles=async q=>(await find({q})).items.map(i=>i.terms.title)
  for(const role of ['anon','authenticated']){
    await db.exec('set role '+role)
    const all=await find()
    assert.equal(all.total,3);assert.equal(all.next,null)
    assert.deepEqual(Object.keys(all.items[0]).sort(),['id','label','posted','remaining','state','terms','valid','version'])
    assert.deepEqual(await titles('SERVER'),['Banquet server'])
    assert.deepEqual(await titles('waiter'),['Banquet server'])
    assert.deepEqual(await titles('bijli mistri'),['Electrician'])
    assert.deepEqual(await titles('बिजली का काम'),['Electrician'])
    assert.deepEqual(await titles('বিজুলী মিস্ত্ৰী'),['Electrician'])
    assert.deepEqual(await titles('electrecian'),['Electrician'])
    assert.deepEqual(await titles('ৰান্ধনি'),['Kitchen helper'])
    assert.deepEqual(await titles('banquet dinner'),['Banquet server'])
    assert.deepEqual(await titles('banquet electrician'),[])
    assert.equal((await titles('kaam chahiye')).length,3)
    for(const q of ['%','_','astronaut',"' or 1=1 --"])assert.deepEqual(await titles(q),[],q)
    assert.equal((await find({area:'beltola'})).items[0].id,electric)
    assert.equal((await find({duration:'short',q:'server'})).total,1)
    assert.equal((await find({duration:'long'})).items[0].id,electric)
    assert.equal((await find({sort:'soon'})).items[0].id,electric)
    assert.deepEqual((await find({ids:[server]})).items.map(i=>i.id),[server])
    assert.equal((await find({ids:[]})).total,0)
    const first=await find({limit:2}),second=await find({limit:2,offset:first.next})
    assert.equal(first.items.length,2);assert.equal(first.next,2);assert.equal(second.items.length,1);assert.equal(second.next,null)
    assert.equal(new Set([...first.items,...second.items].map(i=>i.id)).size,3)
    for(const bad of [{limit:0},{limit:500},{offset:-1},{limit:'x'},{ids:['x']},{q:'x'.repeat(81)},{sort:'pay'},{day:'soon'},[]])
      await assert.rejects(find(bad),{message:'INVALID'},JSON.stringify(bad))
    for(const sql of ['select * from work_private.aliases','select * from work_private.jobs',"select work_private.finds('a','a')"])
      await assert.rejects(db.query(sql),{code:'42501'},sql)
    await db.exec('reset role')
  }
  const recurring={title:'Assistant',duties:'Event setup',area:'dispur',kind:'part-time',start:'2027-01-04T10:00',end:'2027-01-04T16:00',
    days:'13',weeks:2,skip:'2027-01-06',unit:'shift',experience:'entry',remote:'no'}
  const wanted={q:'EVENT',area:'dispur',kind:'part-time',day:'2027-01-11',unit:'shift',duration:'short',experience:'entry',remote:'no'}
  const fits=async f=>(await one('select work_private.matches($1,$2) ok',[recurring,f])).ok
  assert.equal(await fits(wanted),true)
  for(const wrong of [{q:'Driver'},{day:'2027-01-06'},{day:'2027-01-18'},{day:'2027-01-05'},{remote:'yes'},{duration:'long'},{unit:'month'},{area:'beltola'},{experience:'experienced'}])
    assert.equal(await fits({...wanted,...wrong}),false,JSON.stringify(wrong))
  const week=async sql=>(await one(`select work_private.matches(jsonb_set($1,'{start}',to_jsonb(to_char(${sql},'YYYY-MM-DD"T"HH24:MI'))),'{"kind":"week"}') ok`,[recurring])).ok
  const monday="date_trunc('week',now() at time zone 'Asia/Kolkata')+interval '7 days'"
  assert.equal(await week(monday+"-interval '1 minute'"),true);assert.equal(await week(monday),false)
  await db.query('update identity_private.accounts set restricted=true where id=$1',[owner])
  assert.equal((await find()).total,0)
  console.log('Search words, aliases, typos, filters, paging, validation and access passed')
}finally{await db.close()}

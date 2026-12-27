// Optional isolated Windows drill. See docs/development.md for the temporary tool directory.
// This harness starts its own cluster. It deliberately accepts no connection string.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:net'

const tools = resolve(process.argv[2])
const { Pool } = createRequire(join(tools,'package.json'))('pg')
const bin = join(tools,'node_modules','@embedded-postgres','windows-x64','native','bin')
const host = '127.0.0.1'
const socket = createServer()
await new Promise(done => socket.listen(0,host,done))
const port = socket.address().port
const root = mkdtempSync(join(tmpdir(),'skilleria-load-'))
const data = join(root,'data')
const password = randomUUID()
const pool = new Pool({host,port,user:'postgres',database:'postgres',password,max:24,ssl:false,
  connectionTimeoutMillis:5000,statement_timeout:8000})
const run = (name,args) => execFileSync(join(bin,name+'.exe'),['-D',data,...args],{
  windowsHide:true,stdio:name==='pg_ctl'?'ignore':['ignore','pipe','pipe'],
})
let running = false
try {
  const bootstrap = join(root,'init')
  writeFileSync(bootstrap,password+'\n',{mode:0o600,flag:'wx'})
  run('initdb',['-U','postgres','--encoding=UTF8','--locale=C','--auth=scram-sha-256','--pwfile='+bootstrap])
  rmSync(bootstrap)
  await new Promise(done => socket.close(done))
  run('pg_ctl',['-l',join(root,'local.log'),'-o','-h '+host+' -p '+port,'-w','start'])
  running = true
  const query = async (sql,params) => (await pool.query(sql,params)).rows?.[0]
  assert.equal((await query("select current_setting('data_directory') dir")).dir.replaceAll('\\','/').toLowerCase(),
    data.replaceAll('\\','/').toLowerCase())
  await query('create role anon; create role authenticated;')
  await query(readFileSync('supabase/tests/auth-local.sql','utf8'))
  for(const path of readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')).sort())
    await query(readFileSync('supabase/migrations/'+path,'utf8'))
  const actor = async (staff=false) => {
    const id=randomUUID(), session=randomUUID(), factor=randomUUID()
    await query("insert into auth.users values($1,$2,now(),null,null)",[id,id+'@example.invalid'])
    await query('insert into auth.sessions values($1,$2,null,$3)',[session,id,factor])
    await query('insert into identity_private.accounts(id,eligible) values($1,true)',[id])
    if(staff){
      await query("insert into auth.mfa_factors values($1,$2,'verified')",[factor,id])
      await query("insert into identity_private.staff values($1,'reviewer',$2)",[id,factor])
    }
    const call = async (cmd='load',body={})=>{
      const client=await pool.connect()
      try{
        await client.query('begin')
        await client.query("select set_config('request.jwt.claims',$1,true)",[
          JSON.stringify({sub:id,session_id:session,aal:staff?'aal2':'aal1'})])
        await client.query('set local role authenticated')
        const result=await client.query('select public.work_v1($1,$2) data',[cmd,{request:randomUUID(),...body}])
        await client.query('commit')
        return result.rows[0].data
      }catch(e){await client.query('rollback'); throw e}
      finally{client.release()}
    }
    return Object.assign(call,{id})
  }
  const stamp=h=>new Date(Date.now()+(h+5.5)*3600000).toISOString().slice(0,16)
  for(const clients of [8,24]){
    const owner=await actor(), reviewer=await actor(true)
    const {team}=await query(`insert into identity_private.teams(owner,label,contact,state,valid_until)
      select id,'Synthetic',email,'approved',now()+interval '30 days' from auth.users where id=$1 returning id team`,[owner.id])
    const seats=3
    await owner('draft',{team,terms:{
      kind:'gig',area:'dispur',title:'Synthetic shift',duties:'Help at event',eligibility:'Adult',responsible:'Lead',
      cycle:'After shift',experience:'entry',cancellation:'Before cutoff',unit:'shift',pay:70000,seats,
      start:stamp(2),end:stamp(7),deadline:stamp(1),cutoff:stamp(1),payDate:stamp(8),break:15,travel:'Bus',urgent:'yes',remote:'no',
    }})
    const job=(await owner()).jobs[0].id
    await owner('submitJob',{job,version:1})
    await reviewer('approve',{job,version:2,note:'Review complete'})
    const workers=await Promise.all(Array.from({length:clients},()=>actor()))
    await Promise.all(workers.map(w=>w('apply',{job,version:3})))
    for(const app of (await owner()).apps) await owner('offer',{job,app:app.id,version:app.version})
    const accept=await Promise.all(workers.map(async w=>{
      const {id:app,version}=(await w()).apps[0]
      const args={job,app,version,request:randomUUID(),consent:true}
      return ()=>w('acceptOffer',args)
    }))
    const timings=[]
    const winners=[]
    await Promise.all(accept.map(async take=>{
      const start=performance.now()
      try{await take();winners.push(take)}
      catch(e){assert.equal(e.message,'SHIFT_FULL')}
      timings.push(performance.now()-start)
    }))
    assert.equal(winners.length,seats)
    await Promise.all(winners.flatMap(take=>[take(),take()]))
    const confirmed=(await owner()).apps.filter(a=>a.state==='accepted')
    assert.equal(confirmed.length,seats)
    assert.equal(new Set(confirmed.map(a=>a.shifts[0].id)).size,seats)
    const {n}=await query("select count(distinct event)::int n from identity_private.outbox where recipient=$1 and kind='acceptOffer'",[owner.id])
    assert.equal(n,seats)
    timings.sort((a,b)=>a-b)
    const p95=Math.ceil(timings[Math.ceil(.95*clients)-1])
    console.log({clients,seats,confirmed:confirmed.length,notifications:n,p95,max:Math.ceil(timings.at(-1))})
    assert.ok(p95<2000)
  }
}catch(e){
  console.error('Local load rehearsal failed',e.code??e.name,(e.stderr?.toString()||e.message).slice(-300))
  process.exitCode=1
}finally{
  if(socket.listening) socket.close()
  await pool.end()
  if(running) run('pg_ctl',['-m','fast','-w','stop'])
  rmSync(root,{recursive:true,force:true})
}

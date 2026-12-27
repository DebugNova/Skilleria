// Independent HTTP client. No SDK, browser, app imports, admin API or persistent auth.
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
const {APP_ENV, NEXT_PUBLIC_SUPABASE_URL:base, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:apikey}=process.env
if(APP_ENV!=='development'||base!=='https://qpzylmcazuakwklrhipc.supabase.co'||!apikey?.startsWith('sb_publishable_'))
  throw Error('Development configuration required')
async function request(path,body,token){
  const res=await fetch(base+path,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{apikey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(body),
  })
  const data=res.status===204?null:await res.json()
  return {status:res.status,data}
}
const rpc=(name,body={},token)=>request('/rest/v1/rpc/'+name,body,token)
const load={cmd:'load',payload:{}}
const privateNames=['identity_v1','work_v1','commission_v1','commerce_v1']
async function anonymous(){
  assert.ok(Array.isArray((await rpc('work_board_v1')).data))
  const board=(await rpc('commission_board_v1')).data
  assert.ok(Array.isArray(board?.services)&&Array.isArray(board?.briefs))
  for(const name of privateNames){
    const res=await rpc(name,load)
    assert.ok([401,403].includes(res.status)&&res.data.code==='42501')
  }
  console.log('Q6.5 raw client read both boards and was denied all four private RPCs')
}
async function authenticated(pair){
  const sessions=[]
  try{
    for(const user of pair){
      assert.ok(/^q6-[a-f0-9-]+@example\.invalid$/.test(user.email))
      const signed=await request('/auth/v1/token?grant_type=password',user)
      assert.ok(signed.status===200&&signed.data.access_token,'Synthetic sign-in')
      sessions.push(signed.data)
    }
    const [owner,other]=sessions
    const refresh=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:owner.refresh_token})
    assert.ok(refresh.status===200&&refresh.data.user.id===owner.user.id,'Refresh')
    sessions[0]=refresh.data
    const call=async (cmd,payload={},actor=0)=>rpc('identity_v1',{cmd,payload},sessions[actor].access_token)
    for(const actor of [0,1]){
      const record=await call('load',{},actor)
      assert.ok(record.data.account.id===sessions[actor].user.id&&!record.data.account.eligible)
      const payload={request:randomUUID(),version:record.data.account.version,terms:'dev-1',privacy:'dev-1',eligible:true}
      assert.equal((await call('consent',payload,actor)).status,200)
      for(const name of privateNames) assert.equal((await rpc(name,load,sessions[actor].access_token)).status,200,name)
    }
    assert.ok(owner.user.id!==other.user.id)
    const {account}= (await call('load')).data
    const file={request:randomUUID(),version:account.version,mime:'text/plain',body:'Synthetic Q6 text'}
    assert.equal((await call('resume',file)).status,200)
    assert.equal((await call('resume',file)).status,200)
    const {files}= (await call('load')).data
    assert.equal(files.length,1)
    const read=actor=>call('read',{id:files[0].id,request:randomUUID()},actor)
    assert.ok((await read(0)).data.body===file.body)
    assert.ok((await read(1)).data.message==='DENIED')
    assert.equal((await call('load',{},1)).data.files.length,0)
    console.log('Q6.5 two sessions, refresh, consent, all workspaces, private upload replay and cross-account denial passed')
  }finally{
    for(const actor of sessions){
      const out=await request('/auth/v1/logout?scope=local',{},actor.access_token)
      assert.equal(out.status,204)
      const result=await rpc('identity_v1',load,actor.access_token)
      assert.ok(result.status===401||result.data?.message==='SESSION')
    }
    console.log('Q6.5 signed out and confirmed revocation')
  }
}
async function privateInput(){
  if(process.stdin.isTTY) process.stdin.setRawMode(true)
  console.log('Ready for isolated test input')
  let value=''
  for await(const chunk of process.stdin){
    value+=chunk
    if(value.includes('\u0003'))throw Error('Cancelled')
    if(/[\r\n]/.test(value))break
    if(value.length>3000)throw Error('Invalid input')
  }
  return JSON.parse(value)
}
try{
  await anonymous()
  if(process.argv.includes('--sessions')) await authenticated(await privateInput())
}catch(e){
  console.error('Q6.5 failed',e.name,e.stack?.split('\n').find(s=>s.includes('second-client.mjs:'))?.trim())
  process.exitCode=1
}

import {createClient} from '@supabase/supabase-js'
const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if(!key?.startsWith('sb_publishable_')||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||process.env.APP_ENV!=='development')throw Error('Missing development connection')
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
const {data,error}=await db.rpc('search_catalog',{q:'',area:'',kind:'all',after_id:null}).abortSignal(AbortSignal.timeout(8000))
if(error||!data?.available||data.areas?.length!==5||!Array.isArray(data.items)){
  console.error('Hosted catalog read failed. Check development network, configuration and migration history.')
  process.exitCode=1
}else {
  console.log('Hosted public catalog RPC passed')
  const board=await db.rpc('work_board_v1').abortSignal(AbortSignal.timeout(8000))
  const privateRead=await db.rpc('work_v1',{cmd:'load',payload:{}}).abortSignal(AbortSignal.timeout(8000))
  if(board.error||!Array.isArray(board.data)||privateRead.error?.code!=='42501')throw Error('Check work migration and anonymous grants')
  console.log('Hosted work board read and anonymous private denial passed')
  const found=await db.rpc('work_find_v1',{filters:{q:'bijli mistri',limit:1}}).abortSignal(AbortSignal.timeout(8000))
  const refused=await db.rpc('work_find_v1',{filters:{limit:5000}}).abortSignal(AbortSignal.timeout(8000))
  if(found.error||!Number.isInteger(found.data?.total)||refused.error?.message!=='INVALID')throw Error('Check search migration and anonymous grants')
  console.log('Hosted search and input limits passed')
  const listings=await db.rpc('commission_board_v1').abortSignal(AbortSignal.timeout(8000))
  const denied=await db.rpc('commission_v1',{cmd:'load',payload:{}}).abortSignal(AbortSignal.timeout(8000))
  if(listings.error||!Array.isArray(listings.data.services)||!Array.isArray(listings.data.briefs)||denied.error?.code!=='42501')throw Error('Check commission migration and anonymous grants')
  const desk=await db.rpc('commerce_v1',{cmd:'load',payload:{}}).abortSignal(AbortSignal.timeout(8000))
  if(desk.error?.code!=='42501')throw Error('Check commerce migration and anonymous grants')
  console.log('Hosted anonymous commerce denial passed')
  console.log('Hosted service and freelance discovery and anonymous private denial passed')
}

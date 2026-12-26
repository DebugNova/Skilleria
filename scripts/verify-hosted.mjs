import {createClient} from '@supabase/supabase-js'
const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if(!key?.startsWith('sb_publishable_')||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||process.env.APP_ENV!=='development')throw Error('Missing development connection')
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
const {data,error}=await db.rpc('search_catalog',{q:'',area:'',kind:'all',after_id:null}).abortSignal(AbortSignal.timeout(8000))
if(error||!data?.available||data.areas?.length!==5||!Array.isArray(data.items)){
  console.error('Hosted catalog read failed. Check development network, configuration and migration history.')
  process.exitCode=1
}else console.log('Hosted public catalog RPC passed')

import {spawn} from 'node:child_process'
import {once} from 'node:events'
export async function serve(mode='local'){
  const env={...process.env,APP_ENV:mode,NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'',SITE_ORIGIN:'https://example.org',NEXT_TELEMETRY_DISABLED:'1'}
  delete env.SUPABASE_ACCESS_TOKEN
  delete env.Q2_TEMP
  delete env.Q3_TEMP
  delete env.SUPABASE_SECRET_KEY
  env.MAINTENANCE=mode==='maintenance'?'1':'0'
  delete env.Q4_TEMP
  delete env.Q5_TEMP
  if(mode==='identity'){
    env.APP_ENV='development'
    env.NEXT_PUBLIC_SUPABASE_URL='https://identity-test.supabase.co'
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_publishable_synthetic'
  }
  if(mode==='hosted-identity'){
    env.APP_ENV='development'
    env.NEXT_PUBLIC_SUPABASE_URL=process.env.NEXT_PUBLIC_SUPABASE_URL
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  }
  const flags=[]
  if(mode==='transport'){
    env.NEXT_PUBLIC_SUPABASE_URL='https://catalog-test.supabase.co'
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_publishable_synthetic'
    flags.push('--import','./tests/transport.mjs')
  }
  const child=spawn(process.execPath,[...flags,'node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','0'],{env,stdio:['ignore','pipe','pipe']})
  let logs=''
  child.stderr.on('data',data=>logs+=data)
  child.stdout.on('data',data=>logs+=data)
  const close=async()=>{
    if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill();await done}
  }
  try{
    for(let attempt=0;attempt<100;attempt++){
      const url=logs.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
      if(url&&logs.includes('Ready')){
        return {url,close,logs:()=>logs}
      }
      if(child.exitCode!==null)break
      await new Promise(resolve=>setTimeout(resolve,125))
    }
    throw Error(logs.slice(-500))
  }catch(e){await close();throw e}
}

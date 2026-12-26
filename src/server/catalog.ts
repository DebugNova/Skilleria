import {publicClient} from '@/lib/supabase/client'
import {project, type Filters} from '@/domain/catalog'
import {freshDatabase} from '../../scripts/database.mjs'

let instance:ReturnType<typeof freshDatabase>|undefined
async function localRead(f:Filters){
  const db=await (instance??=freshDatabase())
  return db.transaction(async tx=>{
    await tx.exec('set local role anon')
    const {rows}=await tx.query<{data:unknown}>('select public.search_catalog($1,$2,$3,$4) as data',[f.q,f.area,f.kind,f.after_id])
    return rows[0].data
  })
}

export async function readCatalog(f:Filters){
  try {
    const {NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key}=process.env
    if(process.env.APP_ENV==='local'&&!url)return project(await localRead(f))
    const client=publicClient(url,key)
    if(!client)return 'configuration'
    const {data,error}=await client.rpc('search_catalog',f).abortSignal(AbortSignal.timeout(4500))
    if(error)return 'unreachable'
    return project(data)
  } catch {return 'unreachable'}
}

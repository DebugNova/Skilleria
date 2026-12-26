import {filters, type Params} from '@/domain/catalog'
import {readCatalog} from '@/server/catalog'
export async function GET(req:Request){
  const params=new URL(req.url).searchParams
  const input:Params=Object.create(null)
  for(const k of params.keys()) input[k]=params.getAll(k).length>1?params.getAll(k):params.get(k)!
  const query=filters(input,'api')
  const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
  if(!query)return json({code:'INVALID_FILTERS'},400)
  const result=await readCatalog(query)
  if(typeof result==='string')return json({code:result==='configuration'?'CATALOG_NOT_CONFIGURED':'UNAVAILABLE'},503)
  return json(result)
}

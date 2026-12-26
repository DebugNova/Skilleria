export const areas = ['beltola','dispur','ganeshguri','gs-road','paltan-bazar'] as const
export const kinds = ['all','week','gig','part-time','full-time','contract','service','freelance'] as const
export type Filters = {q:string,area:string,kind:string,after_id:number|null}
export type Params = Record<string,string|string[]|undefined>
export function filters(input:Params, destination=''): Filters | null {
  const {q='',area='',kind='all',cursor='',market='guwahati'}=input
  if(market!=='guwahati'||typeof q!=='string'||q.length>80||/[\u0000-\u001f\u007f]/.test(q)||
    typeof area!=='string'||(area!==''&&!areas.some(a=>a===area))||
    typeof kind!=='string'||!kinds.some(k=>k===kind)||
    typeof cursor!=='string'||(cursor!==''&&(!/^[1-9]\d{0,9}$/.test(cursor)||Number(cursor)>2147483647)))return null
  const scope=destination==='services'?'service':destination==='freelance'?'freelance':null
  if(!scope&&destination!=='api'&&['service','freelance'].includes(kind))return null
  return {q:q.trim(),area,kind:scope??kind,after_id:cursor?Number(cursor):null}
}

export type Entry = {
  id:number, title:string, hours:string, pay_paise:number, unit:'hour'|'shift'|'month'|'milestone',
  locality:typeof areas[number], category:typeof kinds[number], posted_at:string, verified_business:boolean
}
export type Catalog={available:boolean,areas:string[],items:Entry[],next:number|null}
export function project(value:unknown):Catalog {
  const result=value as Catalog
  if(typeof result?.available!=='boolean'||!Array.isArray(result.areas)||!result.areas.every(a=>areas.some(x=>x===a))||
     !Array.isArray(result.items)||result.items.length>13) throw Error('BAD_CATALOG')
  const items=result.items.map(({id,title,hours,pay_paise,unit,locality,category,posted_at,verified_business})=>{
    if(!Number.isSafeInteger(id)||typeof title!=='string'||typeof hours!=='string'||!Number.isSafeInteger(pay_paise)||
      pay_paise<=0||!['hour','shift','month','milestone'].includes(unit)||!result.areas.includes(locality)||
      !kinds.includes(category)||!Number.isFinite(Date.parse(posted_at))||typeof verified_business!=='boolean')throw Error('BAD_ENTRY')
    return {id,title,hours,pay_paise,unit,locality,category,posted_at,verified_business}
  })
  return {available:result.available,areas:result.areas,items:items.slice(0,12),next:items.length>12?items[11].id:null}
}
export const money=(paise:number,lang:string)=>new Intl.NumberFormat(lang+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format(paise/100)
export const date=(instant:string,lang:string)=>new Intl.DateTimeFormat(lang+'-IN',{timeZone:'Asia/Kolkata',dateStyle:'long',timeStyle:'short'}).format(new Date(instant))

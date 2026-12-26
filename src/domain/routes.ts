export const pages=['','work','hire','services','freelance','careers','help','safety'] as const
export type Page=typeof pages[number]
const reserved=['passport','provider','join','login','auth/callback','recover','onboarding','dashboard','applications','saved','schedule','inbox','notifications','settings','billing','admin','contact','unavailable']
export function route(path:string):Page|'unavailable'|'error'|null{
  if(pages.some(p=>p===path))return path as Page
  if(reserved.includes(path)||/^(work|p|business|services|bookings|projects|contracts|orders|cases)\/[a-zA-Z0-9_-]{1,200}$/.test(path)||
     /^legal\/(privacy|terms|fees|refunds|cancellations)$/.test(path))return 'unavailable'
  if(path==='error')return 'error'
  return null
}
export function origin(env:string|undefined,site:string|undefined){
  if(env!=='production'||!site)return null
  try{
    const url=new URL(site)
    return url.protocol==='https:'&&url.origin===site.replace(/\/$/,'')?url.origin:null
  }catch{return null}
}

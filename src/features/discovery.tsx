import Link from 'next/link'
import Image from 'next/image'
import {ArrowRight,Search,MapPin,ChevronDown,CalendarDays,BriefcaseBusiness,Clock3,FileText,LayoutGrid,ArrowUpRight,HardHat,Monitor,BookOpen,SearchX,AlertCircle,RefreshCw} from 'lucide-react'
import {copy,type Copy,type Locale} from '@/i18n'
import {areas,date,money,type Filters,type Catalog} from '@/domain/catalog'
import {matches,instant,type Listing} from '@/domain/work'
import {publicClient} from '@/lib/supabase/client'
import {readCatalog} from '@/server/catalog'

export function Pathways({t}:{t:Copy}){
  return <div className="wrap paths">
    {([['services','book','servicesInfo',HardHat],['freelance','remote','remoteInfo',Monitor],['careers','passport','passInfo',BookOpen]] as const)
      .map(([slug,label,desc,Icon])=><a key={slug} className={'card '+slug} href={'/'+slug}>
        <span className="badge"><Icon/></span><ArrowUpRight/>
        <h3>{t[label]}</h3><p>{t[desc]}</p></a>)}
  </div>
}

export type DiscoveryPage=''|'work'|'services'|'freelance'
export async function Discovery({page,lang,query}:{page:DiscoveryPage,lang:Locale,query:Filters|null}){
  const t=copy[lang], home=page==='', work=home||page==='work'
  const target=work?'/work':'/'+page
  const filters=query??{q:'',area:'',kind:'all',after_id:null}
  const devBoard=home&&process.env.APP_ENV==='development'&&query?publicClient():null
  const openings=devBoard?await devBoard.rpc('work_board_v1').abortSignal(AbortSignal.timeout(4500)):null
  const jobs=(openings?.data as Listing[]|null)?.filter(j=>matches(j.terms,{q:filters.q,area:filters.area,kind:filters.kind})).slice(0,6)
  const read=openings?.error?'unreachable':query?await readCatalog(query):'invalid'
  const result=read==='configuration'&&process.env.APP_ENV==='production'?'unreachable':read
  const choices=typeof result==='string'?areas:areas.filter(a=>result.areas.includes(a))
  const selected=!!(filters.q||filters.area||filters.after_id||(work&&filters.kind!=='all'))
  const url=(kind:string,cursor?:number)=>{
    const params=new URLSearchParams({market:'guwahati',q:filters.q,area:filters.area,kind})
    if(cursor)params.set('cursor',String(cursor))
    return target+'?'+params
  }
  const title=<><span className="accent">{t.city}{t.suffix}</span></>
  return <>
    <section className={home?'hero':'hero compact'}>
      <div className="wrap heroInner">
        {home?<><h1>{lang==='en'?<>{t.title}<br/>{title}</>:<>{title}<br/>{t.title}</>}</h1><p>{t.intro}</p>
          <Image src="/guwahati.webp" alt="" className="art" width={1296} height={864} unoptimized priority/></>
          :<><h1>{t[page]}</h1><p>{work?t.intro:page==='services'?t.servicesInfo:t.remoteInfo}</p></>}
        <form className="search" role="search" method="get" action={target}>
          <input type="hidden" name="market" value="guwahati"/>
          {work&&filters.kind!=='all'&&<input type="hidden" name="kind" value={filters.kind}/>}
          <label><Search/><span className="sr-only">{work?t.placeholder:t.skill}</span>
            <input name="q" type="search" defaultValue={filters.q} placeholder={work?t.placeholder:t.skill} maxLength={80}/></label>
          <label><MapPin/><span className="sr-only">{t.locality}</span>
            <select name="area" defaultValue={filters.area}>
              <option value="">{t.anywhere}</option>{choices.map(a=><option key={a} value={a}>{t[a]}</option>)}
            </select><ChevronDown size={16}/></label>
          <button className="btn" type="submit">{t.search}<ArrowRight size={18}/></button>
        </form>
        {home&&<div className="hiring">{t.hiring} <Link prefetch={false} className="link" href="/hire">{t.employer}<ArrowRight size={16}/></Link></div>}
      </div>
    </section>
    <section className="wrap discovery" aria-labelledby="results">
      <div className="topline"><h2 id="results">{home?t.browse:t.results}</h2>
        {(selected||!query)?<a className="link" href={target}>{t.clear}</a>:home&&<Link prefetch={false} className="link" href="/work">{t.work}<ArrowRight size={17}/></Link>}</div>
      {work&&<div className="chips">
        {([['all',LayoutGrid],['week',CalendarDays],['part-time',Clock3],['full-time',BriefcaseBusiness],['contract',FileText],['gig',HardHat]] as const).map(([kind,Icon])=>
          <a key={kind} href={url(kind)} aria-current={filters.kind===kind?'true':undefined}><Icon size={17}/>{t[kind]}</a>)}
      </div>}
      {typeof result==='string'?<div role="alert" className="state warn"><AlertCircle/>
        <div><h3>{result==='invalid'?t.invalid:result==='configuration'?t.config:t.error}</h3>
        {result!=='invalid'&&<p>{result==='configuration'?t.configBody:t.errorBody}</p>}</div>
        {result!=='invalid'&&<a className="link" href={home?'/':url(filters.kind,filters.after_id??undefined)}><RefreshCw size={17}/>{t.retry}</a>}</div>:
        !result.available?<div className="state" role="status">{t.unavailable}</div>:
        jobs?.length?<div className="listings">{jobs.map(j=><Link key={j.id} className="card" prefetch={false} href={'/work/'+j.id}>
          <strong>{t[j.terms.kind as 'gig'|'part-time'|'full-time'|'contract']} · {t[j.terms.area as typeof areas[number]]}</strong>
          <h3>{j.terms.title}</h3><p>{j.label} · {t.verified}</p>
          <p>{money(Number(j.terms.pay),lang)} / {t[j.terms.unit as 'shift'|'hour'|'month'|'contract']}</p>
          <time>{date(new Date(instant(j.terms.start)).toISOString(),lang)} IST</time>
        </Link>)}</div>:
        !result.items.length?<div className="state" role="status">
          <span className="emptyIcon"><SearchX size={32}/></span>
          <div><h3>{selected?t.noMatch:work?t.empty:t.emptyOther}</h3>
          <p>{selected?t.widen:work?t.emptyBody:t.alerts}</p>{selected&&<p>{t.alerts}</p>}</div>
          {selected&&<a href={target} className="link">{t.clear}</a>}
        </div>:<Listings result={result} lang={lang} url={result.next?url(filters.kind,result.next):null}/>}
    </section>
    {home&&<Pathways t={t}/>}
  </>
}

function Listings({result,lang,url}:{result:Catalog,lang:Locale,url:string|null}){
  const t=copy[lang]
  return <div aria-live="polite" className="listings">{result.items.map(item=><article key={item.id} className="card">
    <strong>{t[item.category]} · {t[item.locality]}</strong><h3>{item.title}</h3>
    <p>{money(item.pay_paise,lang)} / {t[item.unit]} · {item.hours}</p>
    <p>{t.posted} <time dateTime={item.posted_at}>{date(item.posted_at,lang)} IST</time></p>
    <p>{item.verified_business?t.verified:t.unverified}</p>
  </article>)}{url&&<a className="link" href={url}>{t.more}<ArrowRight/></a>}</div>
}

import Link from 'next/link'
import {ArrowRight,Search,MapPin,ChevronDown,AlertCircle,RefreshCw} from 'lucide-react'
import {copy,type Locale} from '@/i18n'
import {areas,date,money,type Filters,type Catalog} from '@/domain/catalog'
import type {Found} from '@/domain/work'
import {publicClient} from '@/lib/supabase/client'
import {readCatalog} from '@/server/catalog'
import {Mast,Related,Tips} from './sections'
import {Blade} from '@/components/brand'
import {Strip} from '@/components/strip'
import {JobRow,sample} from './work/card'
import {homeCopy} from './home/copy'
import {Kinds} from './home/kinds'
import {Answers} from './home/answers'
import {Passport} from './home/passport'
import {Never,Close} from './home/close'

export type DiscoveryPage=''|'work'|'services'|'freelance'
export async function Discovery({page,lang,query}:{page:DiscoveryPage,lang:Locale,query:Filters|null}){
  const t=copy[lang], home=page==='', work=home||page==='work'
  const target=work?'/work':'/'+page
  const filters=query??{q:'',area:'',kind:'all',after_id:null}
  const devBoard=home&&process.env.APP_ENV==='development'&&query?publicClient():null
  const openings=devBoard?await devBoard.rpc('work_find_v1',{filters:{q:filters.q,area:filters.area,kind:filters.kind,limit:6}}).abortSignal(AbortSignal.timeout(4500)):null
  const jobs=(openings?.data as Found|null)?.items
  const read=openings?.error?'unreachable':query?await readCatalog(query):'invalid'
  const result=read==='configuration'&&process.env.APP_ENV==='production'?'unreachable':read
  const choices=typeof result==='string'?areas:areas.filter(a=>result.areas.includes(a))
  const selected=!!(filters.q||filters.area||filters.after_id||(work&&filters.kind!=='all'))
  const url=(kind:string,cursor?:number)=>{
    const params=new URLSearchParams({market:'guwahati',q:filters.q,area:filters.area,kind})
    if(cursor)params.set('cursor',String(cursor))
    return target+'?'+params
  }
  return <>
    {home?<Kinds lang={lang}/>:<Mast scene={page} lang={lang} dye={work&&['part-time','full-time','contract'].includes(filters.kind)?filters.kind as 'contract':undefined} body={work?t.intro:page==='services'?t.servicesInfo:t.remoteInfo}>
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
    </Mast>}
    <section className="wrap discovery" aria-labelledby="results">
      <div className="topline"><h2 id="results">{home?homeCopy(lang)('open'):t.results}</h2>
        {(selected||!query)?<a className="link" href={target}>{t.clear}</a>:home&&<Link className="link" href="/work" prefetch={false}>{t.moreJobs}<ArrowRight size={18}/></Link>}</div>
      {work&&!home&&<Strip className="chips" label={t.choose}>
        {(['all','week','gig','part-time','full-time','contract'] as const).map(kind=>
          <a key={kind} href={url(kind)} className={'kind-'+kind} aria-current={filters.kind===kind?'true':undefined}>{kind!=='all'&&kind!=='week'&&<Blade/>}{t[kind]}</a>)}
      </Strip>}
      {!work&&<Strip className="chips" label={t.skill}>
        {(page==='services'?[t.cleaning,t.organising]:[t.design,t.writing,t.development,t.translation]).map(skill=>
          <a key={skill} href={target+'?'+new URLSearchParams({q:skill,area:filters.area})} aria-current={filters.q===skill?'true':undefined}>{skill}</a>)}
      </Strip>}
      {typeof result==='string'?<div role="alert" className="state warn"><AlertCircle/>
        <div><h3>{result==='invalid'?t.invalid:result==='configuration'?t.config:t.error}</h3>
        {result!=='invalid'&&<p>{result==='configuration'?t.configBody:t.errorBody}</p>}</div>
        {result!=='invalid'&&<a className="link" href={home?'/':url(filters.kind,filters.after_id??undefined)}><RefreshCw size={17}/>{t.retry}</a>}</div>:
        !result.available?<div className="state" role="status">{t.unavailable}</div>:
        jobs?.length?<><ul className="jobs">{jobs.map(j=><JobRow key={j.id} job={j} lang={lang}/>)}</ul>
          {jobs.some(j=>sample(j.label))&&<p className="sampleNote">{homeCopy(lang)('sampleNote')}</p>}</>:
        !result.items.length?<div className="state" role="status">
          <span className="emptyIcon"><Blade/></span>
          <div><h3>{selected?t.noMatch:work?t.empty:page==='services'?t.noServices:t.noProjects}</h3>
          <p>{selected?t.widen:work?t.emptyBody:page==='services'?t.emptyServices:t.emptyProjects}</p>{selected&&<p>{t.alerts}</p>}</div>
          {selected&&home&&<a href={target} className="link">{t.clear}</a>}
          {!home&&<Link href={selected?target:work?'/careers':'/help'} prefetch={false} className="link">{selected?(work?t.moreJobs:t[page]):work?t.passport:t.help}<ArrowRight size={17}/></Link>}
        </div>:<Listings result={result} lang={lang} url={result.next?url(filters.kind,result.next):null}/>}
    </section>
    {!home&&<><Tips t={t} scene={page}/><Related t={t} omit={page}/></>}
    {home&&<><Answers lang={lang}/><Never lang={lang}/><Passport lang={lang}/><Close lang={lang}/></>}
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

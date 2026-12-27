import {commissionPath} from '@/domain/commissions'
import {workPath} from '@/domain/work'
import Link from 'next/link'
import {textFor} from '@/features/commerce/copy'
import {Identity} from '@/features/identity'
import {identityRoute,returnPath} from '@/domain/identity'
import {translate} from '@/features/identity/copy'
import {Suspense} from 'react'
import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {ArrowRight} from 'lucide-react'
import {filters,type Params} from '@/domain/catalog'
import {origin,route} from '@/domain/routes'
import {language,copy} from '@/i18n'
import {Discovery,Pathways} from '@/features/discovery'

type Props={params:Promise<{path?:string[]}>,searchParams:Promise<Params>}
async function context(props:Props){
  const path=(await props.params).path?.join('/')??''
  const lang=language((await headers()).get('x-skilleria-language'))
  const page=route(path)
  return {path,page,lang,t:copy[lang],query:await props.searchParams}
}
export async function generateMetadata(props:Props){
  const {page,lang,t,query,path}=await context(props)
  const legal=path==='legal/fees'?t.fees:path==='legal/privacy'?t.privacy:path==='legal/terms'?t.terms:null
  if(legal)return {title:legal+' | Skilleria',robots:{index:false,follow:false}}
  if(identityRoute(path)||(workPath(path)||commissionPath(path))&&process.env.APP_ENV==='development')return {title:(path.startsWith('p/')||path==='passport'?t.passport:translate(lang)('dashboard'))+' | Skilleria',robots:{index:false,follow:false}}
  const site=origin(process.env.APP_ENV,process.env.SITE_ORIGIN)
  const index=!!site&&lang==='en'&&page!==null&&page!=='unavailable'&&page!=='error'&&!Object.keys(query).length
  const description=page==='hire'?t.hireBody:page==='careers'?t.passInfo:page==='services'?t.servicesInfo:page==='freelance'?t.remoteInfo:
    page==='safety'?t.safeBody:page==='help'?t.helpBody:page==='unavailable'?t.later:page==='error'?t.errorBody:t.intro
  const title=(page===null?t.missing:page?t[page]:t.work+' · '+t.city)+' | Skilleria'
  const canonical=index?site+'/'+page:undefined
  return {title,description,
    openGraph:canonical?{type:'website',siteName:'Skilleria',title,description,url:canonical,
      images:[{url:site+'/guwahati.webp',width:1296,height:864,alt:t.city}]}:undefined,
    robots:{index,follow:index},alternates:index?{canonical:site+'/'+page}:undefined}
}
export default async function Page(props:Props){
  const {page,lang,t,query,path}=await context(props)
  const development=process.env.APP_ENV==='development'
  const notice=path==='legal/fees'?t.fees:path==='legal/privacy'?t.privacy:path==='legal/terms'?t.terms:null
  if(notice&&(!development||path==='legal/fees'))return <section className="wrap info">
    <h1>{notice}</h1>
    <p>{path==='legal/fees'?t.free+' · '+t.closed:path==='legal/privacy'?t.privacyNote:t.termsNote}</p>
    <Link prefetch={false} className="btn" href="/safety">{t.safety}<ArrowRight size={18}/></Link>
  </section>
  if(!development&&identityRoute(path))return <section className="wrap info">
    <h1>{t.unavailable}</h1><p>{t.closed}</p>
    <Link prefetch={false} className="btn" href="/help">{t.help}<ArrowRight size={18}/></Link>
  </section>
  if(identityRoute(path)||(workPath(path)||commissionPath(path))&&process.env.APP_ENV==='development'){
    const {APP_ENV:env,NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key}=process.env
    const config=env==='development'&&url&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key?.startsWith('sb_publishable_')?{url,key}:null
    const next=returnPath(['join','login','recover'].includes(path)&&typeof query.next==='string'?query.next:'/'+path)
    return <Identity path={path} next={next} lang={lang} config={config}/>
  }
  if(page===null)notFound()
  if(page===''||page==='work'||page==='services'||page==='freelance')return <Suspense fallback={
    <div className="wrap skeleton" role="status"><span className="sr-only">{t.loading}</span></div>}>
    <Discovery page={page} lang={lang} query={filters(query,page)}/>
  </Suspense>
  return <>
    <section className="wrap info">
      <h1>{page==='careers'?t.passport:t[page]}</h1>
      <p>{({careers:t.passBody,hire:t.hireBody,help:t.helpBody,safety:t.safeBody,unavailable:t.later,error:t.errorBody})[page]}</p>
      {(page==='safety'||page==='help')&&<>
        <p>{textFor(lang)(development?'danger':'emergency')}</p>
        {development?<><p>{textFor(lang)('guide')}</p>
        <Link prefetch={false} className="btn" href="/contact">{textFor(lang)('contact')} <ArrowRight size={18}/></Link></>:<p>{t.closed}</p>}
      </>}
      {(page==='hire'||page==='careers')&&<p>{t.closed}</p>}
      <Link prefetch={false} className="btn" href={page==='error'?'/':'/work'}>
        {page==='error'?t.retry:t.work}<ArrowRight size={18}/></Link>
    </section>
    {page!=='unavailable'&&page!=='error'&&<Pathways t={t}/>}
  </>
}

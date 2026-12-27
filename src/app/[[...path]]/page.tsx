import {commissionPath} from '@/domain/commissions'
import {workPath} from '@/domain/work'
import {Handbook,WayBack} from '@/features/sections'
import {words} from '@/features/work/copy'
import {textFor} from '@/features/commerce/copy'
import {Identity} from '@/features/identity'
import {identityRoute,returnPath} from '@/domain/identity'
import {translate} from '@/features/identity/copy'
import {Suspense} from 'react'
import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {filters,type Params} from '@/domain/catalog'
import {origin,route} from '@/domain/routes'
import {language,copy,type Locale} from '@/i18n'
import {Discovery} from '@/features/discovery'
import {Home} from '@/features/home'
import {CatalogBones} from '@/components/bones'
import {accountConfig} from '@/server/account'

type Props={params:Promise<{path?:string[]}>,searchParams:Promise<Params>}
function routeTitle(path:string,lang:Locale){
  const t=copy[lang],l=translate(lang),w=words(lang)
  const titles:Record<string,string>={
    login:t.sign,join:l('join'),recover:l('recover'),auth:t.sign,onboarding:l('onboarding'),
    dashboard:t.account,passport:t.passport,p:t.passport,provider:l('provider'),business:l('business'),
    settings:l('settings'),notifications:l('notifications'),admin:l('admin'),contact:textFor(lang)('contact'),
    billing:textFor(lang)('billing'),applications:w('applications'),saved:w('saved'),schedule:w('schedule'),
    inbox:w('inbox'),work:t.work,hire:t.hire,careers:t.careers,services:t.services,freelance:t.freelance,
    projects:t.projects,contracts:t.contract,bookings:t.bookings,orders:t.orders,cases:t.cases,
    legal:path==='legal/refunds'?t.refunds:t.cancellations
  }
  return titles[path.split('/')[0]]
}
async function context(props:Props){
  const path=(await props.params).path?.join('/')??''
  const lang=language((await headers()).get('x-skilleria-language'))
  const page=route(path)
  return {path,page,lang,t:copy[lang],query:await props.searchParams}
}
// The phone's status bar takes the colour of the page beneath it.
export async function generateViewport(props:Props){
  return {themeColor:(await props.params).path?.length?'#f4f4f6':'#08080a'}
}
export async function generateMetadata(props:Props){
  const {page,lang,t,query,path}=await context(props)
  const legal=path==='legal/fees'?t.fees:path==='legal/privacy'?t.privacy:path==='legal/terms'?t.terms:null
  if(legal)return {title:legal+' | Skilleria',robots:{index:false,follow:false}}
  if(identityRoute(path)||page==='unavailable'||(workPath(path)||commissionPath(path))&&process.env.APP_ENV==='development')return {title:(routeTitle(path,lang)??t.unavailable)+' | Skilleria',robots:{index:false,follow:false}}
  const site=origin(process.env.APP_ENV,process.env.SITE_ORIGIN)
  const index=!!site&&lang==='en'&&page!==null&&page!=='error'&&!Object.keys(query).length
  const description=page==='hire'?t.hireBody:page==='careers'?t.passInfo:page==='services'?t.servicesInfo:page==='freelance'?t.remoteInfo:
    page==='safety'?t.safeBody:page==='help'?t.helpIntro:page==='error'?t.errorBody:t.intro
  const title=(page===null?t.missing:page?t[page]:t.work+' · '+t.city)+' | Skilleria'
  const canonical=index?site+'/'+page:undefined
  return {title,description,
    openGraph:canonical?{type:'website',siteName:'Skilleria',title,description,url:canonical,
      images:[{url:site+'/guwahati.webp',width:1296,height:864,alt:t.city}]}:undefined,
    robots:{index,follow:index},alternates:index?{canonical:site+'/'+page}:undefined}
}
export default async function Page(props:Props){
  const {page,lang,query,path}=await context(props)
  const development=process.env.APP_ENV==='development'
  if(path==='legal/fees'||(!development&&(path==='legal/terms'||path==='legal/privacy')))
    return <Handbook scene={path==='legal/fees'?'fees':path==='legal/terms'?'terms':'privacy'} lang={lang} development={development}/>
  if(!development&&(identityRoute(path)||page==='unavailable'))
    return <WayBack scene="unavailable" path={path} title={routeTitle(path,lang)} lang={lang}/>
  if(identityRoute(path)||(workPath(path)||commissionPath(path))&&process.env.APP_ENV==='development'){
    const config=accountConfig()
    const next=returnPath(['join','login','recover'].includes(path)&&typeof query.next==='string'?query.next:'/'+path)
    return <Identity path={path} next={next} lang={lang} config={config}/>
  }
  if(page===null)notFound()
  if(page===''||page==='work'||page==='services'||page==='freelance'){
    const catalog=<Suspense fallback={<CatalogBones home={page===''} lang={lang}/>}>
      <Discovery page={page} lang={lang} query={filters(query,page)}/>
    </Suspense>
    if(page!=='')return catalog
    return <><Home lang={lang} query={filters(query,page)}/><div id="explore" tabIndex={-1}>{catalog}</div></>
  }
  if(page==='unavailable'||page==='error')return <WayBack scene={page} path={path} title={routeTitle(path,lang)} lang={lang}/>
  return <Handbook scene={page} lang={lang} development={development}/>
}

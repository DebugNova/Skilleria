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
  return {page,lang,t:copy[lang],query:await props.searchParams}
}
export async function generateMetadata(props:Props){
  const {page,lang,t,query}=await context(props)
  const site=origin(process.env.APP_ENV,process.env.SITE_ORIGIN)
  const index=!!site&&lang==='en'&&page!==null&&page!=='unavailable'&&page!=='error'&&!Object.keys(query).length
  const description=page==='hire'?t.hireBody:page==='careers'?t.passInfo:page==='services'?t.servicesInfo:page==='freelance'?t.remoteInfo:
    page==='safety'?t.safeBody:page==='help'?t.helpBody:page==='unavailable'?t.later:page==='error'?t.errorBody:t.intro
  return {title:(page===null?t.missing:page?t[page]:t.work+' · '+t.city)+' | Skilleria',description,
    robots:{index,follow:index},alternates:index?{canonical:site+'/'+page}:undefined}
}
export default async function Page(props:Props){
  const {page,lang,t,query}=await context(props)
  if(page===null)notFound()
  if(page===''||page==='work'||page==='services'||page==='freelance')return <Suspense fallback={
    <div className="wrap skeleton" role="status"><span className="sr-only">{t.loading}</span></div>}>
    <Discovery page={page} lang={lang} query={filters(query,page)}/>
  </Suspense>
  return <>
    <section className="wrap info">
      {page==='careers'&&<strong>{t.preview}</strong>}
      <h1>{page==='careers'?t.passport:t[page]}</h1>
      <p>{({careers:t.passBody,hire:t.hireBody,help:t.helpBody,safety:t.safeBody,unavailable:t.later,error:t.errorBody})[page]}</p>
      <a className="btn" href={page==='hire'?'/help':page==='error'?'/':'/work'}>
        {page==='hire'?t.help:page==='error'?t.retry:t.work}<ArrowRight size={18}/></a>
    </section>
    {page!=='unavailable'&&page!=='error'&&<Pathways t={t}/>}
  </>
}

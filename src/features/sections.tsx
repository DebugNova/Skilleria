import Link from 'next/link'
import {ArrowRight,ShieldCheck,ChevronDown,Check,PhoneCall,FileText,LockKeyhole,Wallet,CircleHelp} from 'lucide-react'
import {copy,type Copy,type Locale} from '@/i18n'
import {textFor} from './commerce/copy'
import type {ReactNode} from 'react'
import {City} from '@/components/navigation'
import {Silk} from '@/components/silk'
import type {Dye} from '@/silk/scenes'
import {Passport} from './home/passport'
import {Slip} from './home/slip'
import {homeCopy} from './home/copy'

type Market='work'|'services'|'freelance'|'hire'
type Info='help'|'safety'|'careers'|'terms'|'privacy'|'fees'|'hire'
type State='missing'|'error'|'unavailable'
type Scene=Info|Market|State
const symbols={safety:ShieldCheck,help:CircleHelp,terms:FileText,privacy:LockKeyhole,fees:Wallet}

// The cloth behind each page title. Colour keeps the meaning it has everywhere else.
const cloths:Partial<Record<Scene,Dye>>={work:'gig',services:'services',freelance:'freelance',hire:'contract',careers:'full-time',safety:'gig',help:'part-time'}

export function Mast({scene,lang,children,body,title,tag,dye}:{scene:Scene,lang:Locale,children?:ReactNode,body:string,title?:string,tag?:string,dye?:Dye}){
  const t=copy[lang]
  const market=['work','services','freelance','hire','careers'].includes(scene)
  const label=tag??(scene==='missing'?'404':null)
  return <section className={'mast mast-'+scene}>
    <Silk scene="mast" dye={dye??cloths[scene]??'white'}/>
    <div className="wrap mastContent">
      {label&&<p className="kicker">{label}</p>}
      <h1>{title??(scene==='careers'?t.passport:t[scene])}</h1>
      <p className="lead">{body}</p>
      {children&&<div className="mastAction">{children}</div>}
      {market&&!label&&<City lang={lang} pilot/>}
    </div>
  </section>
}

export function Related({t,omit}:{t:Copy,omit?:Scene}){
  const routes:Market[]=omit==='work'||omit==='hire'?['services','freelance',omit==='work'?'hire':'work']:['work','services','freelance','hire']
  return <section className="wrap related">
    <h2>{t.guide}</h2>
    <ul>{routes.filter(k=>k!==omit).slice(0,3).map(k=><li key={k}>
      <Link href={'/'+k} prefetch={false} className={'tile tile-'+k}>
        <span>{k==='services'?t.book:k==='freelance'?t.remote:t[k]}</span><ArrowRight/>
      </Link></li>)}</ul>
  </section>
}

export function Tips({t,scene}:{t:Copy,scene:Market}){
  const items=scene==='work'?[t.areaBody,t.termsBody,t.proofBody]:scene==='services'?[t.rooms,t.quote,t.visit]:[t.scope,t.milestones,t.delivery]
  return <section className={'tips '+(scene==='work'?'':'kind-'+scene)}><div className="wrap">
    <h2>{scene==='work'?t.how:scene==='services'?t.beforeVisit:t.beforeProject}</h2>
    <ol>{items.map((item,i)=><li key={i}><b>{i+1}</b><p>{item}</p></li>)}</ol>
    <Link prefetch={false} href={scene==='work'?'/careers':'/safety'} className="link">{scene==='work'?t.passport:t.safety}<ArrowRight size={18}/></Link>
  </div></section>
}

const policies=['terms','privacy','fees'] as const
function Resources({t,scene}:{t:Copy,scene:Scene}){
  return <nav className="resources" aria-label={t.guide}>
    {(['help','safety',...policies] as const).filter(k=>k!==scene).map(k=>{
      const Icon=symbols[k]
      return <Link prefetch={false} key={k} href={policies.some(p=>p===k)?'/legal/'+k:'/'+k}><Icon size={20}/>{t[k]}<ArrowRight size={18}/></Link>
    })}
  </nav>
}

function Plan({t,hiring}:{t:Copy,hiring:boolean}){
  const tasks=hiring?[t.duties,t.where,t.payDate,t.requirements]:[t.skillList,t.history,t.available,t.share]
  return <section className="planner">
    <h2>{hiring?t.vacancy:t.prep}</h2>
    <p>{t.privateList}</p>
    <form autoComplete="off">
      {tasks.map((task,i)=><label key={i}><input type="checkbox"/><span><Check size={16}/></span><em>{task}</em></label>)}
      <button type="reset" className="link">{t.resetList}</button>
    </form>
  </section>
}

export function Handbook({scene,lang,development,action}:{scene:Info,lang:Locale,development:boolean,action?:ReactNode}){
  const t=copy[lang],l=textFor(lang)
  const plan=scene==='hire'||scene==='careers'
  const support=scene==='safety'||scene==='help'
  const notes={
    terms:t.termsNote,privacy:t.privacyNote,fees:t.free,hire:t.hireIntro,careers:t.passBody,help:t.helpIntro,safety:t.safeBody
  }
  const facts={
    hire:[[t.areaHire,t.hireBody],[t.termsHire,t.hireTerms],[t.proofHire,t.hireProof]],
    careers:[[t.areaWork,t.areaBody],[t.proofWork,t.proofBody],[t.privacy,t.shareTips]],
    help:[[t.findQuestion,t.helpBody],[t.costQuestion,t.safeBody],[t.cvQuestion,t.areaBody],[t.shareQuestion,t.proofBody],[t.startQuestion,t.closed]],
    safety:[[t.deposit,t.termsBody],[t.protect,t.shareTips],[t.termsHire,t.hireTerms],[t.proofHire,t.hireProof]],
    terms:[[t.city,t.cityNote],[t.areaWork,t.areaBody],[t.termsWork,t.termsBody]],
    privacy:[[t.query,t.searchPrivacy],[t.passport,t.shareTips],[t.proofWork,t.proofBody]],
    fees:[[t.work,t.safeBody],[t.hire,t.hireProof],[t.payments,t.noPayments]]
  }[scene]
  return <>
    <Mast scene={scene} lang={lang} body={notes[scene]}>
      {action??(plan?<a className="btn" href="#plan">{scene==='hire'?t.vacancy:t.prep}<ArrowRight size={18}/></a>:
      support?<p className="emergency"><PhoneCall size={20}/>{l(development?'danger':'emergency')}</p>:null)}
    </Mast>
    <div className="wrap handbook">
      <section className="reading">
        <h2>{scene==='help'?t.questions:scene==='safety'?t.beforeWork:plan?t.how:t.pilot}</h2>
        {facts.map(([heading,text],i)=>scene==='help'?
          <details key={heading} open={i===0}><summary>{heading}<ChevronDown size={22}/></summary><p>{text}</p></details>:
          <div className="fact" key={heading}><h3>{heading}</h3><p>{text}</p></div>)}
        {support&&development?<><p>{l('guide')}</p><Link prefetch={false} className="btn" href="/contact">{l('contact')} <ArrowRight size={18}/></Link></>:
        scene!=='help'&&!(development&&plan)&&<p className="boundary"><ShieldCheck size={21}/>{t.closed}</p>}
        <Link prefetch={false} className="link" href={scene==='hire'?'/safety':'/work'}>{scene==='hire'?t.safety:t.work}<ArrowRight size={18}/></Link>
      </section>
      {plan?<div id="plan" tabIndex={-1}><Plan t={t} hiring={scene==='hire'}/></div>:<Resources t={t} scene={scene}/>}
    </div>
    {scene==='careers'&&<Passport lang={lang}/>}
    {scene==='hire'&&<section className="shown"><div className="wrap"><div><h2>{homeCopy(lang)('seen')}</h2><p>{homeCopy(lang)('seenBody')}</p></div><Slip lang={lang}/></div></section>}
    {(plan||support)&&<Related t={t} omit={scene}/>}
  </>
}

export function WayBack({scene,lang,path='',title,children}:{scene:State,lang:Locale,path?:string,title?:string,children?:ReactNode}){
  const t=copy[lang]
  const section=path.split('/')[0]
  const destination=/^(services|bookings|provider)$/.test(section)?'services':
    /^(projects|contracts|freelance)$/.test(section)?'freelance':
    /^(passport|p|applications|saved|schedule)$/.test(section)?'careers':
    section==='business'?'hire':section==='work'?'work':'help'
  const closed=scene==='unavailable'
  const target=closed?'/'+destination:'/'
  return <>
    <Mast scene={scene} lang={lang} title={title} tag={closed&&title?t.unavailable:undefined} body={closed?t.closed:scene==='missing'?t.lost:t.errorBody}>
      {children??<Link prefetch={false} className="btn" href={target}>{closed?t[destination]:scene==='missing'?t.back:t.retry}<ArrowRight size={18}/></Link>}
    </Mast>
    <Related t={t} omit={closed?destination:undefined}/>
  </>
}

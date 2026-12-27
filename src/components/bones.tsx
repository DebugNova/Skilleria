'use client'
import {useEffect,useState} from 'react'
import {Mark} from './brand'
import type {Locale} from '@/i18n'
import {translate} from '@/features/identity/copy'

// English, Hindi, Assamese. Hindi and Assamese still need a native-language review.
const words={
  loading:['Loading','लोड हो रहा है','লোড হৈ আছে'],
  slow:['Still loading. Your connection looks slow.','अभी लोड हो रहा है। आपका कनेक्शन धीमा लग रहा है।','এতিয়াও লোড হৈ আছে। আপোনাৰ সংযোগ লেহেমীয়া যেন লাগিছে।']
}
export type Shape='board'|'rows'|'cards'|'job'|'panels'|'form'|'desk'|'access'
const B=({w='100%',h=14}:{w?:number|string,h?:number|string})=><i style={{width:w,height:h}}/>
const wide=['62%','48%','70%','54%','66%','44%']

const Rows=({n=5}:{n?:number})=><div className="jobs">{Array.from({length:n},(_,i)=><div className="job" key={i}>
  <span className="jobMain"><B w={74} h={13}/><B w={wide[i%6]} h={27}/><B w="34%"/></span>
  <span className="jobWhen"><B w={92}/><B w={58} h={12}/></span>
  <span className="jobWhere"><B w={84}/><B w={50} h={12}/></span>
  <span className="jobPay"><B w={104} h={26}/></span>
</div>)}</div>
const Tabs=({n}:{n:number})=><div className="boneTabs">{Array.from({length:n},(_,i)=><B key={i} w={[62,96,74,112,104,90][i%6]} h={44}/>)}</div>
const Fields=({n}:{n:number})=>Array.from({length:n},(_,i)=><div className="boneField" key={i}><B w={[88,64,110][i%3]} h={13}/><B h={52}/></div>)
const Entry=({i=0}:{i?:number})=><div className="entry"><B w={wide[i%6]} h={20}/><B w="86%"/><B w="38%"/></div>

function draw(shape:Shape){
  switch(shape){
    case 'board':return <>
      <div className="panel"><div className="boneFields">{Fields({n:3})}</div></div>
      <Tabs n={6}/><B w={170} h={30}/><Rows/></>
    case 'rows':return <Rows n={6}/>
    case 'cards':return <>
      <div className="panel"><B w={230} h={26}/><div className="boneFields">{Fields({n:3})}</div></div>
      <div className="boneCards">{Array.from({length:3},(_,i)=><div className="panel" key={i}>
        <div className="row"><B w={92} h={28}/><B w={74} h={24}/></div><B w={wide[i]} h={28}/><B w="80%"/><B w="58%"/><B w={96} h={18}/></div>)}</div></>
    case 'job':return <>
      <div className="boneHero"><B w={150}/><B w="min(560px,82%)" h="clamp(40px,5.6vw,80px)"/><B w={190} h={18}/></div>
      <div className="vacancyBody"><div>{[0,1,2].map(i=><Entry key={i} i={i}/>)}</div>
        <div className="panel"><B w={150} h={44}/><B/><B w="76%"/><B w="84%"/><B h={52}/></div></div></>
    case 'form':return <div className="panel"><B w={210} h={26}/>{Fields({n:4})}<B w={150} h={52}/></div>
    case 'desk':return <>
      <div className="shortcuts">{[0,1,2,3].map(i=><B key={i} h={118}/>)}</div>
      <div className="panel"><B w={190} h={26}/><B h={10}/><B w="72%"/><B w={150} h={52}/></div>
      <div className="panel"><B w={150} h={26}/>{Fields({n:3})}</div></>
    case 'access':return <><B h={54}/><B w="40%" h={12}/>{Fields({n:2})}<B h={52}/><B w="52%"/></>
    default:return [0,1].map(i=><div className="panel" key={i}><B w={i?170:220} h={26}/><Entry i={i}/><Entry i={i+2}/></div>)
  }
}

/* The outline of the page that is on its way, built from that page's own layout so nothing jumps when it lands. */
export function Bones({shape,lang}:{shape:Shape,lang:Locale}){
  const [slow,setSlow]=useState(false)
  useEffect(()=>{const wait=setTimeout(()=>setSlow(true),6000);return ()=>clearTimeout(wait)},[])
  const n=lang==='hi'?1:lang==='as'?2:0
  return <div className={'bones bones-'+shape}>
    <p role="status" className={slow?'slow':'sr-only'}>{words[slow?'slow':'loading'][n]}</p>
    <div aria-hidden="true">{draw(shape)}</div>
  </div>
}
export function CatalogBones({home,lang}:{home:boolean,lang:Locale}){
  return <>
    {!home&&<div className="mast bones" aria-hidden="true"><div className="wrap mastContent">
      <B w="min(520px,78%)" h="clamp(44px,5.4vw,80px)"/><B w="min(380px,64%)" h={20}/><B w="min(660px,100%)" h={64}/></div></div>}
    <div className="wrap discovery"><Bones shape="rows" lang={lang}/></div>
  </>
}
// The mark looks the same after half a turn, so half turns repeat without a visible seam.
export function Busy({lang}:{lang:Locale}){
  return <p className="note busy" role="status"><Mark size={22}/>{translate(lang)('loading')}</p>
}
export function Signing({lang}:{lang:Locale}){
  return <div className="signing" role="status"><Mark size={64}/><p>{translate(lang)('signingIn')}</p></div>
}

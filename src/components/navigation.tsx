'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- Full document changes refresh the locale and work without a router. */
import {useRef,useState,useEffect, type ReactNode} from 'react'
import {MapPin,ChevronDown,Languages,Menu,X,Check,WifiOff} from 'lucide-react'
import {usePathname} from 'next/navigation'
import {Mark,Wordmark} from './brand'
import {copy,languages,type Locale} from '@/i18n'

function Dialog({label,trigger,children,close,style=''}:{label:string,trigger:ReactNode,children:ReactNode,close:string,style?:string}){
  const ref=useRef<HTMLDialogElement>(null)
  return <>
    <button className={'toggle '+style} aria-haspopup="dialog" aria-label={label} onClick={()=>ref.current?.showModal()}>{trigger}</button>
    <dialog ref={ref} aria-label={label} onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
      <div className="sheet">
        <div className="flex justify-between items-center gap-3"><h2>{label}</h2>
          <button className="icon" aria-label={close} onClick={()=>ref.current?.close()}><X/></button></div>
        {children}
      </div>
    </dialog>
  </>
}
export function City({lang,marker=false,pilot=false}:{lang:Locale,marker?:boolean,pilot?:boolean}){
  const t=copy[lang]
  return <Dialog label={t.cityLabel} close={t.close} style={marker?'marker':pilot?'kicker':'city'} trigger={<><MapPin/>{pilot?t.pilot:t.city}{!marker&&<ChevronDown size={15}/>}</>}>
    <p>{t.cityNote}</p><form method="dialog"><button className="option">{t.city}<Check/></button></form>
  </Dialog>
}

export function Navigation({lang,accounts}:{lang:Locale,accounts:boolean}){
  const t=copy[lang],path=usePathname()
  const [signed,setSigned]=useState(false)
  const [offline,setOffline]=useState(false)
  useEffect(()=>{
    const session=()=>setSigned(localStorage.getItem('skilleria-active')==='yes')
    session()
    window.addEventListener('storage',session)
    window.addEventListener('skilleria-session',session)
    const sync=()=>setOffline(!navigator.onLine)
    sync()
    window.addEventListener('offline',sync)
    window.addEventListener('online',sync)
    return ()=>{window.removeEventListener('storage',session);window.removeEventListener('skilleria-session',session);window.removeEventListener('offline',sync);window.removeEventListener('online',sync)}
  },[])
  const sign=!accounts?null:signed?<a href="/dashboard">{t.account}</a>:<a href={'/login?next='+encodeURIComponent(path)} onClick={e=>{
    e.currentTarget.href='/login?next='+encodeURIComponent(location.pathname+location.search)
  }}>{t.sign}</a>
  const links=(['work','services','freelance','careers'] as const).map(key=>
    <a key={key} href={'/'+key} aria-current={path==='/'+key?'page':undefined}>{t[key]}</a>)
  const home=path==='/',bar=useRef<HTMLElement>(null)
  // The bar steps aside while reading down and returns on the way up.
  useEffect(()=>{
    let last=scrollY
    const read=()=>{
      const y=scrollY,edge=home?(document.querySelector<HTMLElement>('.hero')?.offsetHeight??0)-90:0
      bar.current?.classList.toggle('over',home&&y<edge)
      bar.current?.classList.toggle('raised',y>12)
      if(Math.abs(y-last)<6)return
      bar.current?.classList.toggle('away',y>last&&y>160&&!bar.current.contains(document.activeElement))
      last=y
    }
    read();addEventListener('scroll',read,{passive:true})
    return ()=>removeEventListener('scroll',read)
  },[home])
  const hire=<a className="btn" href="/hire">{t.hire}</a>
  return <>
    <a href="#main" className="skip">{t.skip}</a>
    <header ref={bar} className={home?'siteHeader home over':'siteHeader'}><div className="wrap bar">
      <a className="brand" href="/" aria-label={'Skilleria · '+t.home}><Mark size={36}/><Wordmark height={13}/></a>
      <nav className="desktop">{links}<a href="/#how">{t.how}</a></nav>
      <div className="actions">
        <Dialog label={t.language} close={t.close} trigger={<><Languages/><span className="desktop">{languages[lang]}</span><ChevronDown className="desktop" size={14}/></>}>
          {(Object.keys(languages) as Locale[]).map(l=><button className="option" key={l} lang={l} onClick={()=>{
            const url=new URL(location.href)
            url.searchParams.set('lang',l)
            location.assign(url)
          }}>{languages[l]}{lang===l&&<Check/>}</button>)}
        </Dialog>
        <div className="desktop account">{sign}{hire}</div>
        <Dialog label={t.menu} close={t.close} style="mobile" trigger={<><Menu/>{t.menu}</>}>
          <nav className="stack">{links}<a href="/#how" onClick={e=>e.currentTarget.closest('dialog')?.close()}>{t.how}</a><a href="/help">{t.help}</a>{sign}{hire}</nav>
        </Dialog>
      </div>
    </div></header>
    {offline&&<p role="alert" className="offline"><WifiOff/>{t.offline}</p>}
  </>
}

'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- Full document changes refresh the locale and work without a router. */
import {useRef,useState,useEffect, type ReactNode} from 'react'
import {MapPin,ChevronDown,Globe2,Menu,X,Check,ArrowUpRight,WifiOff} from 'lucide-react'
import {usePathname} from 'next/navigation'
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
  const city=<Dialog label={t.cityLabel} close={t.close} style="city" trigger={<><MapPin/>{t.city}<ChevronDown size={15}/></>}>
    <p>{t.cityNote}</p><form method="dialog"><button className="option">{t.city}<Check/></button></form>
  </Dialog>
  const hire=<a className="btn" href="/hire">{t.hire}<ArrowUpRight size={17}/></a>
  return <>
    <a href="#main" className="skip">{t.skip}</a>
    <header><div className="wrap bar">
      <a className="brand" href="/" aria-label={'Skilleria · '+t.home}>
        <svg aria-hidden="true" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="currentColor"/><path fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" d="M27 11H16a5 5 0 0 0 0 10h8a5 5 0 0 1 0 10H13"/><circle fill="#ffbd53" r="4" cx="30" cy="10"/></svg>Skilleria
      </a>
      {city}
      <nav className="desktop">{links}</nav>
      <div className="actions">
        <Dialog label={t.language} close={t.close} trigger={<><Globe2/><span className="desktop">{languages[lang]}</span><ChevronDown className="desktop" size={14}/></>}>
          {(Object.keys(languages) as Locale[]).map(l=><button className="option" key={l} lang={l} onClick={()=>{
            const url=new URL(location.href)
            url.searchParams.set('lang',l)
            location.assign(url)
          }}>{languages[l]}{lang===l&&<Check/>}</button>)}
        </Dialog>
        <div className="desktop account">{sign}{hire}</div>
        <Dialog label={t.menu} close={t.close} style="mobile" trigger={<><Menu/>{t.menu}</>}>
          <nav className="stack">{links}<a href="/help">{t.help}</a>{sign}{hire}</nav>
        </Dialog>
      </div>
    </div></header>
    {offline&&<p role="alert" className="offline"><WifiOff/>{t.offline}</p>}
  </>
}

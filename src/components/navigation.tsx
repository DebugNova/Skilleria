'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- Full document changes refresh the locale and work without a router. */
import {useRef,useState,useEffect} from 'react'
import {Bell,BookOpen,Bookmark,BriefcaseBusiness,Building2,CalendarDays,Check,ChevronDown,CircleHelp,FileCheck2,House,Inbox,Languages,
  LogIn,LogOut,MapPin,Menu,MessagesSquare,Monitor,ReceiptText,Route,Search,Settings2,ShieldCheck,Sparkles,UserCog,UserRound,UsersRound,WifiOff,type LucideIcon} from 'lucide-react'
import {usePathname} from 'next/navigation'
import type {Config} from '@/features/identity/client'
import {Mark,Wordmark} from './brand'
import {Sheet,openSheet} from './sheet'
import {copy,languages,type Locale} from '@/i18n'

export function City({lang,marker=false,pilot=false}:{lang:Locale,marker?:boolean,pilot?:boolean}){
  const t=copy[lang]
  return <Sheet label={t.cityLabel} close={t.close} style={marker?'marker':pilot?'kicker':'city'} trigger={<><MapPin/>{pilot?t.pilot:t.city}{!marker&&<ChevronDown size={15}/>}</>}>
    <p>{t.cityNote}</p><form method="dialog"><button className="option">{t.city}<Check/></button></form>
  </Sheet>
}

// The account menu's words come from the server in one language, so public pages don't download the account dictionary.
export type AccountLabels=Record<'applications'|'schedule'|'saved'|'messages'|'inbox'|'provider'|'business'|'notifications'|'billing'|'contact'|'settings'|'admin'|'join'|'logout'|'failure'|'account',string>
/* Sent by signed-in pages, which are the only ones that know. */
export type FrameNews={unread:boolean,staff:boolean}

export function Navigation({lang,accounts,config,labels:a}:{lang:Locale,accounts:boolean,config:Config|null,labels:AccountLabels}){
  const t=copy[lang],path=usePathname(),section=path.split('/')[1]
  const [signed,setSigned]=useState(false)
  const [offline,setOffline]=useState(false)
  const [news,setNews]=useState<FrameNews>({unread:false,staff:false})
  const [leaving,setLeaving]=useState<''|'busy'|'failed'>('')
  const menu=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const session=()=>{
      const yes=accounts&&localStorage.getItem('skilleria-active')==='yes'
      // An error page is drawn again in the browser, which drops the mark the first response carried.
      document.documentElement.toggleAttribute('data-member',yes)
      setSigned(yes)
    }
    session()
    const hear=(e:Event)=>setNews((e as CustomEvent<FrameNews>).detail)
    window.addEventListener('storage',session)
    window.addEventListener('skilleria-session',session)
    window.addEventListener('skilleria-frame',hear)
    const sync=()=>setOffline(!navigator.onLine)
    sync()
    window.addEventListener('offline',sync)
    window.addEventListener('online',sync)
    return ()=>{window.removeEventListener('storage',session);window.removeEventListener('skilleria-session',session);window.removeEventListener('skilleria-frame',hear);window.removeEventListener('offline',sync);window.removeEventListener('online',sync)}
  },[accounts])
  // Opens the menu that was tapped while the page was still arriving. See the script in layout.tsx.
  useEffect(()=>{
    const tap=(window as Window&{earlyTap?:{hear:(e:Event)=>void,at?:HTMLElement|null}}).earlyTap
    if(!tap)return
    const wait=setTimeout(()=>{removeEventListener('click',tap.hear,true);if(tap.at?.isConnected)tap.at.click();tap.at=null},0)
    return ()=>clearTimeout(wait)
  },[])
  const signIn='/login?next='+encodeURIComponent(path)
  // Keeps the current search, which the server-rendered address can't know.
  const back=(e:React.MouseEvent<HTMLAnchorElement>)=>{e.currentTarget.href='/login?next='+encodeURIComponent(location.pathname+location.search)}
  const sign=!accounts?null:signed?<a href="/dashboard">{t.account}</a>:<a href={signIn} onClick={back}>{t.sign}</a>
  const links=(['work','services','freelance','careers'] as const).map(key=>
    <a key={key} href={'/'+key} aria-current={path==='/'+key?'page':undefined}>{t[key]}</a>)
  const home=path==='/',bar=useRef<HTMLElement>(null),tabs=useRef<HTMLElement>(null)
  // The bar steps aside while reading down and returns on the way up.
  useEffect(()=>{
    let last=scrollY
    const read=()=>{
      const y=scrollY,edge=home?(document.querySelector<HTMLElement>('.hero')?.offsetHeight??0)-90:0
      bar.current?.classList.toggle('over',home&&y<edge)
      tabs.current?.classList.toggle('over',home&&y<edge-innerHeight+150)
      bar.current?.classList.toggle('raised',y>12)
      if(Math.abs(y-last)<6)return
      bar.current?.classList.toggle('away',y>last&&y>160&&!bar.current.querySelector(':focus-visible'))
      last=y
    }
    read();addEventListener('scroll',read,{passive:true})
    return ()=>removeEventListener('scroll',read)
  },[home])
  async function leave(){
    if(!config||leaving==='busy')return
    setLeaving('busy')
    try{
      const {getClient}=await import('@/features/identity/client')
      const {error}=await getClient(config).auth.signOut({scope:'local'})
      if(error)throw error
      localStorage.removeItem('skilleria-active')
      location.replace('/login')
    }catch{setLeaving('failed')}
  }
  const hire=<a className="btn" href="/hire">{t.hire}</a>
  const row=(href:string,Icon:LucideIcon,label:string,dot=false)=>
    <a key={href} href={href} aria-current={path===href?'page':undefined} onClick={href.includes('#')?()=>menu.current?.close():undefined}><Icon size={20}/><span>{label}</span>{dot&&<i className="unread"/>}</a>
  const tab=(href:string,Icon:LucideIcon,label:string)=>
    <a key={href} href={href} aria-current={(href==='/'?home:section===href.slice(1))?'page':undefined}><Icon size={22}/>{label}</a>
  const support=<nav className="menuRows" aria-label={t.help}>
    {row('/#how',Route,t.how)}{row('/help',CircleHelp,t.help)}{row('/safety',ShieldCheck,t.safety)}{(!accounts||!signed)&&row('/careers',BriefcaseBusiness,t.careers)}</nav>
  return <>
    <a href="#main" className="skip">{t.skip}</a>
    <header ref={bar} className={home?'siteHeader home over':'siteHeader'}><div className="wrap bar">
      <a className="brand" href="/" aria-label={'Skilleria · '+t.home}><Mark size={36}/><Wordmark height={13}/></a>
      <nav className="desktop">{links}<a href="/#how">{t.how}</a></nav>
      <div className="actions">
        <Sheet label={t.language} close={t.close} style="tongue" trigger={<><Languages/><span className="desktop">{languages[lang]}</span><ChevronDown className="desktop" size={14}/></>}>
          {(Object.keys(languages) as Locale[]).map(l=><button className="option" key={l} lang={l} onClick={()=>{
            const url=new URL(location.href)
            url.searchParams.set('lang',l)
            location.assign(url)
          }}>{languages[l]}{lang===l&&<Check/>}</button>)}
        </Sheet>
        <div className="desktop account">{sign}{hire}</div>
        <Sheet label={t.menu} close={t.close} style="mobile" kind="menuSheet" handle={menu} trigger={<><Menu/><span>{t.menu}</span></>}>
          {accounts&&signed?<nav className="menuRows" aria-label={t.account}>
            {row('/dashboard',House,t.account)}{row('/work',Search,t.work)}
            {row('/applications',FileCheck2,a.applications)}{row('/schedule',CalendarDays,a.schedule)}
            {row('/saved',Bookmark,a.saved)}{row('/inbox',Inbox,a.messages)}
            {row('/passport',BookOpen,t.passport)}{row('/careers',BriefcaseBusiness,t.careers)}
            {row('/services',Sparkles,t.services)}{row('/freelance',Monitor,t.freelance)}
            {row('/provider',UserCog,a.provider)}{row('/hire',UsersRound,t.hire)}
            {row('/business',Building2,a.business)}{row('/notifications',Bell,a.notifications,news.unread)}
            {row('/billing',ReceiptText,a.billing)}{row('/contact',MessagesSquare,a.contact)}
            {row('/settings',Settings2,a.settings)}{news.staff&&row('/admin',ShieldCheck,a.admin)}
          </nav>:<nav className="menuCards" aria-label={t.menu}>
            {([['work',Search,'gig'],['services',Sparkles,'services'],['freelance',Monitor,'freelance'],['hire',UsersRound,'contract']] as const).map(([k,Icon,tone])=>
              <a key={k} href={'/'+k} className={'kind-'+tone} aria-current={path==='/'+k?'page':undefined}><Icon size={24}/>{t[k]}</a>)}
          </nav>}
          {support}
          {accounts&&(signed?<div className="menuEnd">
            <button type="button" className="btn light" disabled={!config||leaving==='busy'} onClick={leave}><LogOut size={19}/>{a.logout}</button>
            {leaving==='failed'&&<p role="alert">{a.failure}</p>}
          </div>:<div className="menuEnd"><a className="btn" href={signIn} onClick={back}>{t.sign}</a><a className="btn light" href="/join">{a.join}</a></div>)}
          <nav className="menuLegal" aria-label={t.guide}>{(['terms','privacy','fees'] as const).map(k=><a key={k} href={'/legal/'+k}>{t[k]}</a>)}</nav>
        </Sheet>
      </div>
    </div></header>
    {offline&&<p role="alert" className="offline"><WifiOff/>{t.offline}</p>}
    {/* The same five places on every page, in thumb reach. Both sets are in the first response and the member mark picks one before it paints. */}
    <nav ref={tabs} className={home?'quick over':'quick'} aria-label={t.guide}>
      <div className={accounts?'forGuest':undefined}>
        {tab('/',House,t.home)}{tab('/work',Search,t.work)}{tab('/services',Sparkles,t.services)}{tab('/hire',UsersRound,t.hire)}
        {accounts?<a href={signIn} onClick={back} aria-current={['login','join','recover'].includes(section)?'page':undefined}><LogIn size={22}/>{t.sign}</a>:tab('/freelance',Monitor,t.freelance)}
      </div>
      {accounts&&<div className="forMember">
        {tab('/dashboard',House,t.home)}{tab('/work',Search,t.search)}{tab('/applications',FileCheck2,a.applications)}{tab('/inbox',Inbox,a.inbox)}
        <button type="button" aria-haspopup="dialog" onClick={e=>openSheet(menu.current,e.currentTarget)}><UserRound size={22}/>{a.account}{news.unread&&<i className="unread"/>}</button>
      </div>}
    </nav>
  </>
}

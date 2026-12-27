'use client'
import {useEffect,useRef} from 'react'
import Link from 'next/link'
import {copy,type Locale} from '@/i18n'
import {Mark,Wordmark} from './brand'

export function Footer({lang}:{lang:Locale}){
  const t=copy[lang]
  const box=useRef<HTMLElement>(null),scene=useRef<HTMLCanvasElement>(null)
  // The sunrise and its pictures are fetched only by people who get near the foot of a page.
  useEffect(()=>{
    let stop:(()=>void)|undefined,gone=false
    const near=new IntersectionObserver(([e])=>{
      if(!e.isIntersecting)return
      near.disconnect()
      void import('@/earth/dawn').then(m=>{if(!gone&&scene.current&&box.current)stop=m.dawn(scene.current,box.current)}).catch(()=>{})
    },{rootMargin:'600px'})
    near.observe(box.current!)
    return ()=>{gone=true;near.disconnect();stop?.()}
  },[])
  return <footer className="end" ref={box}>
    <canvas ref={scene} aria-hidden="true"/>
    <div className="wrap endTop">
      <Link href="/" prefetch={false} className="brand" aria-label={'Skilleria · '+t.home}><Mark size={44}/><Wordmark height={16}/></Link>
      <nav aria-label={t.menu}>
        {(['work','services','freelance','careers','hire','help','safety'] as const).map(k=><Link prefetch={false} key={k} href={'/'+k}>{t[k]}</Link>)}
      </nav>
    </div>
    <div className="wrap endFoot">
      <span>© {new Date().getFullYear()} Skilleria</span>
      <nav aria-label={t.terms}>{(['terms','privacy','fees'] as const).map(k=><Link prefetch={false} key={k} href={'/legal/'+k}>{t[k]}</Link>)}</nav>
      <small lang="en">Earth imagery: NASA. Clouds and sky at the top adapted from Solar System Scope, CC BY 4.0.</small>
    </div>
  </footer>
}

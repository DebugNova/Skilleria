'use client'
import {useEffect,useRef} from 'react'
import Link from 'next/link'
import {copy,type Locale} from '@/i18n'
import {Mark,Wordmark} from './brand'

// English, Hindi, Assamese. Hindi and Assamese still need a native-language review.
const words={
  about:['Find work and hire people in Guwahati. Searching and applying are free.','गुवाहाटी में काम ढूँढिए और लोगों को काम दीजिए। खोजना और आवेदन करना मुफ़्त है।','গুৱাহাটীত কাম বিচাৰক আৰু মানুহ নিয়োগ কৰক। সন্ধান আৰু আবেদন বিনামূলীয়া।'],
  hire:['Hire','भर्ती','নিয়োগ'],support:['Support','सहायता','সহায়'],legal:['Legal','कानूनी','আইনী']
}
export function Footer({lang}:{lang:Locale}){
  const t=copy[lang],w=(k:keyof typeof words)=>words[k][lang==='hi'?1:lang==='as'?2:0]
  const box=useRef<HTMLElement>(null),scene=useRef<HTMLCanvasElement>(null)
  // The sunrise and its pictures are fetched only by people who get near the foot of a page, once the page itself has settled.
  // Signed-in pages hide it with CSS, so there it is never fetched.
  useEffect(()=>{
    let stop:(()=>void)|undefined,gone=false,wait=0
    const near=new IntersectionObserver(([e])=>{
      clearTimeout(wait)
      if(e.isIntersecting)wait=window.setTimeout(()=>{
        if(!scene.current?.clientWidth)return
        near.disconnect()
        void import('@/earth/dawn').then(m=>{if(!gone&&scene.current&&box.current)stop=m.dawn(scene.current,box.current)}).catch(()=>{})
      },700)
    },{rootMargin:'600px'})
    near.observe(scene.current!)
    return ()=>{gone=true;clearTimeout(wait);near.disconnect();stop?.()}
  },[])
  const columns:[string,[string,string][]][]=[
    [t.work,[...(['gig','part-time','full-time','contract'] as const).map((k):[string,string]=>['/work?kind='+k,t[k]]),['/careers',t.passport]]],
    [w('hire'),[['/hire',t.hire],['/services',t.book],['/freelance',t.remote]]],
    [w('support'),[['/#how',t.how],['/help',t.help],['/safety',t.safety]]],
    [w('legal'),(['terms','privacy','fees'] as const).map(k=>['/legal/'+k,t[k]])]
  ]
  return <footer className="end" ref={box}>
    <div className="wrap endTop">
      <div className="endBrand">
        <Link href="/" prefetch={false} className="brand" aria-label={'Skilleria · '+t.home}><Mark size={38}/><Wordmark height={14}/></Link>
        <p>{w('about')}</p>
      </div>
      <nav aria-label={t.menu}>{columns.map(([title,links])=><div key={title}>
        <h2>{title}</h2>
        <ul>{links.map(([href,label])=><li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul>
      </div>)}</nav>
    </div>
    <div className="wrap endFoot">
      <span>© {new Date().getFullYear()} Skilleria</span>
      <small lang="en">Earth imagery: NASA. Clouds and sky on the homepage adapted from Solar System Scope, CC BY 4.0.</small>
    </div>
    <canvas ref={scene} aria-hidden="true"/>
  </footer>
}

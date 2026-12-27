'use client'
import {useEffect,useRef} from 'react'
import {usePathname,useSearchParams} from 'next/navigation'

/* Answers every tap straight away: a line along the top, and the tapped link takes its selected look.
   Covers full page loads, client-side links and search forms. */
export function Passage(){
  const line=useRef<HTMLDivElement>(null)
  const clear=useRef<()=>void>(()=>{})
  const path=usePathname(),query=useSearchParams().toString()
  useEffect(()=>{
    const bar=line.current!
    // Safari and every iPhone browser stop drawing once a page load begins, so there the tap is painted before it does.
    const apple=navigator.vendor.startsWith('Apple')
    let limit=0,rest=0,frame=0
    const stop=(state:'done'|'')=>{
      clearTimeout(limit);clearTimeout(rest);cancelAnimationFrame(frame)
      document.querySelectorAll('[data-going]').forEach(el=>el.removeAttribute('data-going'))
      if(!bar.dataset.state)return
      bar.dataset.state=state
      if(state)rest=window.setTimeout(()=>{bar.dataset.state=''},500)
    }
    const start=(from?:Element|null)=>{
      stop('')
      from?.setAttribute('data-going','')
      // A menu that stays open over the next page's progress reads as a missed tap.
      document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(d=>d.close())
      if(apple){bar.dataset.state='lead';frame=requestAnimationFrame(()=>{bar.dataset.state='going'})}
      else bar.dataset.state='going'
      limit=window.setTimeout(()=>stop(''),20000)
    }
    // Listening on the window runs after React, so defaultPrevented marks the links Next.js handles itself.
    const click=(e:MouseEvent)=>{
      const a=e.target instanceof Element?e.target.closest('a'):null
      if(!a?.href||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return
      const to=new URL(a.href,location.href)
      const same=to.pathname===location.pathname&&to.search===location.search
      if(to.origin!==location.origin||(same&&(to.hash||e.defaultPrevented)))return
      start(a)
      if(apple&&!e.defaultPrevented){e.preventDefault();setTimeout(()=>location.assign(to),60)}
    }
    const submit=(e:SubmitEvent)=>{
      const form=e.target as HTMLFormElement
      if(e.defaultPrevented||form.method!=='get')return
      start()
      if(apple){e.preventDefault();setTimeout(()=>form.submit(),60)}
    }
    // Redirects after sign-in and the language switch have no link to listen to.
    const leave=()=>{if(!['lead','going'].includes(bar.dataset.state??''))start()}
    const back=(e:PageTransitionEvent)=>{if(e.persisted)stop('')}
    clear.current=()=>stop('done')
    window.addEventListener('click',click);window.addEventListener('submit',submit)
    window.addEventListener('beforeunload',leave);window.addEventListener('pageshow',back)
    return ()=>{
      clearTimeout(limit);clearTimeout(rest);cancelAnimationFrame(frame)
      window.removeEventListener('click',click);window.removeEventListener('submit',submit)
      window.removeEventListener('beforeunload',leave);window.removeEventListener('pageshow',back)
    }
  },[])
  useEffect(()=>{clear.current()},[path,query])
  return <div ref={line} className="passage" aria-hidden="true"/>
}

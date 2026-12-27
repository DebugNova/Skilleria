'use client'
import {useEffect,useRef} from 'react'
import Link from 'next/link'
import {ArrowRight,ChevronDown,MapPin,Search} from 'lucide-react'
import {City} from '@/components/navigation'
import {copy,type Locale} from '@/i18n'
import {areas,type Filters} from '@/domain/catalog'
import {flight} from '@/earth/flight'
import {asks,homeCopy} from './copy'

export function Home({lang,query}:{lang:Locale,query:Filters|null}){
  const t=copy[lang],h=homeCopy(lang)
  const stage=useRef<HTMLDivElement>(null),hero=useRef<HTMLElement>(null)
  useEffect(()=>flight(stage.current!,hero.current!),[])
  return <section className="hero" ref={hero}>
    <div className="pin">
      <div className="stage" ref={stage}>
        <canvas tabIndex={0} role="group" aria-label={h('scene')}/>
        <div className="places">
          {asks(lang).map(a=><div className={a.below?'ask below':'ask'} data-place={a.place} key={a.code} aria-hidden="true">
            <div><b lang={a.code}>{a.question}</b><i>{a.trade}</i></div>
          </div>)}
          <div className="tip" aria-hidden="true"/>
          <div className="marker"><City lang={lang} marker/></div>
        </div>
      </div>
      <div className="wrap heroText">
        <h1>{h('title')}</h1>
        <p>{h('lead')}</p>
        <form className="search" role="search" method="get" action="/work">
          <input type="hidden" name="market" value="guwahati"/>
          {query&&query.kind!=='all'&&<input type="hidden" name="kind" value={query.kind}/>}
          <label><Search/><span className="sr-only">{t.query}</span>
            <input name="q" type="search" defaultValue={query?.q} placeholder={t.placeholder} maxLength={80}/></label>
          <label><MapPin/><span className="sr-only">{t.locality}</span>
            <select name="area" defaultValue={query?.area}>
              <option value="">{t.city}</option>{areas.map(a=><option key={a} value={a}>{t[a]}</option>)}
            </select><ChevronDown size={16}/></label>
          <button className="btn" type="submit">{t.jobSearch}</button>
        </form>
        <p className="other">{h('need')} <Link className="link" href="/hire" prefetch={false}>{h('post')}<ArrowRight size={17}/></Link></p>
      </div>
      <div className="wrap daybreak"><h2>{h('dawn')}</h2><p>{h('dawnBody')}</p></div>
    </div>
  </section>
}

'use client'
import {useCallback,useRef} from 'react'
import Link from 'next/link'
import {ArrowRight} from 'lucide-react'
import {Silk} from '@/components/silk'
import {copy,type Locale} from '@/i18n'
import type {Dye} from '@/silk/scenes'
import {homeCopy} from './copy'
import {useProgress} from './scroll'

export function Never({lang}:{lang:Locale}){
  const h=homeCopy(lang)
  return <section className="never">
    <Silk scene="cloth" dye="gig"/>
    <div className="wrap"><h2>{h('never')}</h2><div><p>{h('neverBody')}</p>
      <Link className="btn light" href="/safety" prefetch={false}>{h('neverLink')}<ArrowRight size={18}/></Link></div></div>
  </section>
}
export function Close({lang}:{lang:Locale}){
  const t=copy[lang],h=homeCopy(lang)
  const live=useRef<{value:number,dye:Dye}>({value:1,dye:'white'}),box=useRef<HTMLElement>(null)
  useProgress(box,useCallback(p=>{
    live.current.value=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,p*1.35-.05))
    box.current?.style.setProperty('--near',Math.max(0,Math.min(1,p*2.4-1.1)).toFixed(3))
  },[]))
  return <section className="close" ref={box}>
    <div className="closePin">
      <Silk scene="mark" live={live}/>
      <div className="wrap">
        <div><h2>{h('worker')}</h2><p>{h('workerBody')}</p><Link className="btn light" href="/work" prefetch={false}>{t.work}<ArrowRight size={18}/></Link></div>
        <div><h2>{h('staff')}</h2><p>{h('staffBody')}</p><Link className="btn ghost" href="/hire" prefetch={false}>{t.hire}<ArrowRight size={18}/></Link></div>
      </div>
    </div>
  </section>
}

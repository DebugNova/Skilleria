'use client'
import {useCallback,useRef,useState} from 'react'
import Link from 'next/link'
import {ArrowRight} from 'lucide-react'
import {Silk} from '@/components/silk'
import {Blade} from '@/components/brand'
import {copy,type Locale} from '@/i18n'
import {order,type Dye} from '@/silk/scenes'
import {homeCopy,type HomeKey} from './copy'
import {useStep} from './scroll'

const about:Record<typeof order[number],HomeKey>={gig:'gig','part-time':'part','full-time':'full',contract:'contract',services:'services',freelance:'freelance'}
export function Kinds({lang}:{lang:Locale}){
  const t=copy[lang],h=homeCopy(lang)
  const [now,setNow]=useState(0)
  const live=useRef<{value:number,dye:Dye}>({value:0,dye:'gig'}),box=useRef<HTMLElement>(null)
  const show=useCallback((i:number)=>{
    if(live.current.dye===order[i])return
    live.current.dye=order[i];setNow(i)
    box.current?.querySelector('canvas')?.dispatchEvent(new Event('repaint'))
  },[])
  useStep(box,order.length,show)
  return <section className="kinds" ref={box} aria-labelledby="kinds">
    <div className="kindsPin">
      <Silk scene="kinds" live={live}/>
      <div className="wrap kindsBody">
        <header><h2 id="kinds">{h('kinds')}</h2><p>{h('kindsBody')}</p></header>
        <ul>{order.map((k,i)=><li key={k} className={'kind-'+k} data-on={i===now||undefined}>
          <Link href={k==='services'||k==='freelance'?'/'+k:'/work?kind='+k} prefetch={false} onPointerEnter={e=>{if(e.pointerType==='mouse')show(i)}} onFocus={()=>show(i)}>
            <strong><Blade/>{t[k]}</strong>
            <span className="fold"><span>{h(about[k])}</span></span>
            <ArrowRight/>
          </Link>
        </li>)}</ul>
      </div>
    </div>
  </section>
}

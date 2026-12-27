'use client'
import {useRef,useState} from 'react'
import type {Locale} from '@/i18n'
import {Slip} from './slip'
import {homeCopy} from './copy'
import {useStep} from './scroll'

export function Answers({lang}:{lang:Locale}){
  const h=homeCopy(lang)
  const [now,setNow]=useState(0)
  const box=useRef<HTMLElement>(null)
  useStep(box,5,setNow)
  return <section className="answers" id="how" ref={box}>
    <div className="answersPin"><div className="wrap">
      <div className="asked">
        <h2>{h('first')}</h2>
        <p>{h('firstBody')}</p>
        <ol>{([1,2,3,4,5] as const).map((n,i)=><li key={n} data-on={i===now||undefined}>
          <button onClick={()=>setNow(i)} onPointerEnter={e=>{if(e.pointerType==='mouse')setNow(i)}} aria-pressed={i===now}>
            <strong>{h(`q${n}`)}</strong><span className="fold"><span>{h(`a${n}`)}</span></span></button>
        </li>)}</ol>
      </div>
      <Slip lang={lang} now={now} asked/>
    </div></div>
  </section>
}

'use client'
import {useRef,useState,type PointerEvent} from 'react'
import Link from 'next/link'
import {ArrowRight,BadgeCheck} from 'lucide-react'
import {Mark,Wordmark} from '@/components/brand'
import {copy,type Locale} from '@/i18n'
import {homeCopy,type HomeKey} from './copy'

const shifts:[HomeKey,'gs-road'|'beltola'|'dispur'|'ganeshguri'|'paltan-bazar',number][]=[
  ['shift2','beltola',6],['shift1','gs-road',5],['shift3','dispur',8],['shift4','paltan-bazar',7],['shift5','ganeshguri',9]]
export function Passport({lang}:{lang:Locale}){
  const t=copy[lang],h=homeCopy(lang)
  const [count,setCount]=useState(2)
  const book=useRef<HTMLDivElement>(null)
  const tilt=(e:PointerEvent)=>{
    if(e.pointerType!=='mouse')return
    const b=e.currentTarget.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5
    book.current?.style.setProperty('--x',x.toFixed(3));book.current?.style.setProperty('--y',y.toFixed(3))
  }
  const rest=()=>{book.current?.style.removeProperty('--x');book.current?.style.removeProperty('--y')}
  const full=count===shifts.length
  return <section className="passport"><div className="wrap">
    <div>
      <h2>{h('row')}</h2>
      <p>{h('rowBody')}</p>
      <Link className="link" href="/careers" prefetch={false}>{t.passport}<ArrowRight size={18}/></Link>
    </div>
    <div className="record">
      <div className="stand" onPointerMove={tilt} onPointerLeave={rest}>
        <div className="book" ref={book}>
          <div className="cover" aria-hidden="true"><Wordmark height={13}/><Mark size={150}/><span>{t.passport}</span></div>
          <div className="page">
            <p className="pageHead"><b>{t.passport}</b><span>{h('example')}</span></p>
            <ol>{shifts.slice(0,count).map(([name,area,hours])=><li key={name}>
              <BadgeCheck size={26}/><div><strong>{h(name)}</strong><span>{t[area]} · {hours} {lang==='hi'?'घंटे':lang==='as'?'ঘণ্টা':'hours'}</span></div>
              <small>{h('both')}</small></li>)}
            </ol>
          </div>
        </div>
      </div>
      <div className="recordActions">
        <button className="btn light" onClick={()=>setCount(full?1:count+1)}>{full?h('again'):h('add')}</button>
        <span role="status">{count} {h('count')}</span>
      </div>
    </div>
  </div></section>
}

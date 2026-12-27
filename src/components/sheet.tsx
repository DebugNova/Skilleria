'use client'
import {useRef,useSyncExternalStore,type PointerEvent,type ReactNode,type RefObject} from 'react'
import {createPortal} from 'react-dom'
import {X} from 'lucide-react'

const never=()=>()=>{}
/* While a sheet is up or moving, the drawn scenes behind it hold still and leave the graphics to it. silk.tsx and flight.ts read this mark. */
export function openSheet(box:HTMLDialogElement|null,opener:HTMLElement){
  if(!box||box.open)return
  // Safari doesn't focus a tapped button, and then has nowhere to return to when the dialog closes.
  opener.focus({preventScroll:true})
  document.documentElement.dataset.sheet=''
  box.dataset.used=''
  box.showModal()
}
const rest=()=>{setTimeout(()=>{if(!document.querySelector('dialog[open]'))delete document.documentElement.dataset.sheet},440)}
/* A native dialog that rises from the bottom edge on phones, and can be flicked away by its top.
   CSS animates both directions, so anything that calls close() gets the same exit.
   It sits at the end of the body: a moving header or map can never carry it along. */
export function Sheet({label,trigger,children,close,style='',kind='',handle}:{
  label:string,trigger:ReactNode,children:ReactNode,close:string,style?:string,kind?:string,handle?:RefObject<HTMLDialogElement|null>
}){
  const own=useRef<HTMLDialogElement>(null),ref=handle??own
  const drag=useRef<{id:number,from:number,y:number,at:number,speed:number}|null>(null)
  const ready=useSyncExternalStore(never,()=>true,()=>false)
  const down=(e:PointerEvent)=>{
    if(e.button||!matchMedia('(max-width:900px),(max-width:1000px) and (max-height:500px)').matches||(e.target as Element).closest('button'))return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={id:e.pointerId,from:e.clientY,y:0,at:e.timeStamp,speed:0}
    ref.current?.setAttribute('data-drag','')
  }
  const move=(e:PointerEvent)=>{
    const d=drag.current
    if(d?.id!==e.pointerId)return
    const y=Math.max(0,e.clientY-d.from)
    d.speed=(y-d.y)/Math.max(1,e.timeStamp-d.at);d.y=y;d.at=e.timeStamp
    ref.current?.style.setProperty('translate','0 '+y+'px')
  }
  const up=(e:PointerEvent)=>{
    const d=drag.current,box=ref.current
    if(d?.id!==e.pointerId||!box)return
    drag.current=null
    // Removing the drag offset and closing together lets the exit start from where the finger left it.
    box.removeAttribute('data-drag');box.style.removeProperty('translate')
    if(e.type==='pointerup'&&(d.y>box.offsetHeight*.3||d.speed>.5&&d.y>24))box.close()
  }
  return <>
    <button type="button" className={'toggle '+style} aria-haspopup="dialog" aria-label={label} onClick={e=>openSheet(ref.current,e.currentTarget)}>{trigger}</button>
    {ready&&createPortal(<dialog ref={ref} aria-label={label} className={kind} onClose={rest} onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
      <div className="sheet">
        <div className="sheetTop" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <h2>{label}</h2>
          <button type="button" className="icon" aria-label={close} onClick={()=>ref.current?.close()}><X/></button>
        </div>
        <div className="sheetBody">{children}</div>
      </div>
    </dialog>,document.body)}
  </>
}

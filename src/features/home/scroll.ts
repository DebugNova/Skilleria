import {useCallback,useEffect,useRef,type RefObject} from 'react'
/* Reports how far a tall section has been scrolled through its own sticky frame, 0 to 1. */
export function useProgress(ref:RefObject<HTMLElement|null>,report:(progress:number)=>void){
  useEffect(()=>{
    let frame=0
    const read=()=>{
      frame=0
      const box=ref.current?.getBoundingClientRect()
      if(!box)return
      const range=box.height-innerHeight
      report(Math.min(1,Math.max(0,range>1?-box.top/range:(innerHeight-box.top)/(innerHeight+box.height))))
    }
    const ask=()=>{frame||=requestAnimationFrame(read)}
    read();addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask)
    return ()=>{cancelAnimationFrame(frame);removeEventListener('scroll',ask);removeEventListener('resize',ask)}
  },[ref,report])
}
/* The same, in steps. Reports only when scrolling reaches a new one, so a click or hover holds until then. */
export function useStep(ref:RefObject<HTMLElement|null>,count:number,report:(step:number)=>void){
  const last=useRef(-1)
  useProgress(ref,useCallback(p=>{
    const step=Math.min(count-1,Math.floor(p*count))
    if(step===last.current)return
    last.current=step;report(step)
  },[count,report]))
}

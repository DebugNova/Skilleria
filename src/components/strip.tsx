'use client'
import {useEffect,useRef,type ReactNode} from 'react'

/* Filter chips. On phones they are one row that slides sideways, opened at the chosen chip. */
export function Strip({className,label,children}:{className:string,label?:string,children:ReactNode}){
  const ref=useRef<HTMLElement>(null)
  useEffect(()=>{
    const box=ref.current,now=box?.querySelector<HTMLElement>('[aria-current]')
    if(box&&now)box.scrollLeft=now.offsetLeft-box.offsetLeft-(box.clientWidth-now.offsetWidth)/2
  },[])
  return <nav ref={ref} className={'strip '+className} aria-label={label}>{children}</nav>
}

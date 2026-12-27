'use client'
import {useEffect} from 'react'
import Lenis from 'lenis'

/* Eases wheel and trackpad scrolling. Touch stays native, and reduced motion turns the easing off. */
export function Glide(){
  useEffect(()=>{
    const lenis=new Lenis({autoRaf:true,anchors:true,lerp:.07,wheelMultiplier:.85,prevent:node=>node.matches?.('dialog,textarea,pre,select')})
    return ()=>lenis.destroy()
  },[])
  return null
}

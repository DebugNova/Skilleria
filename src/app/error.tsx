'use client'
import {WayBack} from '@/features/sections'
import {copy,language} from '@/i18n'
export default function Boundary({reset}:{reset:()=>void}){
  const lang=language(typeof document==='undefined'?'en':document.documentElement.lang)
  return <div role="alert"><WayBack lang={lang} scene="error"><button className="btn" onClick={reset}>{copy[lang].retry}</button></WayBack></div>
}

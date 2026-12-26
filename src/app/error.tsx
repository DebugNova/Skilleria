'use client'
import {copy,language} from '@/i18n'
export default function Boundary({reset}:{reset:()=>void}){
  const t=copy[language(typeof document==='undefined'?'en':document.documentElement.lang)]
  return <section className="wrap info" role="alert"><h1>{t.error}</h1><p>{t.errorBody}</p><button className="btn" onClick={reset}>{t.retry}</button></section>
}

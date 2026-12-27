import Link from 'next/link'
import {ArrowRight} from 'lucide-react'
import {Blade} from '@/components/brand'
import {copy,type Locale} from '@/i18n'
import {areas,money} from '@/domain/catalog'
import {instant,type Listing} from '@/domain/work'
import {homeCopy} from '../home/copy'

// Development seeds carry this prefix so nobody mistakes them for an employer.
export const sample=(label:string)=>label.startsWith('Sample ')
export const plain=(label:string)=>label.replace(/^Sample /,'')
const format=(value:string|number,lang:string,options:Intl.DateTimeFormatOptions)=>
  new Intl.DateTimeFormat(lang+'-IN',{timeZone:'Asia/Kolkata',...options}).format(new Date(instant(value)))
export const day=(value:string|number,lang:string)=>format(value,lang,{weekday:'short',day:'numeric',month:'short'})
export const hour=(value:string|number,lang:string)=>format(value,lang,{hour:'numeric',minute:'2-digit'})
export const pay=(d:Listing['terms'],lang:string)=>money(Number(d.pay),lang)+(d.maxPay?'–'+money(Number(d.maxPay),lang).replace('₹',''):'')

export function JobRow({job,lang,heading:Heading='h3'}:{job:Listing,lang:Locale,heading?:'h2'|'h3'}){
  const t=copy[lang],h=homeCopy(lang),d=job.terms
  const kind=d.kind as 'gig'|'part-time'|'full-time'|'contract'
  return <li><Link className={'job kind-'+kind} href={'/work/'+job.id} prefetch={false}>
    <span className="jobMain">
      <span className="jobKind"><Blade/>{t[kind]}{d.urgent==='yes'&&<em>{h('urgent')}</em>}</span>
      <Heading>{d.title}</Heading>
      <span className="jobBy">{plain(job.label)}{sample(job.label)&&<i>{h('sample')}</i>}</span>
    </span>
    <span className="jobWhen"><b>{day(d.start,lang)}</b>{hour(d.start,lang)}</span>
    <span className="jobWhere"><b>{t[d.area as typeof areas[number]]}</b>{job.remaining} {h(job.remaining===1?'one':'left')}</span>
    <span className="jobPay"><b>{pay(d,lang)}</b>/ {t[d.unit as 'hour'|'shift'|'month'|'contract']}</span>
    <ArrowRight/>
  </Link></li>
}

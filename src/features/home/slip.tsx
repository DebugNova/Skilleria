import {CalendarDays,CircleX,Clock,MapPin,Wallet} from 'lucide-react'
import {Blade} from '@/components/brand'
import {copy,type Locale} from '@/i18n'
import {homeCopy} from './copy'

const icons=[Wallet,Clock,MapPin,CalendarDays,CircleX]
// An example of what a published job shows. `now` lights up one of its five answers.
export function Slip({lang,now}:{lang:Locale,now?:number}){
  const t=copy[lang],h=homeCopy(lang)
  const lines=[<><b>₹900</b> / {t.shift}</>,h('e2'),t['gs-road'],h('e4'),h('e5')]
  return <figure className="slip kind-gig">
    <figcaption>{h('listing')}</figcaption>
    <p className="slipKind"><Blade/>{t.gig}</p>
    <h3>{h('role')}</h3><p>{h('hotel')}</p>
    <ul>{lines.map((line,i)=>{const Icon=icons[i];return <li key={i} data-on={i===now||undefined}><Icon size={20}/><span>{line}</span></li>})}</ul>
  </figure>
}

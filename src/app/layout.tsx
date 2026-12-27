import Link from 'next/link'
import {headers} from 'next/headers'
import localFont from 'next/font/local'
import {Navigation} from '@/components/navigation'
import {language,copy} from '@/i18n'
import {ShieldCheck} from 'lucide-react'
import './globals.css'
import './identity.css'
const geist=localFont({src:'../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2',weight:'100 900',display:'swap'})
export const metadata={title:'Skilleria',robots:{index:false,follow:false}}
export default async function Layout({children}:{children:React.ReactNode}){
  const lang=language((await headers()).get('x-skilleria-language'))
  const t=copy[lang]
  return <html lang={lang}><body className={geist.className}>
    <Navigation lang={lang} accounts={process.env.APP_ENV==='development'}/>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer><div className="wrap foot">
      <Link prefetch={false} href="/safety" className="trust"><ShieldCheck size={20}/>{t.free}</Link>
      <div className="flex flex-wrap gap-x-6">
        <Link prefetch={false} href="/help">{t.help}</Link><Link prefetch={false} href="/hire">{t.hire}</Link><Link prefetch={false} href="/safety">{t.safety}</Link>
        <Link prefetch={false} href="/legal/terms">{t.terms}</Link><Link prefetch={false} href="/legal/privacy">{t.privacy}</Link><Link prefetch={false} href="/legal/fees">{t.fees}</Link>
      </div>
    </div></footer>
  </body></html>
}

import {headers} from 'next/headers'
import {Navigation} from '@/components/navigation'
import {language} from '@/i18n'
import {Footer} from '@/components/footer'
import {Glide} from '@/components/glide'
import 'lenis/dist/lenis.css'
import './globals.css'
import './home.css'
import './pages.css'
import './desk.css'
export const viewport={themeColor:'#08080a'}
export const metadata={title:'Skilleria',robots:{index:false,follow:false}}
export default async function Layout({children}:{children:React.ReactNode}){
  const lang=language((await headers()).get('x-skilleria-language'))
  return <html lang={lang}><body>
    <Navigation lang={lang} accounts={process.env.APP_ENV==='development'}/>
    <main id="main" tabIndex={-1}>{children}</main>
    <Footer lang={lang}/>
    <Glide/>
  </body></html>
}

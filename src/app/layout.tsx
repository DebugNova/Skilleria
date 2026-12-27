import {headers} from 'next/headers'
import {preload} from 'react-dom'
import type {Viewport} from 'next'
import {Navigation} from '@/components/navigation'
import {language} from '@/i18n'
import {accountConfig,accountLabels} from '@/server/account'
import {Footer} from '@/components/footer'
import {Glide} from '@/components/glide'
import {Passage} from '@/components/passage'
import 'lenis/dist/lenis.css'
import './globals.css'
import './home.css'
import './pages.css'
import './desk.css'
// Drawing under the notch and home bar is what lets the bars reach the edges. globals.css keeps controls clear of both.
export const viewport:Viewport={viewportFit:'cover',themeColor:'#f4f4f6'}
export const metadata={title:'Skilleria',robots:{index:false,follow:false},appleWebApp:{capable:true,title:'Skilleria',statusBarStyle:'default' as const},icons:{apple:'/app/apple-180.png'},formatDetection:{telephone:false}}
// The two Latin fonts, 42 KB together. Asked for early, English text appears once instead of being redrawn when they land.
const latin=[new URL('../fonts/text.woff2',import.meta.url),new URL('../fonts/display.woff2',import.meta.url)].map(font=>font.pathname.slice(font.pathname.indexOf('/_next/')))
// Set before the first paint, so a waiting page takes the shape of the signed-in or the guest view. It grants nothing.
const member="try{if(localStorage.getItem('skilleria-active')==='yes')document.documentElement.dataset.member=''}catch(e){}"
// On a slow phone the menu button can be tapped before its code arrives. This remembers the tap, and Navigation answers it.
const early="earlyTap={hear:function(e){earlyTap.at=e.target.closest('button[aria-haspopup=dialog]')}};addEventListener('click',earlyTap.hear,true)"
// Fetches only the page frame when a link is hovered or pressed. Account data still loads after the page opens.
const ahead=JSON.stringify({prefetch:[{eagerness:'moderate',where:{and:[
  {selector_matches:'.siteHeader a,.identity a:not(.job)'},{not:{href_matches:'/auth/*'}}]}}]})
export default async function Layout({children}:{children:React.ReactNode}){
  const lang=language((await headers()).get('x-skilleria-language')),accounts=process.env.APP_ENV==='development'
  if(lang==='en')for(const font of latin)preload(font,{as:'font',type:'font/woff2',crossOrigin:'anonymous'})
  return <html lang={lang} suppressHydrationWarning><body>
    {accounts&&<script dangerouslySetInnerHTML={{__html:member}}/>}
    <script dangerouslySetInnerHTML={{__html:early}}/>
    <script type="speculationrules" dangerouslySetInnerHTML={{__html:ahead}}/>
    <Passage/>
    <Navigation lang={lang} accounts={accounts} config={accountConfig()} labels={accountLabels(lang)}/>
    <main id="main" tabIndex={-1}>{children}</main>
    <Footer lang={lang}/>
    <Glide/>
  </body></html>
}

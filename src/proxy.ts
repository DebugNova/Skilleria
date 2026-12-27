import {NextRequest,NextResponse} from 'next/server'
import {blades} from './components/brand'
const half=blades.map(d=>`<path d="${d}"/>`).join('')
export function proxy(request:NextRequest){
  const path=request.nextUrl.pathname
  if(process.env.MAINTENANCE==='1' && path!=='/api/health'){
    const headers={'Retry-After':'300','Cache-Control':'no-store','X-Robots-Tag':'noindex'}
    if(path.startsWith('/api/'))return NextResponse.json({code:'UNAVAILABLE'},{status:503,headers})
    const lang=request.nextUrl.searchParams.get('lang')??request.cookies.get('language')?.value
    const message=lang==='hi'?'रखरखाव जारी है। पाँच मिनट बाद फिर कोशिश करें।':
      lang==='as'?'ৰক্ষণাবেক্ষণ চলি আছে। পাঁচ মিনিটৰ পিছত আকৌ চেষ্টা কৰক।':
      'Maintenance in progress. Please try again in five minutes.'
    // Maintenance has to render even when application bundles aren't reachable.
    const locale=lang==='hi'||lang==='as'?lang:'en'
    return new NextResponse(`<!doctype html><html lang="${locale}"><head>
      <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Skilleria</title><style>
        body{margin:0;display:grid;place-items:center;min-height:100svh;font-family:system-ui,sans-serif;color:#fff;background:#08080a}
        main{max-width:640px;padding:7vw;text-align:center}
        svg{width:120px;height:170px}
        h1{font-size:clamp(24px,4vw,42px);line-height:1.3;font-weight:500;letter-spacing:-.02em;text-wrap:balance;margin-top:44px}
      </style></head><body><main><svg role="img" aria-label="Skilleria" viewBox="0 0 268 380" fill="#fff">${half}<g transform="rotate(180 134 190)">${half}</g></svg><h1>${message}</h1></main></body></html>`,
      {status:503,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
  }
  if(path.startsWith('/api/')||path==='/robots.txt'||path==='/sitemap.xml')return NextResponse.next()
  if(request.nextUrl.pathname==='/'&&(request.nextUrl.searchParams.has('code')||request.nextUrl.searchParams.has('error_code'))){
    const url=request.nextUrl.clone()
    url.pathname='/auth/callback'
    return NextResponse.redirect(url)
  }
  const lang=request.nextUrl.searchParams.get('lang')
  const headers=new Headers(request.headers)
  const choice=lang??request.cookies.get('language')?.value
  const locale=choice==='hi'||choice==='as'?choice:'en'
  headers.set('x-skilleria-language',locale)
  const response=NextResponse.next({request:{headers}})
  if(lang===locale)response.cookies.set('language',locale,{sameSite:'lax',maxAge:31536000,path:'/',httpOnly:true,secure:request.nextUrl.protocol==='https:'})
  return response
}
export const config={matcher:['/((?!_next/static|_next/image|icon.svg|guwahati.webp).*)']}

import {NextRequest,NextResponse} from 'next/server'
export function proxy(request:NextRequest){
  const path=request.nextUrl.pathname
  if(process.env.MAINTENANCE==='1' && path!=='/api/health'){
    const headers={'Retry-After':'300','Cache-Control':'no-store','X-Robots-Tag':'noindex'}
    if(path.startsWith('/api/'))return NextResponse.json({code:'UNAVAILABLE'},{status:503,headers})
    const lang=request.nextUrl.searchParams.get('lang')??request.cookies.get('language')?.value
    const message=lang==='hi'?'रखरखाव जारी है। पाँच मिनट बाद फिर कोशिश करें।':
      lang==='as'?'ৰক্ষণাবেক্ষণ চলি আছে। পাঁচ মিনিটৰ পিছত আকৌ চেষ্টা কৰক।':
      'Maintenance in progress. Please try again in five minutes.'
    return new NextResponse('Skilleria — '+message,{status:503,headers})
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

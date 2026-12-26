import {NextRequest,NextResponse} from 'next/server'
export function proxy(request:NextRequest){
  const lang=request.nextUrl.searchParams.get('lang')
  const headers=new Headers(request.headers)
  const choice=lang??request.cookies.get('language')?.value
  const locale=choice==='hi'||choice==='as'?choice:'en'
  headers.set('x-skilleria-language',locale)
  const response=NextResponse.next({request:{headers}})
  if(lang===locale)response.cookies.set('language',locale,{sameSite:'lax',maxAge:31536000,path:'/',httpOnly:true,secure:request.nextUrl.protocol==='https:'})
  return response
}
export const config={matcher:['/((?!api|_next|.*\\..*).*)']}

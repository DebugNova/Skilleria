import {origin, pages} from '@/domain/routes'

export const dynamic = 'force-dynamic'

export function GET() {
  const site = origin(process.env.APP_ENV, process.env.SITE_ORIGIN)
  const headers = {'Cache-Control':'no-store','X-Robots-Tag':'noindex'}
  if (!site) return new Response(null, {status:404, headers})
  const base = site.replaceAll('&', '&amp;')
  const links = pages.map(path => '<url><loc>' + base + '/' + path + '</loc></url>').join('\n')
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + links + '</urlset>',
    {headers:{...headers,'Content-Type':'application/xml; charset=utf-8'}})
}

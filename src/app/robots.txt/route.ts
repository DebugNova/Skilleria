import {origin} from '@/domain/routes'

export const dynamic = 'force-dynamic'

export function GET() {
  const site = origin(process.env.APP_ENV, process.env.SITE_ORIGIN)
  const rules = site ? 'Allow: /\nSitemap: ' + site + '/sitemap.xml' : 'Disallow: /'
  return new Response('User-agent: *\n' + rules + '\n', {
    headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'},
  })
}

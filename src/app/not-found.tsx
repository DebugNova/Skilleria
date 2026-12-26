/* eslint-disable @next/next/no-html-link-for-pages */
import { headers } from 'next/headers'
import { language,copy } from '@/i18n'
export default async function Missing(){
  const t=copy[language((await headers()).get('x-skilleria-language'))]
  return <section className="wrap info"><strong>404</strong><h1>{t.missing}</h1><a className="btn" href="/">{t.back}</a></section>
}

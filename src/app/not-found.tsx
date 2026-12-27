import {headers} from 'next/headers'
import {language} from '@/i18n'
import {WayBack} from '@/features/sections'
export default async function Missing(){
  return <WayBack scene="missing" lang={language((await headers()).get('x-skilleria-language'))}/>
}

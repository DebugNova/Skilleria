import type {Database as Hosted} from './hosted.types'
import type {Database as Local} from './database.types'

type Rows<D extends {public:{Tables:object}}> = {
  [K in keyof D['public']['Tables']]: D['public']['Tables'][K] extends {Row:infer R}?R:never
}
type Same<A,B> = [A] extends [B] ? [B] extends [A] ? true : false : false
type Assert<T extends true> = T
export type CatalogParity = Assert<Same<Rows<Local>,Rows<Hosted>>>
export type ArgumentParity = Assert<Same<
  Required<{[K in keyof Local['public']['Functions']['search_catalog']['Args']]: NonNullable<Local['public']['Functions']['search_catalog']['Args'][K]>}>,
  Hosted['public']['Functions']['search_catalog']['Args']
>>

import en from './en.json'
import as from './as.json'
import hi from './hi.json'
export type Copy=typeof en
export const languages={en:'English',as:'অসমীয়া',hi:'हिन्दी'}
export type Locale=keyof typeof languages
export function language(value:string|null):Locale{return value==='as'||value==='hi'?value:'en'}
export const copy:Record<Locale,Copy>={en,as,hi}

import { createClient } from '@supabase/supabase-js'
import type { Database, Json } from '@/lib/supabase/hosted.types'
import type { Locale } from '@/i18n'
import type { Team, Workspace } from '@/domain/identity'
import type { translate } from './copy'

export type Config = { url: string; key: string }
function make(config: Config) {
  return createClient<Database>(config.url, config.key, {
    auth: { flowType: 'pkce', detectSessionInUrl: false },
  })
}
export type Client = ReturnType<typeof make>
let instance: Client | undefined
export const getClient = (config: Config) => (instance ??= make(config))

export type Data = Record<string, Json>
export type Run = (work: () => Promise<void | string>) => Promise<void>
export type Controls = {
  lang: Locale
  l: ReturnType<typeof translate>
  w: Workspace
  client: Client
  run: Run
  save: (cmd: string, data?: Data, team?: Team, done?: () => void) => Promise<void>
}
export function checked<T extends { error: unknown }>(response: T) {
  if (response.error) throw Error((response.error as { status?: number }).status === 429 ? 'LIMIT' : 'AUTH')
  return response
}
export async function call(client: Client, cmd: string, payload: Data = {}) {
  const { data, error } = await client
    .rpc('identity_v1', { cmd, payload })
    .abortSignal(AbortSignal.timeout(14000))
  if (error)
    throw Error(
      error.code === 'P0001'
        ? error.message
        : error.code === '42501'
          ? 'DENIED'
          : error.code?.startsWith('23')
            ? 'INVALID'
            : 'NETWORK',
    )
  return data
}
export function secret() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, '0')).join(
    '',
  )
}
export function saveFile(value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'skilleria.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const callback = () => location.origin + '/auth/callback'

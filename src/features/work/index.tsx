'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- Full navigations discard private views. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { type Client, type Controls, type Data } from '../identity/client'
import { translate } from '../identity/copy'
import { DeskHead } from '../identity/shell'
import { Bones, Busy } from '@/components/bones'
import { copy, type Locale } from '@/i18n'
import { routes, searchFrom, type Found, type Workspace } from '@/domain/work'
import { words } from './copy'
import { type Context } from './terms'
import { Application } from './application'
import { Board, Careers, Hiring } from './board'
const empty: Workspace = { jobs: [], apps: [], saved: [], records: [], issues: [], talent: [] }
async function rpc(client: Client, cmd: string, payload: Data = {}) {
  const { data, error } = await client
    .rpc('work_v1', { cmd, payload })
    .abortSignal(AbortSignal.timeout(12000))
  if (error) throw Error(['P0001', 'PT409'].includes(error.code) ? error.message : 'NETWORK')
  return data as unknown as Workspace
}
export function Work({
  account,
  client,
  path,
  lang,
}: {
  account?: Controls
  client?: Client
  path: string
  lang: Locale
}) {
  const l = words(lang),
    i = translate(lang),
    section = path.split('/')[0],
    admin = section === 'admin'
  const [state, setState] = useState<{ w: Workspace; board: Found; now: number }>()
  const [limit, setLimit] = useState(12)
  const [notice, setNotice] = useState(''),
    [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef({ body: '', id: '' }),
    seq = useRef(0),
    writing = useRef(false)
  const user = account?.w.account.id
  const refresh = useCallback(async () => {
    if (!client) return
    const n = ++seq.current
    const w = user ? await rpc(client, 'load') : empty
    let board: Found = { items: [], total: 0, next: null }
    if (['work', 'saved'].includes(section)) {
      const r = await client
        .rpc('work_find_v1', {
          filters:
            section === 'saved'
              ? { ids: w.saved.slice(0, 200), limit: 48 }
              : path.includes('/')
                ? { ids: [path.split('/')[1]] }
                : { ...searchFrom(location.search), limit },
        })
        .abortSignal(AbortSignal.timeout(10000))
      if (r.error) throw Error('NETWORK')
      board = r.data as unknown as Found
    }
    if (n === seq.current) {
      setState({ w, board, now: Date.now() })
      if (!writing.current) setError((current) => (current === 'NETWORK' ? '' : current))
    }
  }, [client, section, user, path, limit])
  useEffect(() => {
    let active = true
    function sync() {
      if (!writing.current && !document.hidden)
        void refresh().catch(() => {
          if (active && !writing.current) {
            setError('NETWORK')
            setState(undefined)
          }
        })
    }
    const timer = setInterval(sync, 15000),
      first = setTimeout(sync, 0)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('online', sync)
    return () => {
      active = false
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('online', sync)
    }
  }, [refresh])
  const send: Context['send'] = async (cmd, data, done) => {
    if (writing.current || !client) return
    writing.current = true
    seq.current++
    setBusy(true)
    setError('')
    setNotice('')
    const body = JSON.stringify([cmd, data])
    if (pending.current.body !== body) pending.current = { body, id: crypto.randomUUID() }
    try {
      await rpc(client, cmd, { ...data, request: pending.current.id })
      await refresh()
      pending.current = { body: '', id: '' }
      done?.()
      setNotice(i('saved'))
    } catch (e) {
      const code = e instanceof Error ? e.message : 'NETWORK'
      setError(code)
      if (code !== 'NETWORK') await refresh().catch(() => setState(undefined))
    } finally {
      writing.current = false
      setBusy(false)
    }
  }
  const errors = {
    DENIED: 'denied',
    INVALID: 'invalid',
    LIMIT: 'limit',
    STALE: 'stale',
    CONFLICT: 'stale',
    EXPIRED: 'expired',
    SESSION: 'denied',
  } as const
  const message = ['SHIFT_FULL', 'OVERLAP', 'QUALIFICATION'].includes(error)
    ? l(error)
    : i(errors[error as keyof typeof errors] ?? 'failure')
  const c: Context = { account, client: client!, now: state?.now ?? 0, w: state?.w ?? empty, l, send, lang }
  const apps = (state?.w ?? empty).apps.filter((a) =>
    section === 'hire'
      ? !a.mine
      : section === 'inbox' ||
        (a.mine && (section !== 'schedule' || a.state === 'accepted' || a.state === 'hired')),
  )
  const destination = (key: string) => key === 'hire' ? copy[lang].hire : l(key)
  const showApps = ['applications', 'careers', 'hire', 'schedule', 'inbox'].includes(section)
  return (
    <div className="workDesk">
      {!admin && (
        <>
          {!path.includes('/') && (
            <DeskHead
              title={section === 'work' ? copy[lang].work : destination(section)}
              section={section}
              pill={account && i(account.w.account.active_role)}
            >
              {(account || !client) && section === 'work' && (
                <nav className={client ? 'workTabs' : 'workTabs forMember'} aria-label={l('applications')}>
                  {routes.filter((k) => k !== 'work').map((k) => (
                    <a key={k} href={'/' + k}>
                      {destination(k)}
                    </a>
                  ))}
                  <a href="/dashboard">{i('dashboard')}</a>
                </nav>
              )}
            </DeskHead>
          )}
        </>
      )}
      {error ? (
        <div role="alert" className="note">
          {message}
          <button onClick={() => location.reload()}>{i('retry')}</button>
        </div>
      ) : busy ? (
        <Busy lang={lang} />
      ) : notice ? (
        <div role="status" className="note">
          {notice}
        </div>
      ) : null}
      {!state && !error && (
        <Bones
          lang={lang}
          shape={path.startsWith('work/') ? 'job' : section === 'work' ? 'board' : section === 'saved' ? 'rows' : 'panels'}
        />
      )}
      {state && (
        <fieldset disabled={busy}>
          {['work', 'saved'].includes(section) && <Board c={c} board={state.board} path={path} more={() => setLimit(48)} />}
          {section === 'careers' && <Careers c={c} />}
          {(section === 'hire' || admin) && <Hiring c={c} admin={admin} />}
          {showApps &&
            (!apps.length ? (
              <div className="panel vacant">
                <h2>{copy[lang].nothing}</h2>
                <p>{copy[lang][section==='hire'?'hireHint':section==='schedule'?'scheduleHint':section==='inbox'?'inboxHint':'applyHint']}</p>
                {section==='hire'?<a href="/business">{i('business')} →</a>:<a href="/work">{copy[lang].browse} →</a>}
              </div>
            ) : (
              apps.map((a) => <Application key={a.id} a={a} c={c} />)
            ))}
        </fieldset>
      )}
    </div>
  )
}

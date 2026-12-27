'use client'
import { useState, useCallback, useEffect, useRef } from 'react'
import { CalendarDays, MessagesSquare } from 'lucide-react'
import { money } from '@/domain/catalog'
import { slot, type Board, type Desk } from '@/domain/commissions'
import { copy, type Locale } from '@/i18n'
import type { Client } from '../identity/client'
import { translate } from '../identity/copy'
import { DeskHead } from '../identity/shell'
import { Bones, Busy } from '@/components/bones'
import { labelsFor } from './copy'
import { rpc, format, type Context } from './forms'
import { Browse, Provider, Review } from './search'
import { Workspace } from './project'
const empty: Desk = { services: [], projects: [], review: [], issues: [] }
const members = ['provider', 'inbox', 'dashboard']
export function Commissions({
  client,
  path,
  lang,
  signed = true,
}: {
  client?: Client
  path: string
  lang: Locale
  signed?: boolean
}) {
  const [section, id] = path.split('/'),
    local = ['services', 'provider', 'bookings'].includes(section)
  const l0 = labelsFor(lang),
    i = translate(lang)
  const l = (key: string) =>
    ['client', 'customer', 'freelancer'].includes(key)
      ? i(key as 'client' | 'customer' | 'freelancer')
      : l0(key)
  const [state, set] = useState<{ w: Desk; board: Board; now: number }>()
  const [error, fail] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, wait] = useState(false)
  const seq = useRef(0),
    writing = useRef(false),
    pending = useRef({ body: '', id: '' })
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])
  const refresh = useCallback(async () => {
    if (!client) return
    const n = ++seq.current
    const w = signed ? await rpc<Desk>(client, 'load') : empty
    let board: Board = { services: [], briefs: [] }
    if (!['admin', 'inbox', 'provider', 'schedule', 'contracts'].includes(section)) {
      const r = await client.rpc('commission_board_v1').abortSignal(AbortSignal.timeout(12000))
      if (r.error) throw Error('NETWORK')
      board = r.data as unknown as Board
    }
    if (seq.current === n) {
      set({ w, board, now: Date.now() })
      fail((x) => (x === 'NETWORK' ? '' : x))
    }
  }, [signed, client, section])
  useEffect(() => {
    let live = true
    function sync() {
      if (!writing.current && !document.hidden)
        void refresh().catch((e) => {
          if (live && !writing.current) {
            const denied = e instanceof Error && ['DENIED', 'SESSION'].includes(e.message)
            if (denied) set(undefined)
            fail(denied ? 'DENIED' : 'NETWORK')
          }
        })
    }
    const start = setTimeout(sync, 0),
      timer = setInterval(sync, 15000)
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      live = false
      clearTimeout(start)
      clearInterval(timer)
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [refresh])
  const send: Context['send'] = async (cmd, data, done) => {
    if (writing.current || !client) return
    writing.current = true
    seq.current++
    wait(true)
    fail('')
    setNotice('')
    const body = JSON.stringify([cmd, data])
    if (body !== pending.current.body) pending.current = { body, id: crypto.randomUUID() }
    try {
      await rpc(client, cmd, { ...data, request: pending.current.id })
      await refresh()
      pending.current = { body: '', id: '' }
      done()
      setNotice(i('saved'))
    } catch (e) {
      const code = e instanceof Error ? e.message : 'NETWORK'
      fail(code)
      if (code !== 'NETWORK') await refresh().catch(() => set(undefined))
    } finally {
      writing.current = false
      wait(false)
    }
  }
  const c: Context = { client: client!, l, lang, now: state?.now ?? 0, send, fail }
  const w = state?.w ?? empty
  const page = ['bookings', 'contracts'].includes(section),
    embedded = ['admin', 'schedule', 'inbox'].includes(section)
  const current = w.projects.find((j) => j.id === id && j.local === local)
  const activity = w.projects
    .filter(
      (j) =>
        section === 'inbox' ||
        (section === 'schedule'
          ? j.local && !!j.winner
          : local === j.local && (section !== 'provider' || !j.mine)),
    )
    .sort((a, b) =>
      String(slot(a).start ?? a.terms.deadline).localeCompare(String(slot(b).start ?? b.terms.deadline)),
    )
  const errors = {
    DENIED: 'denied',
    INVALID: 'invalid',
    LIMIT: 'limit',
    STALE: 'stale',
    CONFLICT: 'stale',
    EXPIRED: 'expired',
    SESSION: 'denied',
  } as const
  return (
    <div className="workDesk commissions">
      {!embedded && (
        <>
          <DeskHead
            title={l(section === 'provider' ? section : local ? 'services' : 'freelance')}
            section={section === 'provider' ? section : local ? 'services' : 'freelance'}
            pill={l('city') + ' · IST'}
          >
            {['services', 'freelance', 'projects'].includes(section) && (
              <nav aria-label={l('workHistory')} className="workTabs">
                {['services', 'freelance', ...(signed || !client ? members : [])].map((k) => (
                  <a
                    key={k}
                    href={'/' + k}
                    className={!client && members.includes(k) ? 'forMember' : undefined}
                    aria-current={k === section ? 'page' : undefined}
                  >
                    {k === 'dashboard' ? i(k) : l(k)}
                  </a>
                ))}
              </nav>
            )}
          </DeskHead>
          <p className="hint">{l('testOnly')}</p>
        </>
      )}
      {error ? (
        <div className="note" role="alert">
          {error === 'OVERLAP' ? l(error) : i(errors[error as keyof typeof errors] ?? 'failure')}{' '}
          <button
            onClick={() => {
              fail('')
              void refresh().catch(() => fail('NETWORK'))
            }}
          >
            {l('retry')}
          </button>
        </div>
      ) : busy ? (
        <Busy lang={lang} />
      ) : (
        <div role="status" className={notice ? 'note' : ''}>
          {notice}
        </div>
      )}
      {!state && !error && (
        <Bones lang={lang} shape={['services', 'freelance'].includes(path) ? 'cards' : 'panels'} />
      )}
      {state && (
        <fieldset disabled={busy} hidden={error === 'NETWORK'}>
          {section === 'admin' ? (
            <Review c={c} w={w} />
          ) : page ? (
            current ? (
              <Workspace c={c} j={current} services={state.board.services} />
            ) : (
              <div className="panel vacant">
                <p>{i('denied')}</p>
                <a href={local?'/services':'/freelance'}>{copy[lang][local?'services':'freelance']} →</a>
              </div>
            )
          ) : (
            <>
              {!embedded &&
                (section === 'provider' ? (
                  <Provider w={w} c={c} />
                ) : (
                  <Browse w={w} board={state.board} c={c} id={id} local={local} signed={signed} />
                ))}
              {signed && !id && (
                <section className="panel">
                  <h2>
                    {section === 'inbox' ? <MessagesSquare /> : <CalendarDays />}
                    {l('workHistory')}
                  </h2>
                  {!activity.length && <p>{copy[lang].activityHint}</p>}
                  {activity.map((j) => {
                    const unread = j.bids.reduce((n, b) => n + b.unread, 0)
                    return (
                      <div className="entry" key={j.id}>
                        <div className="row">
                          <a href={'/' + (j.local ? 'bookings' : 'contracts') + '/' + j.id}>
                            {j.terms.title} →
                          </a>
                          <span className="pill">{l(j.state)}</span>
                        </div>
                        <p>
                          {j.local
                            ? (j.mine ? i('customer') : i('provider')) + ' · ' + l(String(j.terms.category))
                            : j.mine
                              ? i('client')
                              : i('freelancer')}
                          {' · '}
                          {j.local
                            ? format({ lang, l }, 'start', slot(j).start)
                            : format({ lang, l }, 'deadline', j.terms.deadline)}
                          {j.summary && ' · ' + money(j.summary.total, lang)}
                        </p>
                        {unread > 0 && (
                          <strong>
                            {l('unread')} {unread}
                          </strong>
                        )}
                      </div>
                    )
                  })}
                </section>
              )}
            </>
          )}
        </fieldset>
      )}
    </div>
  )
}

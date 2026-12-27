'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- Full navigations discard private views. */
import { Commerce } from '../commerce'
import { textFor } from '../commerce/copy'
import { ReceiptText, MessagesSquare } from 'lucide-react'
import { Commissions } from '../commissions'
import { labelsFor } from '../commissions/copy'
import { commissionPath } from '@/domain/commissions'
import { Work } from '../work'
import { words } from '../work/copy'
import { workPath } from '@/domain/work'
import { useEffect, useState, useRef } from 'react'
import { UserRound, BookOpen, Building2, Bell, Settings2, ShieldCheck, LogOut } from 'lucide-react'
import { copy, type Locale } from '@/i18n'
import { roles, returnPath, type Workspace, type Profile } from '@/domain/identity'
import { date } from '@/domain/catalog'
import { getClient, call, checked, type Config, type Client, type Controls, type Run } from './client'
import { translate, type Label } from './copy'
import { Access, Password, Consent, Settings, Export } from './auth'
import { Business, Admin } from './business'
import { Passport, PassportCard, ProfileForm } from './passport'
type Props = { config: Config | null; lang: Locale; path: string; next: string }

export function Identity({ lang, config, path, next }: Props) {
  const l = translate(lang),
    t = copy[lang]
  const [client, setClient] = useState<Client>()
  const [w, setWorkspace] = useState<Workspace>()
  const [view, setView] = useState<'loading' | 'guest' | 'ready' | 'recover' | 'share'>('loading')
  const [profile, setProfile] = useState<Profile>()
  const [invite, setInvite] = useState('')
  const busy = useRef(false),
    pending = useRef({ body: '', id: '' })
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const legal = path === 'legal/terms' || path === 'legal/privacy'
  useEffect(() => {
    if (!config || legal) return
    const c = getClient(config)
    let stopped = false,
      polling = false,
      current = '',
      timer: ReturnType<typeof setInterval>
    const fragment = location.hash.slice(1)
    async function refresh() {
      if (polling || busy.current || stopped) return
      polling = true
      try {
        if (path === 'p/view') {
          const { data, error } = await c
            .rpc('passport_v1', { secret: fragment })
            .abortSignal(AbortSignal.timeout(10000))
          if (stopped) return
          if (error) throw Error('NETWORK')
          setProfile((data as Profile) || undefined)
          setView('share')
          return
        }
        const record = (await call(c, 'load')) as unknown as Workspace
        if (stopped) return
        if (current && record.account.id !== current) {
          location.reload()
          return
        }
        current = record.account.id
        if (busy.current) return
        if (
          ['dashboard', 'passport', 'provider', 'onboarding'].includes(path) &&
          !record.account.closure &&
          !record.account.restricted
        ) {
          setWorkspace((previous) => {
            if (previous && previous.account.version !== record.account.version) return previous
            return record
          })
        } else setWorkspace(record)
        setView('ready')
      } finally {
        polling = false
      }
    }
    function failure(e: unknown) {
      if (stopped) return
      const code = e instanceof Error ? e.message : ''
      if (code === 'SESSION' || code === 'DENIED') {
        void c.auth.signOut({ scope: 'local' })
        setWorkspace(undefined)
        setView('guest')
      }
      setMessage({
        error: true,
        text: translate(lang)(
          code === 'EXPIRED' ? 'expired' : code === 'SESSION' || code === 'DENIED' ? 'denied' : 'failure',
        ),
      })
    }
    async function init() {
      setClient(c)
      if (path === 'business') {
        if (/^[a-f0-9]{64}$/.test(fragment)) {
          sessionStorage.setItem('skilleria-invite', fragment)
          history.replaceState(null, '', location.pathname)
        }
        setInvite(sessionStorage.getItem('skilleria-invite') ?? '')
      }
      if (path === 'auth/callback') {
        const code = new URLSearchParams(location.search).get('code')
        history.replaceState(null, '', location.pathname)
        if (!code) throw Error('EXPIRED')
        const response = await c.auth.exchangeCodeForSession(code)
        if (response.error) throw Error('EXPIRED')
        const dest = returnPath(localStorage.getItem('skilleria-next'))
        const recover = localStorage.getItem('skilleria-mode') === 'recover'
        localStorage.removeItem('skilleria-next')
        localStorage.removeItem('skilleria-mode')
        if (recover) sessionStorage.setItem('skilleria-recover', '1')
        location.replace(recover ? '/recover' : dest)
        return
      }
      if (path !== 'p/view') {
        const session = (await c.auth.getSession()).data.session
        if (!session) {
          setView('guest')
          return
        }
        if (path === 'recover' && sessionStorage.getItem('skilleria-recover')) {
          setView('recover')
          return
        }
        if (['login', 'join'].includes(path)) {
          location.replace(next)
          return
        }
      }
      await refresh()
      if (!stopped) timer = setInterval(sync, 15000)
    }
    function sync() {
      if (!document.hidden)
        void refresh().catch((e) => {
          if (!stopped) {
            if (path === 'p/view') setProfile(undefined)
            if (path === 'admin' || path.startsWith('business/')) setWorkspace(undefined)
            failure(e)
          }
        })
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload()
    }
    const subscription = c.auth.onAuthStateChange((event, s) => {
      if (s) localStorage.setItem('skilleria-active', 'yes')
      else localStorage.removeItem('skilleria-active')
      window.dispatchEvent(new Event('skilleria-session'))
      if (current && (event === 'SIGNED_OUT' || (s && s.user.id !== current))) location.replace('/login')
    }).data.subscription
    window.addEventListener('pageshow', restore)
    const start = setTimeout(() => void init().catch(failure), 0)
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      stopped = true
      clearTimeout(start)
      clearInterval(timer)
      subscription.unsubscribe()
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pageshow', restore)
    }
  }, [config, lang, path, next, legal])

  const run: Run = async (work) => {
    if (busy.current) return
    busy.current = true
    setWorking(true)
    setMessage(undefined)
    try {
      const text = await work()
      if (text) setMessage({ text, error: false })
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      const errors: Record<string, Label> = {
        INVALID: 'invalid',
        AUTH: 'authError',
        STALE: 'stale',
        CONFLICT: 'stale',
        PRIVATE: 'private',
        LIMIT: 'limit',
        DENIED: 'denied',
        SESSION: 'denied',
        EXPIRED: 'expired',
      }
      setMessage({ text: l(errors[code] ?? 'failure'), error: true })
    } finally {
      busy.current = false
      setWorking(false)
    }
  }
  const save: Controls['save'] = async (cmd, data = {}, team, done) =>
    run(async () => {
      if (!client || !w) return
      const args = {
        ...data,
        version: w.account.version,
        ...(team ? { team: team.id, teamVersion: team.version } : {}),
      }
      const body = JSON.stringify([cmd, args])
      if (pending.current.body !== body) pending.current = { body, id: crypto.randomUUID() }
      await call(client, cmd, { ...args, request: pending.current.id })
      const record = (await call(client, 'load')) as unknown as Workspace
      setWorkspace(record)
      pending.current = { body: '', id: '' }
      if (cmd === 'accept') sessionStorage.removeItem('skilleria-invite')
      done?.()
      return l('saved')
    })
  const auth = { lang, run, path, next }
  const alert = working ? (
    <p className="note" role="status">
      {l('loading')}
    </p>
  ) : (
    message && (
      <div className="note" role={message.error ? 'alert' : 'status'}>
        {message.text}
        {message.error && <button onClick={() => location.reload()}>{l('retry')}</button>}
      </div>
    )
  )
  function content() {
    if (legal)
      return (
        <section className="panel narrow">
          <h1>{path === 'legal/terms' ? t.terms : t.privacy} · dev-1</h1>
          <p>{path === 'legal/terms' ? l('termsBody') : l('retention')}</p>
        </section>
      )
    if (!config)
      return (
        <section className="panel narrow">
          <h1>{t.sign}</h1>
          <p>{l('off')}</p>
        </section>
      )
    if (view === 'loading' || !client)
      return message ? (
        <div className="row">
          <a href="/login">{t.sign}</a>
          <a href="/recover">{l('recover')}</a>
        </div>
      ) : (
        <p role="status">{l('loading')}</p>
      )
    if (view === 'share')
      return (
        <div className="narrow">
          <h1>{t.passport}</h1>
          {profile ? <PassportCard profile={profile} lang={lang} /> : <p role="alert">{l('expired')}</p>}
        </div>
      )
    if (view === 'guest' && /^(services|freelance|projects)(\/|$)/.test(path) && commissionPath(path))
      return <Commissions client={client} path={path} lang={lang} signed={false} />
    if (view === 'guest' && (path === 'work' || path.startsWith('work/')))
      return <Work client={client} path={path} lang={lang} />
    if (view === 'guest' && (path === 'hire' || path === 'careers')) {
      const hiring = path === 'hire',
        label = words(lang)
      const steps = hiring
        ? ['team', 'post', 'applications', 'interview', 'hire']
        : ['passport', 'saved', 'applications', 'schedule', 'proof']
      return (
        <section className="workDesk">
          <div className="panel workIntro">
            <span className="pill">
              {t.city} · {t.free}
            </span>
            <h1>{t[path]}</h1>
            <p>{hiring ? t.hireBody : t.passBody}</p>
            <a href={'/login?next=/' + path} className="btn">
              {t.sign} →
            </a>
          </div>
          <ol className="journey">
            {steps.map((item, n) => (
              <li key={item}>
                <span>{n + 1}</span>
                {label(item)}
              </li>
            ))}
          </ol>
          <div className="row">
            <a href="/work">{t.work} →</a>
            <a href="/safety">{t.safety} →</a>
          </div>
        </section>
      )
    }
    if (view === 'guest') return <Access {...auth} client={client} />
    if (view === 'recover') return <Password {...auth} client={client} />
    if (!w) return null
    return <Account c={{ client, lang, l, run, save, w }} path={path} invite={invite} />
  }
  return (
    <div className="identity">
      <div className="wrap">
        <p className="devNote">{l('dev')}</p>
        {alert}
        <fieldset disabled={working}>{content()}</fieldset>
      </div>
    </div>
  )
}

function Account({ c, path, invite }: { c: Controls; path: string; invite: string }) {
  const { w, lang, client, l, run, save } = c,
    t = copy[lang],
    a = w.account
  const section = path.startsWith('business') ? 'business' : path === 'inbox' ? 'notifications' : path
  const tabs = [
    ['dashboard', UserRound],
    ['passport', BookOpen],
    ['business', Building2],
    ['contact', MessagesSquare],
    ['billing', ReceiptText],
    ['notifications', Bell],
    ['settings', Settings2],
    ['admin', ShieldCheck],
  ] as const
  const title = (k: (typeof tabs)[number][0]) =>
    k === 'passport' ? t.passport : k === 'billing' || k === 'contact' ? textFor(lang)(k) : l(k)
  const logout = (
    <button
      onClick={() =>
        run(async () => {
          checked(await client.auth.signOut({ scope: 'local' }))
          location.replace('/login')
        })
      }
    >
      <LogOut size={18} />
      {l('logout')}
    </button>
  )
  if (a.restricted || a.closure)
    return (
      <section className="panel">
        <h1>{a.closure ? l('closed') : l('denied')}</h1>
        <p>{l('retention')}</p>
        <Export {...c} />
        {!a.closure && <button onClick={() => save('withdraw')}>{l('withdraw')}</button>}
        {logout}
      </section>
    )
  if (!a.eligible)
    return (
      <>
        <Consent {...c} />
        {logout}
      </>
    )
  const commissions = <Commissions key={a.id} client={client} lang={lang} path={path} />
  if (commissionPath(path)) return commissions
  if (workPath(path))
    return (
      <>
        <Work key={a.id} account={c} client={client} lang={lang} path={path} />
        {['inbox', 'schedule'].includes(path) && commissions}
      </>
    )
  const active = tabs.find(([k]) => k === section)?.[0] ?? 'dashboard'
  return (
    <div className="desk">
      <aside>
        <nav aria-label={l('dashboard')}>
          {tabs.map(([k, Icon]) =>
            k === 'admin' && !w.authority ? null : (
              <a key={k} aria-current={active === k ? 'page' : undefined} href={'/' + k}>
                <Icon size={19} />
                {title(k)}
                {k === 'notifications' && w.messages.some((m) => !m.seen) && (
                  <span aria-label={l('notifications')}>●</span>
                )}
              </a>
            ),
          )}
          <a href="/services">{t.services}</a>
          <a href="/provider">{l('provider')}</a>
          <a href="/freelance">{t.freelance}</a>
          <a href="/applications">{words(lang)('applications')}</a>
          <a href="/schedule">{words(lang)('schedule')}</a>
          <a href="/saved">{words(lang)('saved')}</a>
          <a href="/inbox">{words(lang)('inbox')}</a>
        </nav>
        {logout}
      </aside>
      <div className="workspace">
        <div className="row">
          <h1>{title(active)}</h1>
          <span className="pill">{l(a.active_role)}</span>
        </div>
        {active === 'dashboard' && (
          <>
            <section className="panel">
              <h2>{a.profile.name || l('onboarding')}</h2>
              <p>{l('intro')}</p>
              <form
                className="roleForm"
                onSubmit={(e) => {
                  e.preventDefault()
                  void save('role', { role: String(new FormData(e.currentTarget).get('role')) })
                }}
              >
                <label>
                  {l('role')}
                  <select name="role" defaultValue={a.active_role}>
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {l(r)}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="btn">{l('switchRole')}</button>
              </form>
              <a href={a.active_role === 'recruiter' ? '/business' : '/passport'}>
                {a.active_role === 'recruiter' ? l('business') : t.passport} →
              </a>
            </section>
            <ProfileForm {...c} />
          </>
        )}
        {active === 'passport' && <Passport {...c} />}
        {active === 'business' && <Business c={c} invite={invite} id={path.split('/')[1]} />}
        {(active === 'contact' || active === 'billing' || (active === 'admin' && w.authority)) && (
          <Commerce key={a.id + w.authority} c={c} path={active} />
        )}
        {active === 'settings' && <Settings {...c} />}
        {active === 'admin' && (
          <>
            <Admin {...c} />
            {w.authority && commissions}
            {w.authority && <Work account={c} client={client} lang={lang} path="admin" />}
          </>
        )}
        {active === 'notifications' && (
          <section className="panel">
            <h2>{l('inbox')}</h2>
            {!w.messages.length ? (
              <p>{l('none')}</p>
            ) : (
              <button onClick={() => save('seen')}>{l('seen')}</button>
            )}
            {w.messages.map((m) => (
              <div key={m.id} className="entry">
                <strong>
                  {!m.seen && '● '}
                  {l('event')} ·{' '}
                  {m.kind.startsWith('desk.') ? (
                    <a
                      href={
                        m.kind === 'desk.invoice'
                          ? '/billing'
                          : m.kind === 'desk.urgent' && w.authority
                            ? '/admin'
                            : '/contact'
                      }
                    >
                      {textFor(lang)(m.kind.slice(5) + 'Notice')}
                    </a>
                  ) : m.kind.startsWith('commission.') ? (
                    labelsFor(lang)(m.kind.slice(11))
                  ) : words(lang)(m.kind) !== m.kind ? (
                    words(lang)(m.kind)
                  ) : (
                    l(
                      (
                        {
                          consent: 'onboarding',
                          create: 'create',
                          review: 'review',
                          submit: 'submit',
                          accept: 'accept',
                          remove: 'remove',
                          leave: 'leave',
                          transfer: 'transfer',
                          report: 'report',
                        } as Record<string, Label>
                      )[m.kind] ?? 'event',
                    )
                  )}
                </strong>
                <time>{date(m.created, lang)} IST</time>
              </div>
            ))}
          </section>
        )}
      </div>
      <nav className="quick" aria-label={l('activity')}>
        <a href="/">{t.home}</a>
        <a href="/work">{t.browse}</a>
        <a href="/dashboard">{l('activity')}</a>
        <a href="/inbox">{l('inbox')}</a>
        <a href="/settings">{l('dashboard')}</a>
      </nav>
    </div>
  )
}

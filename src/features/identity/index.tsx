'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- Full navigations discard private views. */
import { Commerce } from '../commerce'
import { textFor } from '../commerce/copy'
import { FileCheck2, Search, CalendarDays, Bookmark } from 'lucide-react'
import { Commissions } from '../commissions'
import { labelsFor } from '../commissions/copy'
import { commissionPath } from '@/domain/commissions'
import { Handbook } from '../sections'
import { Bones, Busy, Signing } from '@/components/bones'
import { Work } from '../work'
import { words } from '../work/copy'
import { workPath } from '@/domain/work'
import { useEffect, useState, useRef } from 'react'
import { DeskHead, Logout, Shell } from './shell'
import { copy, type Locale } from '@/i18n'
import { fields, roles, returnPath, type Workspace, type Profile } from '@/domain/identity'
import { date } from '@/domain/catalog'
import { getClient, call, type Config, type Client, type Controls, type Run } from './client'
import { translate, type Label } from './copy'
import { Access, Welcome, Password, Consent, Settings, Export } from './auth'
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
      document.documentElement.toggleAttribute('data-member', !!s)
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
    <Busy lang={lang} />
  ) : (
    message && (
      <div className="note" role={message.error ? 'alert' : 'status'}>
        {message.text}
        {message.error && <button onClick={() => location.reload()}>{l('retry')}</button>}
      </div>
    )
  )
  // The signed-in frame, drawn before the account arrives. It holds nothing private.
  function member() {
    if (['login', 'join', 'recover'].includes(path)) return <Signing lang={lang} />
    const section = path.split('/')[0]
    if (commissionPath(path))
      return (
        <Shell c={{ lang, l }} active={section === 'provider' ? 'provider' : 'schedule'}>
          <Commissions path={path} lang={lang} />
        </Shell>
      )
    if (workPath(path))
      return (
        <Shell c={{ lang, l }} active={section}>
          <Work path={path} lang={lang} />
        </Shell>
      )
    const titles: Record<string, string> = {
      passport: t.passport,
      business: l('business'),
      notifications: l('notifications'),
      settings: l('settings'),
      admin: l('admin'),
      billing: textFor(lang)('billing'),
      contact: textFor(lang)('contact'),
    }
    const home = !titles[section]
    return (
      <Shell c={{ lang, l }} active={home ? 'dashboard' : section}>
        <DeskHead title={titles[section] ?? <i className="boneTitle" />} section={home ? 'dashboard' : section} />
        <Bones shape={home ? 'desk' : ['passport', 'settings'].includes(section) ? 'form' : 'panels'} lang={lang} />
      </Shell>
    )
  }
  function content() {
    if (legal)
      return (
        <section className="panel narrow">
          <DeskHead title={(path === 'legal/terms' ? t.terms : t.privacy) + ' · dev-1'} section="legal" />
          <p>{path === 'legal/terms' ? l('termsBody') : l('retention')}</p>
          <p>{path === 'legal/terms' ? t.safeBody : t.shareTips}</p>
          <div className="row"><a href="/help">{t.help} →</a><a href="/safety">{t.safety} →</a><a href="/legal/fees">{t.fees} →</a></div>
        </section>
      )
    if (!config)
      return (
        <section className="panel narrow">
          <h1>{t.sign}</h1>
          <p>{l('off')}</p>
          <a href="/work">{t.browse} →</a>
        </section>
      )
    const loading = view === 'loading' || !client
    if (loading && message)
      return (
        <div className="panel narrow">
          <DeskHead title={t.account} section="legal" />
          <p>{t.guestAccess}</p>
          <div className="row">
            <a href="/login">{t.sign}</a>
            <a href="/recover">{l('recover')}</a>
            <a href="/work">{t.work} →</a>
          </div>
        </div>
      )
    if (loading && path === 'auth/callback') return <Signing lang={lang} />
    if (loading && path === 'p/view')
      return (
        <div className="narrow panel">
          <DeskHead title={t.passport} section="legal" />
          <Bones shape="form" lang={lang} />
        </div>
      )
    if (view === 'share')
      return (
        <div className="narrow panel">
          <DeskHead title={t.passport} section="legal" />
          {profile ? <PassportCard profile={profile} lang={lang} /> : <><p className="note" role="alert">{l('expired')}</p><a href="/help">{t.help} →</a></>}
        </div>
      )
    // Public pages draw their real frame while the session is checked, and keep it once the visitor turns out to be a guest.
    const guest = view === 'guest' ? client : undefined
    if ((guest || loading) && /^(services|freelance|projects)(\/|$)/.test(path) && commissionPath(path))
      return <Commissions client={guest} path={path} lang={lang} signed={false} />
    if ((guest || loading) && (path === 'work' || path.startsWith('work/')))
      return <Work client={guest} path={path} lang={lang} />
    if (loading)
      return (
        <>
          <div className="forGuest">
            <div className="access">
              <Welcome lang={lang} mode={path === 'join' || path === 'recover' ? path : 'login'} />
              <section className="panel">
                <Bones shape="access" lang={lang} />
              </section>
            </div>
          </div>
          <div className="forMember">{member()}</div>
        </>
      )
    if (view === 'guest') return <Access {...auth} client={client} config={config} />
    if (view === 'recover') return <Password {...auth} client={client} />
    if (!w) return null
    return <Account c={{ client, lang, l, run, save, w }} path={path} invite={invite} />
  }
  if (config && ['guest', 'loading'].includes(view) && !message && (path === 'hire' || path === 'careers')) {
    const label = words(lang)
    const steps =
      path === 'hire'
        ? ['team', 'post', 'applications', 'interview', 'hire']
        : ['passport', 'saved', 'applications', 'schedule', 'proof']
    const guide = (
      <Handbook
        scene={path}
        lang={lang}
        development
        action={
          <>
            <a href={'/login?next=/' + path} className="btn">
              {t.sign} →
            </a>
            <ol className="steps">
              {steps.map((item) => (
                <li key={item}>{label(item)}</li>
              ))}
            </ol>
          </>
        }
      />
    )
    return (
      <>
        <div className={view === 'loading' ? 'forGuest' : undefined}>{guide}</div>
        {view === 'loading' && (
          <div className="identity waiting forMember">
            <div className="wrap">{member()}</div>
          </div>
        )}
      </>
    )
  }
  return (
    <div className={view === 'loading' ? 'identity waiting' : 'identity'}>
      <div className="wrap">
        {alert}
        <fieldset disabled={working}>{content()}</fieldset>
        <p className="devNote">{l('dev')}</p>
      </div>
    </div>
  )
}

function Account({ c, path, invite }: { c: Controls; path: string; invite: string }) {
  const { w, lang, client, l, save } = c,
    t = copy[lang],
    a = w.account
  const section = path.split('/')[0]
  if (a.restricted || a.closure)
    return (
      <section className="panel narrow">
        <h1>{a.closure ? l('closed') : l('denied')}</h1>
        <p>{l('retention')}</p>
        <Export {...c} />
        {!a.closure && <button onClick={() => save('withdraw')}>{l('withdraw')}</button>}
        <Logout {...c} />
      </section>
    )
  if (!a.eligible)
    return (
      <>
        <Consent {...c} />
        <p className="devNote">
          <Logout {...c} />
        </p>
      </>
    )
  const commissions = <Commissions key={a.id} client={client} lang={lang} path={path} />
  // Browsing gets the full width. Everything that belongs to the account keeps its menu alongside.
  if (['services', 'freelance', 'projects'].includes(section)) return commissions
  if (section === 'work') return <Work key={a.id} account={c} client={client} lang={lang} path={path} />
  if (commissionPath(path))
    return (
      <Shell c={c} active={section === 'provider' ? 'provider' : 'schedule'}>
        {commissions}
      </Shell>
    )
  if (workPath(path))
    return (
      <Shell c={c} active={section}>
        <Work key={a.id} account={c} client={client} lang={lang} path={path} />
        {['inbox', 'schedule'].includes(path) && commissions}
      </Shell>
    )
  const pages = ['dashboard', 'passport', 'business', 'contact', 'billing', 'notifications', 'settings', 'admin'] as const
  const active = pages.find((k) => k === section) ?? 'dashboard'
  const title =
    active === 'passport'
      ? t.passport
      : active === 'billing' || active === 'contact'
        ? textFor(lang)(active)
        : active === 'dashboard' && a.profile.name
          ? a.profile.name
          : l(active)
  const filled = fields.filter((k) => a.profile[k]).length
  return (
    <Shell c={c} active={active}>
        <DeskHead title={title} section={active} pill={l(a.active_role)} />
        {active === 'dashboard' && (
          <>
            <nav className="shortcuts" aria-label={l('activity')}>
              {(
                [
                  ['/work', Search, t.work],
                  ['/applications', FileCheck2, words(lang)('applications')],
                  ['/schedule', CalendarDays, words(lang)('schedule')],
                  ['/saved', Bookmark, words(lang)('saved')],
                ] as const
              ).map(([href, Icon, label]) => (
                <a key={href} href={href}>
                  <Icon size={24} />
                  <span>{label}</span>
                </a>
              ))}
            </nav>
            <section className="panel">
              <h2>{l('onboarding')}</h2>
              <label>
                {t.passport} · {filled}/{fields.length}
                <progress max={fields.length} value={filled} />
              </label>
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
              <div className="vacant"><p>{t.updates}</p><a href="/work">{t.browse} →</a></div>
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
    </Shell>
  )
}

import { useState } from 'react'
import { ArrowRight, KeyRound } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { copy, languages, type Locale } from '@/i18n'
import { returnPath } from '@/domain/identity'
import { call, callback, checked, saveFile, type Client, type Controls, type Run } from './client'
import { translate } from './copy'
import { DeskHead } from './shell'
import { Silk } from '@/components/silk'

type AuthProps = { client: Client; lang: Locale; run: Run; path: string; next: string }
export function Access({ client, lang, run, path, next }: AuthProps) {
  const t = copy[lang],
    l = translate(lang),
    auth = client.auth
  const mode = path === 'recover' || path === 'join' ? path : 'login'
  const [sent, setSent] = useState(false)
  const suffix = '?next=' + encodeURIComponent(next)
  return (
    <div className="access">
      <section className="welcome">
        <Silk scene="sign" />
        <h1>{l(mode)}</h1>
        <p>{l('intro')}</p>
        <strong>
          {t.city} · {t.free}
        </strong>
      </section>
      <section className="panel">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget),
              email = String(data.get('email')).trim(),
              password = String(data.get('password'))
            void run(async () => {
              if (mode === 'login') {
                checked(await auth.signInWithPassword({ email, password }))
                location.replace(returnPath(next))
              } else {
                localStorage.setItem('skilleria-next', returnPath(next))
                localStorage.setItem('skilleria-mode', mode)
                if (mode === 'join')
                  checked(await auth.signUp({ email, password, options: { emailRedirectTo: callback() } }))
                else checked(await auth.resetPasswordForEmail(email, { redirectTo: callback() }))
                setSent(true)
              }
            })
          }}
        >
          <label>
            {l('email')}
            <input name="email" type="email" autoComplete="email" required maxLength={245} />
          </label>
          {mode !== 'recover' && (
            <label>
              {mode === 'join' ? l('newPassword') : l('password')}
              <input
                name="password"
                type="password"
                minLength={mode === 'join' ? 10 : 1}
                maxLength={128}
                autoComplete={mode === 'join' ? 'new-password' : 'current-password'}
                required
              />
            </label>
          )}
          <button className="btn">
            {mode === 'login' ? t.sign : mode === 'join' ? l('join') : l('verify')}
            <ArrowRight size={18} />
          </button>
          {sent && (
            <p className="note" role="status">
              {l('sent')}
            </p>
          )}
        </form>
        <div className="row">
          {mode !== 'login' && <a href={'/login' + suffix}>{t.sign}</a>}
          {mode !== 'join' && <a href={'/join' + suffix}>{l('join')}</a>}
          {mode !== 'recover' && <a href={'/recover' + suffix}>{l('recover')}</a>}
        </div>
      </section>
    </div>
  )
}

export function Password({ client, lang, run }: Pick<AuthProps, 'client' | 'lang' | 'run'>) {
  const l = translate(lang)
  return (
    <section className="panel">
      <DeskHead title={l('recover')} section="legal" />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const password = String(new FormData(e.currentTarget).get('password'))
          void run(async () => {
            checked(await client.auth.updateUser({ password }))
            checked(await client.auth.signOut({ scope: 'others' }))
            sessionStorage.removeItem('skilleria-recover')
            location.replace('/settings')
          })
        }}
      >
        <label>
          {l('newPassword')}
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
        </label>
        <button className="btn">{l('save')}</button>
      </form>
    </section>
  )
}

export function Consent({ lang, l, save }: Controls) {
  return (
    <section className="panel narrow">
      <DeskHead title={l('onboarding')} section="legal" />
      <p>{l('intro')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save('consent', { eligible: true, terms: 'dev-1', privacy: 'dev-1' })
        }}
      >
        <label>
          <input required type="checkbox" />
          {l('adult')}
        </label>
        <details>
          <summary>{copy[lang].terms} · dev-1</summary>
          <p>{l('termsBody')}</p>
        </details>
        <label>
          <input required type="checkbox" />
          {l('termsOk')}
        </label>
        <details>
          <summary>{copy[lang].privacy} · dev-1</summary>
          <p>{l('retention')}</p>
        </details>
        <label>
          <input required type="checkbox" />
          {l('notice')}
        </label>
        <button className="btn">
          {l('onboarding')}
          <ArrowRight size={18} />
        </button>
      </form>
    </section>
  )
}

export function Authenticator({ client, l, run }: Controls) {
  const [factor, setFactor] = useState<{ id: string; uri?: string }>()
  const mfa = client.auth.mfa
  return (
    <section className="panel">
      <h2>
        <KeyRound size={21} />
        {l('mfa')}
      </h2>
      {!factor ? (
        <button
          onClick={() =>
            run(async () => {
              const list = checked(await mfa.listFactors()).data!
              if (list.totp[0]) setFactor({ id: list.totp[0].id })
              else {
                for (const f of list.all)
                  if (f.factor_type === 'totp' && f.status === 'unverified')
                    checked(await mfa.unenroll({ factorId: f.id }))
                const entry = checked(await mfa.enroll({ factorType: 'totp', issuer: 'Skilleria' })).data!
                setFactor({ id: entry.id, uri: entry.totp.uri })
              }
            })
          }
        >
          {l('setup')} / {l('check')}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const code = String(new FormData(e.currentTarget).get('code'))
            void run(async () => {
              checked(await mfa.challengeAndVerify({ factorId: factor.id, code }))
              location.reload()
            })
          }}
        >
          {factor.uri && <QRCodeSVG title={l('mfa')} size={200} value={factor.uri} marginSize={4} />}
          <label>
            {l('code')}
            <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required />
          </label>
          <button className="btn">{l('check')}</button>
        </form>
      )}
    </section>
  )
}
export function Export({ client, l, run }: Controls) {
  return (
    <button onClick={() => run(async () => saveFile(await call(client, 'export')))}>{l('download')}</button>
  )
}
export function Settings(props: Controls) {
  const {
    client,
    lang,
    l,
    w: { account: a },
    save,
    run,
  } = props
  return (
    <>
      <section className="panel">
        <h2>{l('preferences')}</h2>
        <form
          key={a.version}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget),
              locale = String(f.get('locale'))
            void save(
              'preferences',
              { locale, updates: f.has('updates'), marketing: f.has('marketing') },
              undefined,
              () => {
                if (locale !== lang) location.assign('/settings?lang=' + locale)
              },
            )
          }}
        >
          <label>
            {copy[lang].language}
            <select name="locale" defaultValue={lang}>
              {Object.entries(languages).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input name="updates" type="checkbox" defaultChecked={a.updates} />
            {l('updates')}
          </label>
          <label>
            <input name="marketing" type="checkbox" defaultChecked={a.marketing} />
            {l('marketing')}
          </label>
          <button className="btn">{l('save')}</button>
        </form>
        <button onClick={() => save('withdraw')}>{l('withdraw')}</button>
      </section>
      <section className="panel">
        <h2>{l('security')}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const email = String(new FormData(e.currentTarget).get('email')).trim()
            void run(async () => {
              localStorage.setItem('skilleria-mode', 'contact')
              localStorage.setItem('skilleria-next', '/settings')
              checked(await client.auth.updateUser({ email }, { emailRedirectTo: callback() }))
              return l('sent')
            })
          }}
        >
          <label>
            {l('email')}
            <input name="email" required type="email" autoComplete="email" />
          </label>
          <button className="btn">{l('contact')}</button>
        </form>
        <button
          onClick={() =>
            run(async () => {
              checked(await client.auth.signOut({ scope: 'others' }))
              return l('saved')
            })
          }
        >
          {l('others')}
        </button>
      </section>
      <Authenticator {...props} />
      <section className="panel">
        <h2>{copy[lang].privacy}</h2>
        <p>{l('retention')}</p>
        <Export {...props} />
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void save('close', { confirm: true })
          }}
        >
          <label>
            <input type="checkbox" required />
            {l('confirm')}
          </label>
          <button className="danger">{l('closure')}</button>
        </form>
      </section>
    </>
  )
}

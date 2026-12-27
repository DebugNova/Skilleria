import { useState } from 'react'
import { FileText, Printer, Eye, ShieldCheck } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { areas, date } from '@/domain/catalog'
import { fields, validateText, type Profile, type Team } from '@/domain/identity'
import { copy, type Locale } from '@/i18n'
import { call, secret, type Controls } from './client'
import { translate } from './copy'

export function LinkResult({ url, lang }: { url: string; lang: Locale }) {
  const l = translate(lang)
  return (
    <div className="result">
      <label>
        {l('copyLink')}
        <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      </label>
      <QRCodeSVG value={url} title={l('share')} marginSize={4} size={180} />
    </div>
  )
}
export function Documents({ controls: c, team }: { controls: Controls; team?: Team }) {
  const { w, l, save, client, run, lang } = c
  const [doc, setDoc] = useState<{ id: string; body: string }>()
  const list = w.files.filter((f) => f.team === (team?.id ?? null))
  const canAdd =
    !team || (team.owner && ['draft', 'changes', 'rejected', 'revoked', 'expired'].includes(team.state))
  const type = team ? 'evidence' : 'resume'
  return (
    <section className="panel">
      <h2>
        <FileText size={22} />
        {l(type)}
      </h2>
      {canAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget,
              file = new FormData(form).get('file')
            void (async () => {
              try {
                if (
                  !(file instanceof File) ||
                  file.size > 65536 ||
                  !file.name.toLowerCase().endsWith('.txt') ||
                  file.type !== 'text/plain'
                )
                  throw Error('INVALID')
                const body = validateText(
                  new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()),
                )
                await save(type, { body, mime: file.type }, team, () => form.reset())
              } catch {
                void run(async () => {
                  throw Error('INVALID')
                })
              }
            })()
          }}
        >
          <label>
            {l('files')}
            <input type="file" name="file" accept=".txt,text/plain" required />
          </label>
          <button className="btn">{l('upload')}</button>
        </form>
      )}
      {list.length === 0 && <p>{copy[lang].documentHint}</p>}
      {list.map((f) => (
        <div className="entry" key={f.id}>
          <time>{date(f.created, lang)}</time>
          <div className="row">
            <button
              onClick={() =>
                run(async () => {
                  const data = (await call(client, 'read', { id: f.id, request: crypto.randomUUID() })) as {
                    body: string
                  }
                  setDoc({ id: f.id, body: data.body })
                })
              }
            >
              {l('read')}
            </button>
            {!team && (
              <button className="danger" onClick={() => save('discard', { id: f.id })}>
                {l('discard')}
              </button>
            )}
          </div>
          {doc?.id === f.id && (
            <div>
              <pre>{doc.body}</pre>
              <button onClick={() => setDoc(undefined)}>{copy[lang].close}</button>
            </div>
          )}
        </div>
      ))}
    </section>
  )
}

export function PassportCard({ profile, lang }: { profile: Profile; lang: Locale }) {
  const l = translate(lang),
    t = copy[lang]
  return (
    <article className="panel passportCard">
      <h2>{t.passport}</h2>
      <p>{l('claims')}</p>
      <dl>
        {fields.map((key) =>
          profile[key] ? (
            <div key={key}>
              <dt>{key === 'locality' ? t.locality : l(key)}</dt>
              <dd>{key === 'locality' ? t[profile[key] as (typeof areas)[number]] : profile[key]}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {!Object.values(profile).some(Boolean) && <p>{t.passInfo}</p>}
    </article>
  )
}

export function ProfileForm({ lang, w, l, save }: Controls) {
  const t = copy[lang],
    a = w.account
  function field(key: (typeof fields)[number]) {
    const label = key === 'locality' ? t.locality : l(key)
    return (
      <div key={key} className="profileField">
        <label>
          {label}
          {key === 'locality' ? (
            <select name={key} defaultValue={a.profile.locality ?? ''}>
              <option value="">—</option>
              {areas.map((x) => (
                <option key={x} value={x}>
                  {t[x]}
                </option>
              ))}
            </select>
          ) : ['experience', 'portfolio', 'references'].includes(key) ? (
            <textarea maxLength={500} name={key} defaultValue={a.profile[key]} />
          ) : (
            <input name={key} maxLength={key === 'name' ? 80 : 500} defaultValue={a.profile[key]} />
          )}
        </label>
        <label>
          <input
            type="checkbox"
            name="visible"
            value={key}
            defaultChecked={a.visible.includes(key)}
            aria-label={l('share') + ' ' + label}
          />
          {l('share')}
        </label>
      </div>
    )
  }
  return (
    <section className="panel">
      <h2>{t.passport}</h2>
      <p>{l('private')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          void save('profile', {
            profile: Object.fromEntries(fields.map((k) => [k, String(f.get(k)).trim()])),
            visible: f.getAll('visible').map(String),
          })
        }}
      >
        {fields.slice(0, 5).map(field)}
        <details>
          <summary>{l('history')}</summary>
          {fields.slice(5).map(field)}
        </details>
        <button className="btn">{l('save')}</button>
      </form>
    </section>
  )
}

export function Passport(props: Controls) {
  const { w, lang, l, save } = props
  const [url, setUrl] = useState('')
  return (
    <>
      <ProfileForm {...props} />
      <section className="panel">
        <h2>
          <Eye size={22} />
          {l('previewAs')}
        </h2>
        <PassportCard lang={lang} profile={w.preview} />
        <div className="printOnly">
          <PassportCard lang={lang} profile={w.account.profile} />
        </div>
        <button onClick={() => window.print()}>
          <Printer size={18} />
          {l('print')}
        </button>
      </section>
      <section className="panel">
        <h2>
          <ShieldCheck size={22} />
          {l('share')}
        </h2>
        {Object.keys(w.preview).length ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const key = secret()
              void save(
                'share',
                { days: Number(new FormData(e.currentTarget).get('days')), secret: key },
                undefined,
                () => setUrl(location.origin + '/p/view#' + key),
              )
            }}
          >
            <label>
              {l('days')}
              <select name="days" defaultValue="7">
                {[1, 7, 30].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <button className="btn">{l('linkCreate')}</button>
          </form>
        ) : (
          <p>{l('private')}</p>
        )}
        {url && <LinkResult url={url} lang={lang} />}
        {w.shares.map((s) => (
          <div className="entry row" key={s.id}>
            {date(s.expires, lang)} IST
            <button onClick={() => save('revoke', { id: s.id }, undefined, () => setUrl(''))}>
              {l('revoke')}
            </button>
          </div>
        ))}
      </section>
      <Documents controls={props} />
    </>
  )
}

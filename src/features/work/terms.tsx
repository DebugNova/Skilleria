import { useState, type ReactNode } from 'react'
import { areas, money, date } from '@/domain/catalog'
import {
  fields,
  kinds,
  common,
  hours,
  instant,
  type Terms,
  type Listing,
  type Workspace,
} from '@/domain/work'
import { type Data, type Controls, type Client } from '../identity/client'
import type { Locale } from '@/i18n'
import { words } from './copy'
import { homeCopy, type HomeKey } from '../home/copy'
import { Blade } from '@/components/brand'
import { plain, sample } from './card'
export type Context = {
  lang: Locale
  l: ReturnType<typeof words>
  account?: Controls
  now: number
  client: Client
  w: Workspace
  send: (cmd: string, data: Data, done?: () => void) => void
}
export const keyOf = (j: Listing) => ({ job: j.id, version: j.version })
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form)) as Record<string, string>
}
const dateFields = ['start', 'end', 'deadline', 'cutoff', 'payDate', 'from', 'to', 'meeting']
const prices = ['pay', 'maxPay']
const numbers = ['break', 'seats', 'weeks', 'minutes']
export function Field({
  c,
  k,
  v,
  kind,
  filter = false,
}: {
  c: Context
  k: string
  v?: string | number
  kind?: string
  filter?: boolean
}) {
  const l = c.l
  const options: Record<string, readonly string[]> = {
    area: areas,
    experience: ['entry', 'experienced'],
    remote: ['no', 'yes'],
    urgent: ['no', 'yes'],
    kind: kinds,
    duration: ['short', 'long'],
    unit:
      kind === 'full-time'
        ? ['month']
        : [
            'hour',
            'shift',
            ...(!kind || kind === 'part-time' ? ['month'] : []),
            ...(!kind || kind === 'contract' ? ['contract'] : []),
          ],
  }
  const type = dateFields.includes(k)
    ? 'datetime-local'
    : ['day', 'skip', 'lastDay'].includes(k)
      ? 'date'
      : numbers.includes(k) || prices.includes(k)
        ? 'number'
        : 'text'
  const props = {
    name: k,
    required: !filter && k !== 'skip',
    defaultValue: prices.includes(k) && v ? Number(v) / 100 : v,
  }
  return (
    <label>
      {l(k)}
      {options[k] ? (
        <select {...props}>
          {filter && <option value="">{k === 'area' ? l('anywhere') : '—'}</option>}
          {options[k].map((x) => (
            <option key={x} value={x}>
              {l(x)}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          type={type}
          maxLength={k === 'q' ? 80 : 500}
          step={prices.includes(k) ? '0.01' : undefined}
          min={type !== 'number' ? undefined : prices.includes(k) ? 0.01 : k === 'break' ? 0 : 1}
          max={k === 'weeks' ? 26 : k === 'seats' ? 100 : k === 'minutes' ? 1440 : undefined}
          pattern={k === 'days' ? '[1-7]{1,7}' : k === 'pin' ? '[0-9]{8}' : undefined}
        />
      )}
    </label>
  )
}
// The same order everywhere: what the job is, then the answers people look for first.
const sections: [HomeKey, string[]][] = [
  ['gWork', ['kind', 'title', 'duties', 'scope', 'seats', 'responsible', 'supervisor']],
  ['gPay', ['pay', 'maxPay', 'unit', 'cycle', 'payDate', 'benefits']],
  ['gTime', ['start', 'end', 'days', 'weeks', 'skip', 'break', 'lastDay']],
  ['gPlace', ['area', 'workplace', 'remote', 'travel']],
  ['gNeed', ['eligibility', 'experience', 'certificate', 'safety', 'probation']],
  ['gRules', ['deadline', 'cutoff', 'cancellation', 'urgent']],
]
export function TermsView({ d, c, known: type = String(d.kind) }: { d: Terms; c: Context; known?: string }) {
  const { l, lang } = c
  function show(k: string) {
    const v = d[k]
    if (dateFields.includes(k)) return date(new Date(instant(v)).toISOString(), lang)
    if (prices.includes(k)) return money(Number(v), lang)
    return ['area', 'kind', 'experience', 'urgent', 'unit', 'remote'].includes(k) ? l(String(v)) : String(v)
  }
  const known = new Set(['kind', ...common, ...fields[type]])
  const h = homeCopy(lang)
  return (
    <div className="termsView">
      {sections.map(([name, keys]) => {
        const rows = keys.filter((k) => known.has(k) && d[k] !== undefined && d[k] !== '')
        return (
          !!rows.length && (
            <section key={name}>
              <h3>{h(name)}</h3>
              <dl>
                {rows.map((k) => (
                  <div key={k}>
                    <dt>{l(k)}</dt>
                    <dd>{show(k)}</dd>
                  </div>
                ))}
                {name === 'gTime' && type === 'part-time' && (
                  <div>
                    <dt>{l('weekly')}</dt>
                    <dd>{Number((hours(d) * String(d.days).length).toFixed(2))}</dd>
                  </div>
                )}
                {name === 'gTime' && type === 'full-time' && (
                  <div>
                    <dt>{l('schedule')}</dt>
                    <dd>{l('weekday')}</dd>
                  </div>
                )}
              </dl>
            </section>
          )
        )
      })}
    </div>
  )
}
export function Summary({ j, c }: { j: Listing; c: Context }) {
  const d = j.terms,
    { lang, l } = c
  return (
    <div className={'jobHead kind-' + d.kind}>
      <div className="row">
        <span className="jobKind">
          <Blade />
          {l(String(d.kind))} · {l(String(d.area))}
        </span>
        <strong>
          {money(Number(d.pay), lang)}
          {d.maxPay ? ' – ' + money(Number(d.maxPay), lang) : ''} / {l(String(d.unit))}
        </strong>
      </div>
      <h3>{d.title}</h3>
      <p className="jobBy">
        {plain(j.label)}
        {sample(j.label) && <i>{homeCopy(lang)('sample')}</i>}
      </p>
      <p>
        {date(new Date(instant(d.start)).toISOString(), lang)} IST · {l('remaining')} {j.remaining}
      </p>
      {d.urgent === 'yes' && (
        <strong className="urgent">
          {l('urgent')} · {l('deadline')} {date(new Date(instant(d.deadline)).toISOString(), lang)}
        </strong>
      )}
    </div>
  )
}
export function Action({
  c,
  cmd,
  data,
  children,
  reason = false,
  primary = false,
  done,
}: {
  c: Context
  cmd: string
  data: Data
  children?: ReactNode
  reason?: boolean
  primary?: boolean
  done?: () => void
}) {
  const { l, send } = c
  if (!reason && !children)
    return (
      <button className={primary ? 'btn' : ''} onClick={() => send(cmd, data, done)}>
        {l(cmd)}
      </button>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const f = e.currentTarget
        send(cmd, { ...data, ...values(f) }, () => {
          f.reset()
          done?.()
        })
      }}
    >
      {children}
      {reason && (
        <label>
          {cmd === 'message' ? l('message') : l('reason')}
          <input name="note" maxLength={500} required />
        </label>
      )}
      <button className={primary ? 'btn' : ''}>{l(cmd)}</button>
    </form>
  )
}
export function Editor({ c, j, offer, initial }: { c: Context; j?: Listing; offer?: Data; initial?: Terms }) {
  const { l, account, send } = c
  const d = initial ?? j?.terms
  const [kind, setKind] = useState(String(d?.kind ?? 'gig'))
  const cmd = offer ? 'offer' : j ? 'edit' : 'draft'
  const keys = offer
    ? ['pay', 'start', 'end', ...(kind === 'part-time' ? ['skip'] : [])]
    : [...common, ...fields[kind]]
  return (
    <details className="entry">
      <summary>{l(j ? cmd : 'post')}</summary>
      <p>{l('guide')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const f = e.currentTarget
          const { team, ...rest } = values(f)
          const terms: Terms = { ...(offer ? d : {}), ...rest, kind }
          for (const k of prices) if (rest[k]) terms[k] = Math.round(Number(rest[k]) * 100)
          if (!terms.skip) delete terms.skip
          send(cmd, { ...(offer ?? (j ? keyOf(j) : { team })), terms }, () => {
            f.closest('details')?.removeAttribute('open')
            if (!j) {
              f.reset()
              setKind('gig')
            }
          })
        }}
      >
        {!j && (
          <label>
            {l('team')}
            <select name="team" required>
              {account?.w.teams
                .filter((t) => t.state === 'approved')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
            </select>
          </label>
        )}
        {!offer && (
          <label>
            {l('kind')}
            <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
              {kinds.map((k) => (
                <option value={k} key={k}>
                  {l(k)}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === 'full-time' && <p>{l('weekday')}</p>}
        <div className="jobGrid">
          {keys.map((k) => (
            <Field c={c} k={k} kind={kind} key={k === 'unit' ? kind : k} v={d?.[k]} />
          ))}
        </div>
        <button className="btn">{l(cmd)}</button>
      </form>
    </details>
  )
}

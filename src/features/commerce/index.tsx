/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation clears private views. */
import { useEffect, useRef, useState } from 'react'
import { ShieldAlert, ReceiptText, MessagesSquare, Star, ClipboardList } from 'lucide-react'
import { date, money } from '@/domain/catalog'
import { paise } from '@/domain/commissions'
import { copy } from '@/i18n'
import type { Controls, Data, Client } from '../identity/client'
import { textFor } from './copy'
import { Bones } from '@/components/bones'

type Item = { id: string; state: string }
type Ticket = Item & {
  version: number
  urgent: boolean
  due: string
  created: string
  reason?: string
  kind: string
  mine: boolean
  owner: boolean
  canClaim: boolean
  review?: string
  issue?: string
  appealed: boolean
  subject?: string
  evidence?: string
  history?: { date: string; action: string; note: string }[]
}
type Order = Item & {
  terms: { title: string; version: string }
  amount: number
  created: string
  paid?: string
  transfer: string
  sent: number
  returned: number
  held: boolean
  matched?: boolean
  participant: boolean
  payer: boolean
}
type Desk = {
  finance: boolean
  price: { price: number; version: string }
  plans: {
    team: string
    title: string
    state: string
    through?: string
    seats: number
    listings: number
    renew: boolean
  }[]
  projects: { project: string; title: string; amount: number }[]
  orders: Order[]
  outcomes: { record?: string; project?: string; title: string }[]
  ratings: { stars: number; count: number }[]
  reviews: {
    id: string
    mine: boolean
    title: string
    body: string
    stars: number
    reply?: string
    removed: boolean
  }[]
  cases: Ticket[]
  stats: Record<string, number> & { categories: Record<string, boolean> }
  users: { id: string; restricted: boolean }[]
  approvals: (Item & {
    action: string
    purchase?: string
    target?: string
    mine: boolean
    reason: string
    decision?: string
    amount?: number
  })[]
  exceptions?: { id: string; order: string; date: string }[]
}
async function rpc(client: Client, cmd = 'load', payload: Data = {}) {
  const { data, error } = await client
    .rpc('commerce_v1', { cmd, payload })
    .abortSignal(AbortSignal.timeout(14000))
  if (error) throw Error(error.code === 'P0001' ? error.message : 'NETWORK')
  return data as unknown as Desk
}
export function Commerce({ c, path }: { c: Controls; path: string }) {
  const { client, lang, l, run, w } = c
  const t = textFor(lang),
    admin = path === 'admin',
    inr = (n: number) => money(n, lang),
    time = (s: string) => date(s, lang) + ' IST'
  const [data, setData] = useState<Desk>()
  const [failed, setFailed] = useState(false)
  const pending = useRef({ body: '', id: '' }),
    sequence = useRef(0),
    working = useRef(false)
  const loadDesk = () => rpc(client, 'load', { view: path })
  useEffect(() => {
    let stopped = false
    async function reload() {
      if (document.hidden || working.current) return
      const id = ++sequence.current
      try {
        const d = await rpc(client, 'load', { view: path })
        if (!stopped && sequence.current === id) {
          setData(d)
          setFailed(false)
        }
      } catch {
        if (!stopped && sequence.current === id) {
          setData(undefined)
          setFailed(true)
        }
      }
    }
    const initial = setTimeout(reload, 0)
    const timer = setInterval(reload, 30000)
    document.addEventListener('visibilitychange', reload)
    window.addEventListener('online', reload)
    return () => {
      stopped = true
      clearInterval(timer)
      clearTimeout(initial)
      document.removeEventListener('visibilitychange', reload)
      window.removeEventListener('online', reload)
    }
  }, [client, path])
  if (failed)
    return (
      <p role="alert">
        {l('failure')} <button onClick={() => location.reload()}>{l('retry')}</button>
      </p>
    )
  if (!data) return <Bones shape="panels" lang={lang} />
  const { price, plans, projects, orders, ratings, outcomes, reviews, cases, stats } = data
  function action(cmd: string, args: Data = {}, primary = false) {
    const note = !['order', 'cancelPlan', 'cancelOrder'].includes(cmd)
    const form = (
      <form
        data-command={cmd}
        onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget,
            f = new FormData(form)
          void run(async () => {
            const input: Data = { ...args, ...(Object.fromEntries(f.entries()) as Record<string, string>) }
            if (cmd === 'refund') input.amount = paise(String(f.get('amount')))
            const body = JSON.stringify([cmd, input])
            if (pending.current.body !== body) pending.current = { body, id: crypto.randomUUID() }
            working.current = true
            sequence.current++
            try {
              await rpc(client, cmd, { ...input, request: pending.current.id })
              setData(await loadDesk())
              form.reset()
              pending.current = { body: '', id: '' }
              return l('saved')
            } finally {
              working.current = false
            }
          })
        }}
      >
        {cmd === 'report' && !args.kind && (
          <label>
            {t('kind')}
            <select name="kind" required defaultValue="">
              <option value="">—</option>
              {['wage', 'unsafe', 'abuse', 'harassment', 'refund', 'support'].map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </select>
          </label>
        )}
        {cmd === 'rate' && (
          <label>
            {t('stars')}
            <select name="stars" required defaultValue="">
              <option value="">—</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} ★
                </option>
              ))}
            </select>
          </label>
        )}
        {cmd === 'refund' && (
          <label>
            {t(cmd)} · INR
            <input required name="amount" inputMode="decimal" />
          </label>
        )}
        {note && (
          <label>
            {t('note')}
            <textarea required name="note" maxLength={500} />
          </label>
        )}
        {cmd === 'order' && (
          <label>
            <input type="checkbox" required />
            {t('consent')}
          </label>
        )}
        <button className={note || cmd === 'order' ? 'btn' : 'danger'}>{t(cmd)}</button>
      </form>
    )
    return primary || !note ? (
      form
    ) : (
      <details>
        <summary>{t(cmd)}</summary>
        {form}
      </details>
    )
  }
  const order = (expected: number, subject: Data) =>
    action('order', { price: price.version, consent: true, expected, ...subject })
  const invoices = path !== 'contact' && (
    <section className="panel">
      <h2>
        <ReceiptText />
        {t('orders')}
      </h2>
      {!orders.length && <p>{copy[lang].orderHint}</p>}
      {orders.map((o) => (
        <details key={o.id} className="entry">
          <summary>
            {o.terms.title} · {inr(o.amount)} · {t(o.state)} {o.held && t('held')}
          </summary>
          <small>
            {o.terms.version} · {o.id}
          </small>
          <time>{time(o.created)}</time>
          <p>{t('fees')}</p>
          {o.paid && (
            <>
              <strong>
                {t('receipt')} · {time(o.paid)} · {inr(o.amount)}
              </strong>
              <p>
                {t('returned')} · {inr(o.returned)}
              </p>
              {o.transfer !== 'none' && (
                <p>
                  {t('transfer')} · {t(o.transfer)} · {inr(o.sent)}
                </p>
              )}
              {o.matched != null && <p>{t(o.matched ? 'matched' : 'held')}</p>}
            </>
          )}
          {o.payer && o.state === 'pending' && action('cancelOrder', { id: o.id })}
          {o.paid && o.participant && !admin && action('report', { kind: 'refund', id: o.id })}
          {admin &&
            data.finance &&
            o.paid &&
            !o.held &&
            o.amount > o.sent + o.returned &&
            action('refund', { id: o.id })}
        </details>
      ))}
    </section>
  )
  if (path === 'billing')
    return (
      <div className="commerce">
        <section className="panel priceCard">
          <span className="pill">{price.version}</span>
          <h2>{t('plan')}</h2>
          <strong className="price">{inr(price.price)}</strong>
          <p>{t('trial')}</p>
          <p>{t('rules')}</p>
          <small>{t('fees')}</small>
          {!plans.length && <a href="/business">{l('business')} →</a>}
          {plans.map((p) => (
            <div className="entry" key={p.team}>
              <strong>
                {p.title} · {t(p.state)}
              </strong>
              <p>
                {t('seats')} · {p.seats} &nbsp; {t('listings')} · {p.listings}
              </p>
              {p.through && <time>{time(p.through)}</time>}
              {p.renew && order(price.price, { team: p.team })}
              {['active', 'grace'].includes(p.state) && action('cancelPlan', { team: p.team })}
            </div>
          ))}
        </section>
        {projects.map((p) => (
          <section className="panel" key={p.project}>
            <h2>{p.title}</h2>
            <p>
              {t('basis')} · <strong>{inr(p.amount)}</strong>
            </p>
            <small>
              {price.version} · {t('fees')}
            </small>
            {order(p.amount, { project: p.project })}
          </section>
        ))}
        {invoices}
        <a href="/contact">{t('contact')} →</a>
      </div>
    )

  const queue = cases.filter((x) => (admin ? !x.mine : x.mine))
  const tickets = (
    <section className="panel">
      <h2>
        <ClipboardList />
        {t('cases')} · {queue.length}
      </h2>
      {queue.map((x) => {
        const args = { id: x.id, version: x.version }
        const actions = admin
          ? x.canClaim
            ? ['claim']
            : x.owner
              ? x.state === 'decided'
                ? ['closeCase']
                : x.state === 'assigned' && (!x.issue || x.appealed)
                  ? [...(x.review ? ['remove', 'retain'] : ['decide']), ...(!x.urgent ? ['escalate'] : [])]
                  : []
              : []
          : ['closed', 'decided'].includes(x.state)
            ? x.appealed
              ? []
              : ['appeal']
            : ['attach']
        return (
          <article className="entry" key={x.id}>
            <div className="row">
              <strong>
                {x.urgent && t('urgent') + ' · '}
                {t(x.kind)}
              </strong>
              <span className="pill">{t(x.state)}</span>
            </div>
            <small>
              {time(x.created)} · {x.id}
            </small>
            {admin && (
              <time>
                {t('due')} · {time(x.due)}
              </time>
            )}
            {x.issue && admin && (
              <small>
                {t('work')} · {x.issue}
              </small>
            )}
            {x.subject && (
              <p>
                {t('review')} · {x.subject}
              </p>
            )}
            {x.reason && <p>{x.reason === 'chargeback' ? t(x.reason) : x.reason}</p>}
            {x.evidence && <p>{x.evidence}</p>}
            {x.history?.length ? (
              <ol className="caseTrail">
                {x.history.map((h, i) => (
                  <li key={i}>
                    <strong>{t(h.action)}</strong>
                    <time>{time(h.date)}</time>
                    <p>{h.note}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            {actions.map((cmd) => (
              <div key={cmd}>{action(cmd, args)}</div>
            ))}
          </article>
        )
      })}
    </section>
  )
  if (admin)
    return stats ? (
      <div className="commerce">
        <section className="panel">
          <h2>{t('operations')}</h2>
          <dl className="figures">
            {['open', 'urgent', 'overdue', 'users', 'teams', 'listings'].map((k) => (
              <div key={k}>
                <dt>{t(k)}</dt>
                <dd>{stats[k]}</dd>
              </div>
            ))}
          </dl>
          <details>
            <summary>{t('categories')}</summary>
            {Object.entries(stats.categories).map(([k, v]) => (
              <p key={k}>
                {copy[lang][k as keyof typeof copy.en]} · {t(v ? 'open' : 'closed')}
              </p>
            ))}
          </details>
          <details>
            <summary>{t('users')}</summary>
            {data.users?.map((u) => (
              <div className="entry" key={u.id}>
                <small>{u.id}</small>
                {action(u.restricted ? 'restore' : 'suspend', { id: u.id })}
              </div>
            ))}
          </details>
        </section>
        {tickets}
        <section className="panel">
          <h2>{t('approvals')}</h2>
          {!data.approvals.length && <p>{copy[lang].queueClear}</p>}
          {data.approvals.map((d) => (
            <div key={d.id} className="entry">
              <strong>
                {t(d.action)} · {t(d.state)} {d.amount && inr(d.amount)}
              </strong>
              <small>{d.purchase || d.target}</small>
              <p>{d.reason}</p>
              <p>{d.decision}</p>
              {w.authority === 'lead' && !d.mine && d.state === 'pending' && (
                <>
                  {action('approve', { id: d.id })}
                  {action('decline', { id: d.id })}
                </>
              )}
            </div>
          ))}
        </section>
        {data.finance && (
          <>
            {invoices}
            <section className="panel">
              <h2>{t('errors')}</h2>
              {data.exceptions?.map((e) => (
                <div className="entry" key={e.id}>
                  <time>{time(e.date)}</time>
                  <p>{e.order}</p>
                  <small>{e.id}</small>
                </div>
              ))}
            </section>
          </>
        )}
      </div>
    ) : null
  return (
    <div className="commerce">
      <section className="panel">
        <h2>
          <MessagesSquare />
          {t('report')}
        </h2>
        <p className="safetyCall">
          <ShieldAlert size={19} /> {t('danger')}
        </p>
        <p>{t('guide')}</p>
        <small>{t('privacy')}</small>
        {action('report', {}, true)}
      </section>
      {tickets}
      <section className="panel">
        <h2>
          <Star />
          {t('ratings')}
        </h2>
        <dl className="figures ratings">
          {[5, 4, 3, 2, 1].map((n) => (
            <div key={n}>
              <dt>{n} ★</dt>
              <dd>{ratings.find((r) => r.stars === n)?.count ?? 0}</dd>
            </div>
          ))}
        </dl>
        {reviews.map((r) => (
          <article className="entry" key={r.id}>
            <small>{t(r.mine ? 'mine' : 'received')}</small>
            <strong>
              {r.title} · {r.stars} ★ {r.removed && t('removed')}
            </strong>
            <p>{r.body}</p>
            {r.reply && (
              <p>
                {t('reply')} · {r.reply}
              </p>
            )}
            {!r.mine && !r.reply && !r.removed && action('reply', { id: r.id })}
            {!cases.some((x) => x.review === r.id) && action('challenge', { id: r.id })}
          </article>
        ))}
      </section>
      <section className="panel">
        <h2>{t('outcomes')}</h2>
        {!outcomes.length && <p>{copy[lang].reviewHint}</p>}
        {outcomes.map((x) => (
          <div key={x.project || x.record} className="entry">
            <strong>{x.title}</strong>
            {action('rate', { id: (x.record || x.project)! })}
          </div>
        ))}
      </section>
      <a href="/settings">{t('settings')} →</a>
    </div>
  )
}

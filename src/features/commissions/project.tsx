import { useState } from 'react'
import { date, money } from '@/domain/catalog'
import { payments, slot, type Project, type Post, type Bid, type Listing } from '@/domain/commissions'
import { instant } from '@/domain/work'
import { Action, Details, format, Preview, projectKey, rpc, type Context } from './forms'
export function Requests({
  c,
  selected,
  area,
  done,
}: {
  c: Context
  selected: Listing[]
  area: string
  done?: () => void
}) {
  const common =
    selected[0].terms.areas?.filter((a) => selected.every((s) => s.terms.areas?.includes(a))) ?? []
  if (!common.length || selected.some((x) => x.terms.category !== selected[0].terms.category))
    return <p role="alert">{c.l('scheduleHint')}</p>
  return (
    <div className="entry">
      <strong>{selected.map((s) => s.terms.title).join(' · ')}</strong>
      <p>{c.l('scheduleHint')}</p>
      <Action
        key={selected.map((x) => x.id).join()}
        c={c}
        cmd="requestQuotes"
        data={{ services: selected.map(({ id, version }) => ({ id, version })) }}
        fields="title category area scope start end expires address"
        initial={{ area: common.includes(area) ? area : common[0], category: selected[0].terms.category }}
        consent
        done={done}
      />
    </div>
  )
}

function Thread({ c, j, b }: { c: Context; j: Project; b: Bid }) {
  const { l } = c
  const [earlier, set] = useState<Post[]>([])
  const [end, finish] = useState(false)
  // A long reconnect can replace an entire page. Restart at the live cursor instead of joining disjoint pages.
  const adjacent = earlier.some((m) => m.id === b.messages[0]?.id)
  const messages = adjacent
    ? [...new Map([...earlier, ...b.messages].map((m) => [m.id, m])).values()]
    : b.messages
  const data = projectKey(j, b)
  return (
    <details className="entry">
      <summary>
        {l('inbox')} · {l('unread')} {b.unread}
      </summary>
      {messages.length >= 20 && !(end && adjacent) && (
        <button
          onClick={async () => {
            try {
              const batch = await rpc<Post[]>(c.client, 'older', { bid: b.id, before: messages[0].id })
              set([...batch, ...messages])
              finish(batch.length < 20)
            } catch {
              set([])
              c.fail('DENIED')
            }
          }}
        >
          {l('older')}
        </button>
      )}
      {messages.map((m) => (
        <div className={m.mine ? 'bubble own' : 'bubble'} key={m.id}>
          <small>
            {m.mine ? l('mine') : j.mine ? b.label : l(j.local ? 'customer' : 'client')} ·{' '}
            {date(m.created, c.lang)} IST
          </small>
          <p>{m.body}</p>
          {m.attachment && <Preview c={c} id={m.attachment} />}
        </div>
      ))}
      {b.unread > 0 && <Action c={c} cmd="readPosts" data={{ ...data, through: b.messages.at(-1)!.id }} />}
      <Action c={c} cmd="post" data={{ project: j.id, bid: b.id }} fields="note" consent />
      {['block', ...(!j.winner && j.mine ? ['removeBid'] : [])].map((cmd) => (
        <details key={cmd}>
          <summary>{l(cmd)}</summary>
          <Action c={c} cmd={cmd} fields="note" data={data} />
        </details>
      ))}
    </details>
  )
}
export function Proposal({ c, j, b }: { c: Context; j: Listing; b?: Bid }) {
  const t = b?.offers.at(-1)
  const local = !!b?.service
  const label = local ? 'quote' : 'proposal'
  return (
    <details className="entry">
      <summary>{c.l(label)}</summary>
      <p>{c.l('disabled')}</p>
      <Action
        c={c}
        data={{ project: j.id, version: j.version, ...(b ? { bid: b.id, bidVersion: b.version } : {}) }}
        cmd="bid"
        label={label}
        fields={
          local
            ? 'scope exclusions start end expires base visit materials'
            : (b ? '' : 'label ') + 'scope exclusions portfolio availability expires total'
        }
        plan={!local}
        consent
        initial={
          t ??
          (local
            ? { start: j.terms.start, end: j.terms.end, scope: j.terms.scope, visit: 0, materials: 0 }
            : {})
        }
      />
    </details>
  )
}
function Offer({ c, j, b }: { c: Context; j: Project; b: Bid }) {
  const { l } = c
  const data = projectKey(j, b)
  const t = b.offers.at(-1)
  const expired = t && instant(String(t.expires)) <= c.now
  return (
    <section className="panel">
      <div className="row">
        <h3>{b.label}</h3>
        <span className="pill">
          {l(
            j.winner === b.id
              ? 'accepted'
              : b.closed
                ? 'closed'
                : expired
                  ? 'expired'
                  : b.shortlisted
                    ? 'shortlisted'
                    : j.state,
          )}
        </span>
      </div>
      {t && (
        <>
          <strong>
            {money(+t.total, c.lang)} · {l('version')} {b.offers.length}
          </strong>
          <Details c={c} d={t} />
          {b.offers.slice(0, -1).map((o, i) => (
            <details key={i}>
              <summary>
                {l('version')} {i + 1}
              </summary>
              <Details c={c} d={o} />
            </details>
          ))}
        </>
      )}
      {!b.closed &&
        j.state === 'open' &&
        (j.mine ? (
          t &&
          !expired && (
            <>
              {!j.local && !b.shortlisted && <Action c={c} cmd="shortlistBid" data={data} />}
              <Action key={b.version} c={c} cmd="award" data={data} consent />
            </>
          )
        ) : (
          <>
            <Proposal c={c} j={j} b={b} />
            <details>
              <summary>{l('refuse')}</summary>
              <Action c={c} cmd="refuse" data={data} fields="note" />
            </details>
          </>
        ))}
      {!b.closed && <Thread c={c} j={j} b={b} />}
      <details>
        <summary>{l('reportTask')}</summary>
        <Action c={c} cmd="reportTask" data={data} fields="note" />
      </details>
    </section>
  )
}
function Steps({ c, j, enabled }: { c: Context; j: Project; enabled: boolean }) {
  const { l } = c
  return j.steps.map((m) => {
    const data = { ...projectKey(j), step: m.id }
    return (
      <section className="panel" key={m.id}>
        <div className="row">
          <h3>
            {m.seq}. {String(m.terms.title)}
          </h3>
          <span className="pill">{l(m.state)}</span>
        </div>
        <p>
          {format(c, 'rate', m.terms.rate)} · {format(c, 'due', m.terms.due)} · {l('limit')} {m.revisions}/
          {String(m.terms.limit)}
        </p>
        {m.reason && <p>{m.reason}</p>}
        {m.files.map((f, n) => (
          <div key={f.id} className="row">
            <span>
              {l('version')} {n + 1} · {date(f.created, c.lang)} IST
            </span>
            <Preview c={c} id={f.id} />
          </div>
        ))}
        {enabled && !j.pending && (
          <>
            {!j.mine && m.state === 'agreed' && <Action c={c} cmd="beginStep" data={data} />}
            {!j.mine && ['started', 'revision'].includes(m.state) && (
              <Action c={c} cmd="submitStep" data={data} consent />
            )}
            {j.mine && m.state === 'submitted' && (
              <>
                <Action key={m.files.length} c={c} cmd="approveStep" data={data} consent />
                {m.revisions < +m.terms.limit && <Action c={c} cmd="revise" data={data} fields="note" />}
              </>
            )}
            {['started', 'revision', 'submitted'].includes(m.state) && (
              <details>
                <summary>{l('disputeStep')}</summary>
                <Action c={c} cmd="disputeStep" fields="note" data={data} />
              </details>
            )}
          </>
        )}
      </section>
    )
  })
}
export function Workspace({ c, j, services }: { c: Context; j: Project; services: Listing[] }) {
  const { l } = c
  const data = projectKey(j),
    winner = j.bids.find((b) => b.id === j.winner),
    enabled = winner && !winner.closed
  const repeat = services.find((s) => s.id === winner?.service)
  const summary = j.summary && payments.review(j.summary)
  const action = (cmd: string, fields = '', consent = false) => (
    <Action key={cmd + j.version} c={c} cmd={cmd} fields={fields} data={data} consent={consent} />
  )
  const reason = (cmd: string) => (
    <details key={cmd}>
      <summary>{l(cmd)}</summary>
      {action(cmd, 'note')}
    </details>
  )
  return (
    <>
      <section className="panel">
        <div className="row">
          <h2>{j.terms.title}</h2>
          <span className="pill">{l(j.state)}</span>
        </div>
        {summary && (
          <>
            <div className="row">
              <strong>
                {winner?.label} · {l('version')} {summary.revision}
              </strong>
              <strong>{money(summary.total, c.lang)}</strong>
            </div>
            {j.local && (
              <p>
                {format(c, 'start', slot(j).start)} – {format(c, 'end', slot(j).end)}
              </p>
            )}
            <p>{l('disabled')}</p>
          </>
        )}
        {j.address && (
          <p>
            {l('address')} · {j.address}
          </p>
        )}
        {j.evidence && <p>{j.evidence}</p>}
        {j.reason && <p>{j.reason}</p>}
        {j.photo && (!winner || enabled || j.mine) && <Preview c={c} id={j.photo} />}
        <details open={!j.winner}>
          <summary>{l('scope')}</summary>
          <Details c={c} d={j.terms} />
        </details>
        {j.state === 'draft' && action('submitBrief')}
        {!!j.changes.length && (
          <details>
            <summary>{l('changes')}</summary>
            {j.changes.map((t, i) => (
              <Details key={i} c={c} d={t} />
            ))}
          </details>
        )}
        {enabled && (
          <>
            {j.state === 'reserved' && !j.mine && action('confirmBooking')}
            {j.state === 'scheduled' && action('remind')}
            {j.pending && ['scheduled', 'arrived', 'active'].includes(j.state) ? (
              <div className="entry">
                <Details c={c} d={j.pending} />
                {j.mine !== j.pending.buyer && action('agree', '', true)}
                {action('declineChange')}
              </div>
            ) : (
              <>
                {j.state === 'scheduled' && (
                  <>
                    <p>{l('arrivalRule')}</p>
                    {!j.mine && c.now >= instant(String(slot(j).start)) - 1800000 && action('arrive')}
                    <details>
                      <summary>{l('move')}</summary>
                      {action('move', 'start end', true)}
                    </details>
                    {c.now >= instant(String(slot(j).start)) + 900000 && (
                      <details>
                        <summary>{l('noShow')}</summary>
                        {action('absent', 'note')}
                      </details>
                    )}
                  </>
                )}
                {['scheduled', 'arrived'].includes(j.state) && (
                  <details>
                    <summary>{l('extra')}</summary>
                    {action('extra', 'note amount', true)}
                  </details>
                )}
                {j.state === 'arrived' && !j.mine && action('deliver', 'note', true)}
                {j.state === 'delivered' && j.mine && action('finish', '', true)}
                {j.state === 'active' && (
                  <details>
                    <summary>{l('amend')}</summary>
                    {action('amend', 'note', true)}
                  </details>
                )}
              </>
            )}
          </>
        )}
        {j.winner &&
          ['reserved', 'scheduled', 'arrived', 'delivered', 'complete', 'absent', 'active'].includes(
            j.state,
          ) &&
          reason('complaint')}
        {(j.mine || winner) &&
          ['draft', 'pending', 'open', 'reserved', 'scheduled', 'active'].includes(j.state) &&
          reason('cancelProject')}
        {j.mine && repeat && ['complete', 'cancelled', 'absent'].includes(j.state) && (
          <details>
            <summary>{l('repeat')}</summary>
            <Requests c={c} selected={[repeat]} area={String(j.terms.area)} />
          </details>
        )}
      </section>
      <Steps c={c} j={j} enabled={!!enabled && j.state === 'active'} />
      {!!j.bids.length && <h2>{l(j.local ? 'quotes' : 'proposals')}</h2>}
      <div className="comparisons">
        {j.bids
          .toSorted((a, b) => Number(b.id === j.winner) - Number(a.id === j.winner))
          .map((b) => (
            <Offer key={b.id} c={c} j={j} b={b} />
          ))}
      </div>
      <details className="panel">
        <summary>{l('timeline')}</summary>
        {j.history.map((h, n) => (
          <div key={n} className="entry">
            <time>{date(h.at, c.lang)} IST</time>
            {l(h.action)} {h.step && ' · ' + j.steps.find((m) => m.id === h.step)?.seq}{' '}
            {h.note && ' · ' + h.note}
            {h.detail && <Details c={c} d={h.detail} />}
          </div>
        ))}
      </details>
    </>
  )
}

import { useState } from 'react'
import { date } from '@/domain/catalog'
import { type App, type Shift, type Event, type Proof } from '@/domain/work'
import { Action, Editor, Field, Summary, TermsView, type Context } from './terms'
export function RecordCard({ c, r }: { c: Context; r: Proof }) {
  return (
    <div className="result">
      <strong>
        {r.title} · {r.label}
      </strong>
      <p>
        {c.l(r.outcome)} · {date(r.issued, c.lang)} IST
      </p>
    </div>
  )
}
export function Timeline({ events, c }: { events: Event[]; c: Context }) {
  const { l, lang } = c
  return (
    <details className="entry">
      <summary>
        {l('timeline')} ({events.length})
      </summary>
      <ol>
        {events.map((e, n) => (
          <li className="entry" key={n}>
            <time>{date(e.at, lang)} IST</time>
            <strong>
              {e.cmd === 'resolve' ? l('resolve') : l(e.worker ? 'candidate' : 'employer') + ' · ' + l(e.cmd)}
            </strong>
            {e.after && ' → ' + l(e.after)}
            {e.detail && <p>{e.detail}</p>}
          </li>
        ))}
      </ol>
    </details>
  )
}
function Attendance({ a, s, c }: { a: App; s: Shift; c: Context }) {
  const { l, send, lang } = c
  const [code, setCode] = useState('')
  const data = { app: a.id, job: a.job, version: a.version, shift: s.id }
  const action = (cmd: string, reason = false) => <Action {...{ cmd, reason, data, c }} />
  const active = ['confirmed', 'present', 'out', 'correction'].includes(s.state)
  return (
    <div className="entry">
      <div className="row">
        <strong>
          {date(s.start, lang)} – {date(s.end, lang)} IST
        </strong>
        <span className="pill">{l(s.state)}</span>
      </div>
      {s.arrived && (
        <time>
          {date(s.arrived, lang)} {s.departed && ' – ' + date(s.departed, lang)} IST
        </time>
      )}
      {s.minutes && (
        <p>
          {l('minutes')} · {s.minutes} · {l('candidate')} {l(s.worker_ok ? 'yes' : 'no')} · {l('employer')}{' '}
          {l(s.team_ok ? 'yes' : 'no')}
        </p>
      )}
      {s.state === 'confirmed' && c.now < Date.parse(s.start) - 1800000 && <p>{l('codeWindow')}</p>}
      {s.state === 'confirmed' &&
        (!a.mine || c.now < Date.parse(s.end)) &&
        c.now >= Date.parse(s.start) - 1800000 &&
        (a.mine ? (
          <Action c={c} data={data} cmd="in">
            <Field c={c} k="pin" />
          </Action>
        ) : (
          <>
            {c.now < Date.parse(s.end) && (
              <button
                onClick={() => {
                  const pin = String((crypto.getRandomValues(new Uint32Array(1))[0] % 90000000) + 10000000)
                  send('code', { ...data, pin }, () => setCode(pin))
                }}
              >
                {l('code')}
              </button>
            )}
            {code && c.now < Date.parse(s.until_at) && <output className="result">{code}</output>}
            <details>
              <summary>{l('noShow')}</summary>
              {action('noShow', true)}
            </details>
          </>
        ))}
      {s.state === 'present' && a.mine && action('out')}
      {active && Date.parse(s.start) <= c.now && (
        <details>
          <summary>{l('correct')}</summary>
          <Action c={c} cmd="correct" reason data={data}>
            <Field c={c} k="minutes" v={s.minutes ?? undefined} />
          </Action>
        </details>
      )}
      {['out', 'correction'].includes(s.state) && !(a.mine ? s.worker_ok : s.team_ok) && action('confirm')}
      {s.wage && (
        <div className="result">
          <strong>{l(s.wage === 'paid' ? 'reported' : s.wage)}</strong>
          <p>{l('wage')}</p>
          {s.wage === 'due' && !a.mine && action('paid')}
          {s.wage === 'paid' && a.mine && action('acknowledge')}
          {a.mine && ['due', 'paid'].includes(s.wage) && (
            <details>
              <summary>{l('dispute')}</summary>
              {action('dispute', true)}
            </details>
          )}
        </div>
      )}
    </div>
  )
}
export function Application({ a, c }: { a: App; c: Context }) {
  const { l, lang } = c
  const data = { app: a.id, job: a.job, version: a.version }
  const action = (cmd: string, reason = false) => <Action {...{ cmd, reason, data, c }} />
  const explain = (cmd: string) => (
    <details>
      <summary>{l(cmd)}</summary>
      {action(cmd, true)}
    </details>
  )
  const final = ['cancelled', 'withdrawn', 'rejected', 'declined', 'hired', 'complete'].includes(a.state)
  const accepted = a.state === 'accepted',
    latest = a.offers.at(-1)
  const decision =
    !final && (a.state === 'offered' || (accepted && JSON.stringify(latest) !== JSON.stringify(a.agreed)))
  const hiring = ['open', 'filled'].includes(a.listing.state)
  return (
    <article className="panel">
      <div className="row">
        <strong>
          {l('candidate')} · {a.candidate}
        </strong>
        <span className="pill">{l(a.state)}</span>
      </div>
      <Summary j={a.listing} c={c} />
      <details>
        <summary>
          {l('terms')} · {l(a.listing.state)}
        </summary>
        <TermsView d={a.applied} c={c} />
      </details>
      {a.qualification && (
        <p>
          {l('certificate')} · {a.qualification}
        </p>
      )}
      {a.cv && (
        <details>
          <summary>CV</summary>
          <pre>{a.cv}</pre>
        </details>
      )}
      {a.proof && <RecordCard c={c} r={a.proof} />}
      {a.portfolio && <p>{a.portfolio}</p>}
      {a.meeting && (
        <p>
          {l('interview')} · {date(a.meeting, lang)} IST
        </p>
      )}
      {a.mine && hiring && a.state === 'interview' && (
        <div className="row">
          {action('interviewYes')}
          {action('interviewNo')}
        </div>
      )}
      {a.offers.map((d, n) => (
        <details key={n} open={decision && n === a.offers.length - 1} className="entry">
          <summary>
            {l('version')} {n + 1}
          </summary>
          <TermsView c={c} d={d} />
        </details>
      ))}
      {a.agreed && (
        <details className="entry">
          <summary>{l('agreed')}</summary>
          <TermsView c={c} d={a.agreed} />
        </details>
      )}
      {a.mine && decision && hiring && (
        <div className="result">
          <p>{l('wage')}</p>
          <Action key={a.offers.length} c={c} cmd="acceptOffer" primary data={{ ...data, consent: true }}>
            <label>
              <input required type="checkbox" />
              {l('consent')}
            </label>
          </Action>
          {action('decline')}
        </div>
      )}
      {!a.mine && !final && (
        <>
          {hiring && !accepted && !a.blocked && (
            <>
              <div className="row">
                {action('shortlist')}
                {action('reserve')}
              </div>
              <Action c={c} data={data} cmd="interview">
                <Field k="meeting" c={c} />
              </Action>
            </>
          )}
          {hiring && !a.blocked && (
            <Editor key={a.offers.length} c={c} j={a.listing} offer={data} initial={latest} />
          )}
          {accepted && a.agreed?.kind === 'full-time' && action('hire')}
          {!a.blocked && ['offered', 'interview', 'accepted'].includes(a.state) && action('remind')}
        </>
      )}
      {a.shifts.map((s) => (
        <Attendance key={s.id} {...{ a, s, c }} />
      ))}
      <Timeline c={c} events={a.events} />
      <div className="entry">
        {a.blocked ? (
          <p>{l('blocked')}</p>
        ) : (
          <>
            {a.events
              .filter((e) => e.cmd === 'message')
              .map((e, n) => (
                <p className="result" key={n}>
                  <strong>{l(e.worker ? 'candidate' : 'employer')}</strong> · {e.detail}
                </p>
              ))}
            {(!final || ['complete', 'hired'].includes(a.state)) && action('message', true)}
            {action('block')}
          </>
        )}
      </div>
      {explain('reportWork')}
      {!final && explain(a.mine ? 'withdrawApp' : accepted ? 'release' : 'reject')}
    </article>
  )
}

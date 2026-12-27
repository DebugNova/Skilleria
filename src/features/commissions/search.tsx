/* eslint-disable @next/next/no-html-link-for-pages -- Discard private views */
import { useState } from 'react'
import { copy } from '@/i18n'
import { useSearchParams } from 'next/navigation'
import { CalendarDays, MapPin, Search, ClipboardList } from 'lucide-react'
import { date, money } from '@/domain/catalog'
import type { Board, Desk, Listing } from '@/domain/commissions'
import { Action, Details, Field, format, type Context } from './forms'
import { Proposal, Requests } from './project'

export function Browse({
  c,
  board,
  w,
  local,
  signed,
  id,
}: {
  c: Context
  board: Board
  w: Desk
  local: boolean
  signed: boolean
  id?: string
}) {
  const { l } = c
  const params = useSearchParams()
  const area = params.get('area') || '',
    query = params.get('q') || '',
    category = params.get('category') || ''
  const [ids, setIds] = useState<string[]>([])
  const selected = board.services.filter((x) => ids.includes(x.id))
  const matches = (local ? board.services : board.briefs).filter((x) => {
    const d = x.terms
    if (id) return id === x.id
    return (
      (!local || ((!area || d.areas?.includes(area)) && (!category || category === d.category))) &&
      [d.title, d.skills, d.scope, l(String(d.category))]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim())
    )
  })
  return (
    <>
      {!id && (
        <section className="panel">
          <h2>
            <Search size={22} />
            {l(local ? 'browseServices' : 'browseProjects')}
          </h2>
          <form className="jobGrid" action={local ? '/services' : '/freelance'}>
            <label>
              {l('skill')}
              <input name="q" maxLength={80} defaultValue={query} />
            </label>
            {local && (
              <>
                <Field c={c} k="category" value={category} filter />
                <Field c={c} k="area" value={area} filter />
              </>
            )}
            {params.get('lang') && <input type="hidden" name="lang" value={params.get('lang')!} />}
            <button className="btn">{l('search')}</button>
          </form>
          {local && <p>{l('scheduleHint')}</p>}
          {signed && !local && (
            <details>
              <summary>
                <ClipboardList size={18} />
                {l('brief')}
              </summary>
              <Action
                c={c}
                cmd="brief"
                fields="title scope skills budget expires deadline ownership confidentiality"
              />
            </details>
          )}
          {signed && local && <a href="/provider">{l('offerService')} →</a>}
          {!signed && (
            <a
              href={
                '/login?next=' +
                encodeURIComponent((local ? '/services' : '/freelance') + '?' + params.toString())
              }
            >
              {l('sign')} →
            </a>
          )}
        </section>
      )}
      {matches.length === 0 && (
          <div className="panel vacant">
          <h2>{l(query || area || category ? 'noMatch' : 'emptyOther')}</h2>
            <p>{copy[c.lang][query || area || category || id ? 'widen' : local ? 'emptyServices' : 'emptyProjects']}</p>
            {query || area || category || id ? <a href={local ? '/services' : '/freelance'}>{l('clear')}</a> : <a href="/help">{copy[c.lang].help} →</a>}
        </div>
      )}
      <div className="comparisons">
        {matches.map((x) => {
          const d = x.terms
          const existing = !local && w.projects.some((j) => j.id === x.id)
          const mine = local && w.services.some((s) => s.id === x.id && s.mine)
          const path = (local ? '/services/' : '/projects/') + x.id
          return (
            <article key={x.id} className="panel">
              <div className="row">
                <span className="pill">{local ? l(String(d.category)) : String(d.skills)}</span>
                <strong>{money(Number(local ? d.rate : d.budget), c.lang)}</strong>
              </div>
              <h3>
                <a href={path}>{d.title}</a>
              </h3>
              {local ? (
                <>
                  <p>
                    <MapPin size={16} /> {d.areas?.map(l).join(' · ')} · {String(d.basis)}
                  </p>
                  <p>
                    {l('approved')} · {date(x.valid!, c.lang)} IST
                  </p>
                </>
              ) : (
                <p>{String(d.scope)}</p>
              )}
              <p>
                <CalendarDays size={16} />{' '}
                {format(c, local ? 'start' : 'deadline', local ? d.start : d.deadline)}
                {local && ' – ' + format(c, 'end', d.end)}
              </p>
              <details open={!!id}>
                <summary>{l('scope')}</summary>
                <Details c={c} d={d} />
              </details>
              {!signed ? (
                <a href={'/login?next=' + path}>{l('sign')} →</a>
              ) : local ? (
                mine ? (
                  <a href="/provider">{l('provider')}</a>
                ) : (
                  <label>
                    <input
                      type="checkbox"
                      checked={ids.includes(x.id)}
                      disabled={!ids.includes(x.id) && ids.length >= 5}
                      onChange={(e) =>
                        setIds(e.target.checked ? [...ids, x.id] : ids.filter((s) => s !== x.id))
                      }
                    />
                    {l('compare')}
                  </label>
                )
              ) : existing ? (
                <a href={'/contracts/' + x.id}>{l('workHistory')} →</a>
              ) : (
                <>
                  <Proposal c={c} j={x} />
                  <details>
                    <summary>{l('reportTask')}</summary>
                    <Action c={c} cmd="reportTask" fields="note" data={{ project: x.id }} />
                  </details>
                </>
              )}
            </article>
          )
        })}
      </div>
      {signed && local && !!selected.length && (
        <section className="panel">
          <h2>{l('requestQuotes')}</h2>
          <Requests c={c} selected={selected} area={area} done={() => setIds([])} />
        </section>
      )}
    </>
  )
}
export function Provider({ c, w }: { c: Context; w: Desk }) {
  return (
    <section className="panel">
      <details>
        <summary>{c.l('offerService')}</summary>
        <Action
          c={c}
          cmd="offerService"
          fields="title category basis rate credential start end pause resume buffer areas"
        />
      </details>
      {w.services
        .filter((s) => s.mine)
        .map((s) => (
          <div key={s.id} className="entry">
            <div className="row">
              <strong>{s.terms.title}</strong>
              <span className="pill">{c.l(s.state === 'approved' && !s.listed ? 'expired' : s.state)}</span>
            </div>
            <Details c={c} d={s.terms} />
            {s.reason && <p>{s.reason}</p>}
            {s.listed && <Action c={c} cmd="pauseService" data={{ service: s.id, version: s.version }} />}
          </div>
        ))}
    </section>
  )
}
export function Review({ c, w }: { c: Context; w: Desk }) {
  const check = (s: Listing, service: boolean) => (
    <div className="entry" key={s.id}>
      <Details c={c} d={s.terms} />
      {'credential' in s && <p>{String(s.credential)}</p>}
      {['state' in s && s.state === 'approved' ? '' : service ? 'approveService' : 'publishBrief', 'prohibit']
        .filter(Boolean)
        .map((cmd) => (
          <details key={cmd}>
            <summary>{c.l(cmd)}</summary>
            <Action
              c={c}
              cmd={cmd}
              data={{ [service ? 'service' : 'project']: s.id, version: s.version }}
              fields="note"
            />
          </details>
        ))}
    </div>
  )
  return (
    <section className="panel">
      <h2>{c.l('reviewDesk')}</h2>
      {w.services.filter((s) => !s.mine).map((s) => check(s, true))}
      {w.review.map((s) => check(s, false))}
      {w.issues.map((i, n) => (
        <div className="entry" key={n}>
          <strong>
            {c.l(i.kind)} · {i.id.slice(0, 8)}
          </strong>
          <p>{i.note}</p>
        </div>
      ))}
    </section>
  )
}

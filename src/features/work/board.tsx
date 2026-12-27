import { useState } from 'react'
import { kinds, localTime, instant, searchFrom, type Found, type Listing, type Search } from '@/domain/work'
import { JobRow, day, hour, pay, plain, sample } from './card'
import { copy } from '@/i18n'
import { Strip } from '@/components/strip'
import { Blade } from '@/components/brand'
import { Silk } from '@/components/silk'
import { homeCopy } from '../home/copy'
import { date } from '@/domain/catalog'
import { Action, Editor, Field, Summary, TermsView, keyOf, values, type Context } from './terms'
import { RecordCard, Timeline } from './application'
/* eslint-disable @next/next/no-html-link-for-pages -- Full navigations discard private views. */
import { Documents } from '../identity/passport'
import { ArrowLeft, BriefcaseBusiness, BookOpen, UsersRound } from 'lucide-react'

function Vacancy({ j, c }: { j: Listing; c: Context }) {
  const { l, w, account, lang, send } = c
  const data = keyOf(j)
  const applied = w.apps.some((a) => a.job === j.id)
  const owned = w.jobs.some((a) => a.id === j.id)
  const url = '/work/' + j.id
  const h = homeCopy(lang),
    d = j.terms,
    t = copy[lang]
  return (
    <article className={'vacancy kind-' + d.kind}>
      <header>
        <Silk scene="strip" dye={d.kind as 'gig'} />
        <a href="/work">
          <ArrowLeft size={18} /> {t.moreJobs}
        </a>
        <p className="jobKind">
          <Blade />
          {l(String(d.kind))}
          {d.urgent === 'yes' && <em>{h('urgent')}</em>}
        </p>
        <h1>{d.title}</h1>
        <p className="jobBy">
          {plain(j.label)}
          {sample(j.label) && <i>{h('sample')}</i>}
        </p>
      </header>
      <div className="vacancyBody">
        <div>
          <TermsView d={{ ...d, title: '', kind: '', urgent: '' }} known={String(d.kind)} c={c} />
          <p className="hint">
            {l('posted')} {date(j.posted, lang)} IST · {l('checked')} {date(j.valid, lang)}
          </p>
          <p className="hint">{l('reserveInfo')}</p>
          {account && (
            <details>
              <summary>{l('reportWork')}</summary>
              <Action c={c} cmd="reportWork" data={data} reason />
            </details>
          )}
        </div>
        <div className="offer">
          <p className="jobPay">
            <b>{pay(d, lang)}</b>/ {l(String(d.unit))}
          </p>
          <dl>
            <div>
              <dt>{h('starts')}</dt>
              <dd>
                {day(d.start, lang)}, {hour(d.start, lang)}
              </dd>
            </div>
            <div>
              <dt>{t.locality}</dt>
              <dd>{l(String(d.area))}</dd>
            </div>
            <div>
              <dt>{h('by')}</dt>
              <dd>
                {day(d.deadline, lang)}, {hour(d.deadline, lang)}
              </dd>
            </div>
            <div>
              <dt>{l('seats')}</dt>
              <dd>
                {j.remaining} {h(j.remaining === 1 ? 'one' : 'left')}
              </dd>
            </div>
          </dl>
          {!account ? (
            <a className="btn" href={'/login?next=' + url}>
              {l('apply')}
            </a>
          ) : (
            <>
              {owned || applied ? (
                <a href={owned ? '/hire' : '/applications'}>{l('applications')} →</a>
              ) : (
                <form
                  className="result"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const v = values(e.currentTarget)
                    send('apply', {
                      ...data,
                      cv: v.cv || null,
                      proof: v.proof || null,
                      portfolio: v.portfolio ?? 'no',
                    })
                  }}
                >
                  {account.w.files.some((f) => !f.team) && (
                    <label>
                      {l('cv')}
                      <select name="cv">
                        <option value="">—</option>
                        {account.w.files
                          .filter((f) => !f.team)
                          .map((f) => (
                            <option key={f.id} value={f.id}>
                              {date(f.created, lang)} · {f.id.slice(0, 6)}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {w.records.some((r) => r.visible) && (
                    <label>
                      {l('proof')}
                      <select name="proof">
                        <option value="">—</option>
                        {w.records
                          .filter((r) => r.visible)
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.title} · {r.label}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {account.w.account.profile.portfolio && (
                    <label>
                      <input name="portfolio" type="checkbox" value="yes" />
                      {l('portfolio')} · {account.w.account.profile.portfolio}
                    </label>
                  )}
                  <button className="btn">{l('apply')}</button>
                </form>
              )}
            </>
          )}
          {account && <Action c={c} cmd={w.saved.includes(j.id) ? 'unfavourite' : 'favourite'} data={data} />}
          <p className="hint">{l('safeBody')}</p>
          {sample(j.label) && <p className="hint">{h('sampleNote')}</p>}
        </div>
      </div>
    </article>
  )
}
export function Board({
  c,
  board,
  path,
  more,
}: {
  c: Context
  board: Found
  path: string
  more: () => void
}) {
  const { l, w, account, lang } = c
  const [f] = useState<Search>(() => searchFrom(location.search))
  const id = path.split('/')[1],
    saved = path === 'saved'
  const jobs = board.items
  const link = (kind: string) => {
    const q: Search = { ...f, kind }
    if (kind === 'all') delete q.kind
    return '/work' + (Object.keys(q).length ? '?' + new URLSearchParams(q) : '')
  }
  return (
    <>
      {saved ? (
        <section className="panel">
          <h2>{l('saveSearch')}</h2>
          <p>{l('alerts')}</p>
          {w.prefs?.searches.map((filter, n) => (
            <div className="entry" key={n}>
              <a href={'/work?' + new URLSearchParams(filter)}>
                {Object.entries(filter)
                  .map(([k, v]) => (k === 'q' ? v : l(v)))
                  .join(' · ') || l('all')}
              </a>
              <Action cmd="removeSearch" data={{ filter }} c={c} />
            </div>
          ))}
        </section>
      ) : id ? null : (
        <>
          <section className="panel finder">
            <form action="/work">
              <div className="filterRow">
                {['q', 'area'].map((k) => (
                  <Field k={k} c={c} key={k} v={f[k]} filter />
                ))}
                <label>
                  {l('kind')}
                  <select name="kind" defaultValue={f.kind ?? 'all'}>
                    {['all', 'week', ...kinds].map((k) => (
                      <option key={k} value={k}>
                        {l(k)}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="btn">{l('search')}</button>
              </div>
              <details open={!!(f.unit || f.experience || f.day || f.duration || f.remote)}>
                <summary>{l('filter')}</summary>
                <div className="jobGrid">
                  {['unit', 'experience', 'day', 'duration', 'remote'].map((k) => (
                    <Field k={k} c={c} key={k} v={f[k]} filter />
                  ))}
                </div>
              </details>
            </form>
          </section>
          <Strip className="kindTabs" label={l('kind')}>
            {['all', 'week', ...kinds].map((k) => (
              <a
                key={k}
                className={'kind-' + k}
                href={link(k)}
                aria-current={(f.kind ?? 'all') === k ? 'page' : undefined}
              >
                {k !== 'all' && k !== 'week' && <Blade />}
                {l(k)}
              </a>
            ))}
          </Strip>
          <div className="found">
            <h2 aria-live="polite">
              {board.total} {l('openings')}
            </h2>
            <div className="row">
              {Object.keys(f).length > 0 && <a href="/work">{l('clear')}</a>}
              {account ? (
                <Action data={{ filter: f }} cmd="saveSearch" c={c} />
              ) : (
                <a href={'/login?next=' + encodeURIComponent('/work?' + new URLSearchParams(f))}>
                  {l('sign')} · {l('saveSearch')}
                </a>
              )}
            </div>
          </div>
        </>
      )}
      {!jobs.length && (
        <div className="panel vacant" role="status">
          {id && <h1>{l('unavailable')}</h1>}
          <h2 hidden={!!id}>
            {l(saved ? 'savedTitle' : Object.keys(f).length ? 'noMatch' : 'empty')}
          </h2>
          <p>{l(saved ? 'saveHint' : !id && !Object.keys(f).length ? 'emptyBody' : 'widen')}</p>
          {saved || id ? <a href="/work">{l('work')} →</a> : <a href="/careers">{l('passport')} →</a>}
        </div>
      )}
      {id ? (
        jobs.map((j) => <Vacancy c={c} key={j.id} j={j} />)
      ) : (
        <>
          {!!jobs.length && (
            <ul className="jobs">
              {jobs.map((j) => (
                <JobRow key={j.id} job={j} lang={lang} />
              ))}
            </ul>
          )}
          {board.next !== null && !saved && jobs.length < 48 && (
            <button className="btn more" onClick={more}>
              {l('more')}
            </button>
          )}
          {jobs.some((j) => sample(j.label)) && (
            <p className="sampleNote">{homeCopy(lang)('sampleNote')}</p>
          )}
        </>
      )}
    </>
  )
}

export function Careers({ c }: { c: Context }) {
  const { l, w, account } = c
  if (!account) return null
  return (
    <>
      <section className="panel">
        <h2>
          <BookOpen />
          {l('passport')}
        </h2>
        <p>{l('passBody')}</p>
        <div className="row">
          <a href="/passport">{l('passport')} →</a>
          <a href="/safety">{l('learning')} →</a>
          <a href="/help">{l('help')} →</a>
          <a href="/saved">
            {l('saved')} ({w.saved.length})
          </a>
        </div>
        <Documents controls={account} />
        <form
          className="entry"
          onSubmit={(e) => {
            e.preventDefault()
            const v = values(e.currentTarget)
            c.send('discover', { discover: !!v.discover, from: v.from || null, to: v.to || null })
          }}
        >
          <label>
            <input name="discover" type="checkbox" defaultChecked={w.prefs?.discover} />
            {l('discover')}
          </label>
          <div className="jobGrid">
            <Field k="from" c={c} filter v={localTime(w.prefs?.available_from ?? '')} />
            <Field k="to" c={c} filter v={localTime(w.prefs?.available_to ?? '')} />
          </div>
          <button className="btn">{account.l('save')}</button>
        </form>
      </section>
      <section className="panel">
        <h2>{l('proof')}</h2>
        {!w.records.length && <p>{l('proofBody')}</p>}
        {w.records.map((r) => (
          <div key={r.id}>
            <RecordCard r={r} c={c} />
            <Action cmd={r.visible ? 'hideProof' : 'showProof'} c={c} data={{ record: r.id }} />
          </div>
        ))}
      </section>
      <h2>{l('applications')}</h2>
    </>
  )
}
function Talent({ c }: { c: Context }) {
  const { l, account, w, lang } = c
  const [text, setText] = useState(''),
    [job, choose] = useState('')
  const target = w.jobs.find((x) => x.id === job)?.terms
  const teams = account?.w.teams.filter((t) => t.state === 'approved') ?? []
  const [team, select] = useState(teams[0]?.id)
  const [onlySaved, setOnly] = useState(false)
  const found = w.talent.filter(
    (p) =>
      (!onlySaved || p.teams.includes(team)) &&
      Object.values(p.profile).join(' ').toLowerCase().includes(text.toLowerCase()) &&
      (!target || (Date.parse(p.start) <= instant(target.start) && Date.parse(p.end) >= instant(target.end))),
  )
  return (
    <details className="panel">
      <summary>
        <UsersRound />
        {l('searchTalent')}
      </summary>
      <label>
        {l('team')}
        <select
          value={team}
          onChange={(e) => {
            select(e.target.value)
            choose('')
          }}
        >
          {teams.map((t) => (
            <option value={t.id} key={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {l('search')}
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label>
        {l('availability')}
        <select value={job} onChange={(e) => choose(e.target.value)}>
          <option value="">{l('all')}</option>
          {w.jobs
            .filter((j) => j.team === team)
            .map((j) => (
              <option value={j.id} key={j.id}>
                {j.terms.title}
              </option>
            ))}
        </select>
      </label>
      <label>
        <input type="checkbox" checked={onlySaved} onChange={(e) => setOnly(e.target.checked)} />
        {l('shortlisted')}
      </label>
      {!found.length && <p>{l('noMatch')}</p>}
      {found.map((p) => (
        <div key={p.id} className="entry">
          <strong>{Object.values(p.profile).join(' · ') || l('candidate')}</strong>
          <p>
            {date(p.start, lang)} – {date(p.end, lang)} IST
          </p>
          <Action
            c={c}
            data={{ team, person: p.id }}
            cmd={p.teams.includes(team) ? 'removeTalent' : 'addTalent'}
          />
        </div>
      ))}
    </details>
  )
}
export function Hiring({ c, admin }: { c: Context; admin: boolean }) {
  const { w, l, account } = c
  if (!account) return null
  const ready = account.w.teams.some((t) => t.state === 'approved')
  return (
    <>
      {!admin && (
        <>
          <section className="panel">
            <h2>
              <BriefcaseBusiness />
              {account.l('business')}
            </h2>
            <p>{l(ready ? 'hireBody' : 'hireIntro')}</p>
            <a href="/business">{account.l('business')} →</a>
            {ready && <Editor c={c} />}
          </section>
          {ready && <Talent c={c} />}
        </>
      )}
      {w.jobs
        .filter((j) => (admin ? !j.mine : j.mine))
        .map((j) => {
          const data = keyOf(j)
          const action = (cmd: string, reason = false) => <Action {...{ cmd, c, data, reason }} />
          return (
            <section key={j.id} className="panel">
              <Summary j={j} c={c} />
              <strong>{l(j.state === 'draft' ? 'draftState' : j.state)}</strong>
              {j.reason && <p>{j.reason}</p>}
              <details>
                <summary>{l('preview')}</summary>
                <TermsView c={c} d={j.terms} />
              </details>
              {admin ? (
                <>
                  {action('approve', true)}
                  {action('rejectJob', true)}
                </>
              ) : (
                <>
                  <p>
                    {l('complete')} {j.completed} · {l('cancelled')} {j.cancelled} · {l('fill')}{' '}
                    {j.filled ? Math.round((Date.parse(j.filled) - Date.parse(j.posted)) / 60000) : '—'}
                  </p>
                  {['draft', 'paused', 'rejected'].includes(j.state) && (
                    <Editor key={j.version} c={c} j={j} />
                  )}
                  <div className="row">
                    {action('duplicate')}
                    {j.state === 'draft' && action('submitJob')}
                    {['open', 'filled'].includes(j.state) && action('pause')}
                    {j.state === 'paused' && action('resumeJob')}
                  </div>
                  {!['closed', 'cancelled'].includes(j.state) && (
                    <details>
                      <summary>{l('closeJob')}</summary>
                      {action('closeJob', true)}
                      {action('cancelJob', true)}
                    </details>
                  )}
                </>
              )}
            </section>
          )
        })}
      {admin ? (
        w.issues.map((i) => (
          <section key={i.id} className="panel">
            <h2>
              {l(i.kind)} · {i.title}
            </h2>
            {i.evidence && (
              <>
                <p>{i.evidence.reason}</p>
                <TermsView c={c} d={i.evidence.terms} />
                <Timeline c={c} events={i.evidence.events} />
                {i.evidence.shift && (
                  <p>
                    {l('minutes')} {i.evidence.shift.minutes} ·{' '}
                    {l(i.evidence.shift.wage ?? i.evidence.shift.state)}
                  </p>
                )}
              </>
            )}
            <Action
              c={c}
              data={{ issue: i.id, version: i.version }}
              cmd={i.claimed ? 'resolve' : 'claimIssue'}
              reason={i.claimed}
            >
              {i.claimed && i.kind === 'noShow' ? (
                <label>
                  {l('noShow')}
                  <select name="decision">
                    <option value="excuse">{l('excuse')}</option>
                    <option value="uphold">{l('uphold')}</option>
                  </select>
                </label>
              ) : null}
            </Action>
          </section>
        ))
      ) : (
        <h2>{l('applications')}</h2>
      )}
    </>
  )
}

import { useState } from 'react'
import { Building2, ShieldCheck } from 'lucide-react'
import { copy } from '@/i18n'
import { date } from '@/domain/catalog'
import type { Team, Check } from '@/domain/identity'
import { secret, type Controls } from './client'
import { Documents, LinkResult } from './passport'
import { Authenticator } from './auth'

function status(l: Controls['l'], state: Check) {
  return l(state === 'expired' ? 'expiredState' : state)
}
function TeamTitle({ team: t, l, lang }: Pick<Controls, 'lang' | 'l'> & { team: Team }) {
  return (
    <>
      <h2>
        <Building2 size={22} />
        {t.label}
      </h2>
      <span className="pill">{status(l, t.state)}</span>
      {t.state === 'approved' && t.valid_until && (
        <p>
          <ShieldCheck size={20} />
          {date(t.valid_until, lang)} IST
        </p>
      )}
      <p>{l('badgeInfo')}</p>
      {t.reason && <p>{t.reason}</p>}
    </>
  )
}
function Reason({
  c,
  cmd,
  team,
  id,
  restricted,
}: {
  c: Controls
  cmd: 'report' | 'review' | 'restrict' | 'escalate'
  team?: Team
  id?: string
  restricted?: boolean
}) {
  const { save, l } = c
  const action = cmd === 'restrict' && !restricted ? 'restore' : cmd
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        void save(
          cmd,
          {
            reason: String(f.get('reason')),
            state: String(f.get('state') ?? ''),
            id: id ?? null,
            restricted: !!restricted,
            team: team?.id ?? String(f.get('team')),
          },
          team,
        )
      }}
    >
      {cmd === 'report' && !team && (
        <label>
          {l('business')} ID
          <input required name="team" pattern="[a-f0-9-]{36}" />
        </label>
      )}
      {cmd === 'review' && (
        <label>
          {l('review')}
          <select name="state" required defaultValue="">
            <option value="">—</option>
            {(
              (team?.canRevoke
                ? team.state === 'expired'
                  ? ['revoked', 'expired']
                  : ['revoked']
                : ['changes', 'approved', 'rejected']) as Check[]
            ).map((s) => (
              <option key={s} value={s}>
                {status(l, s)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {l('reason')}
        <textarea required name="reason" minLength={5} maxLength={500} />
      </label>
      <button className="btn">{l(action)}</button>
    </form>
  )
}
export function Business({ c, id, invite }: { c: Controls; id?: string; invite: string }) {
  const { w, l, lang, save } = c
  const [url, setUrl] = useState('')
  const t = w.teams.find((x) => x.id === id)
  if (id && !t)
    return (
      <p className="note" role="alert">
        {l('denied')}
      </p>
    )
  if (!t)
    return (
      <>
        {invite && (
          <section className="panel">
            <button
              className="btn"
              onClick={() =>
                save('accept', { secret: invite }, undefined, () => location.replace('/business'))
              }
            >
              {l('accept')}
            </button>
          </section>
        )}
        <section className="panel">
          <h2>{l('team')}</h2>
          {w.teams.length === 0 && <p>{l('none')}</p>}
          {w.teams.map((x) => (
            <a className="entry" href={'/business/' + x.id} key={x.id}>
              {x.label} · {x.owner ? l('owner') : l('recruiter')} · {status(l, x.state)}
            </a>
          ))}
        </section>
        <section className="panel">
          <h2>{l('create')}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              void save('create', { label: String(new FormData(form).get('label')) }, undefined, () =>
                form.reset(),
              )
            }}
          >
            <label>
              {l('business')}
              <input required name="label" minLength={2} maxLength={80} />
            </label>
            <button className="btn">{l('create')}</button>
          </form>
        </section>
        <details className="panel">
          <summary>{l('report')}</summary>
          <Reason c={c} cmd="report" />
        </details>
      </>
    )
  return (
    <>
      <section className="panel">
        <TeamTitle {...c} team={t} />
        <small>ID · {t.id}</small>
        {!t.owner && (
          <button onClick={() => save('leave', {}, t, () => location.replace('/business'))}>
            {l('leave')}
          </button>
        )}
      </section>
      {t.owner && (
        <>
          <Documents controls={c} team={t} />
          {['draft', 'changes', 'rejected', 'revoked', 'expired'].includes(t.state) && (
            <section className="panel">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void save('submit', { authorized: true }, t)
                }}
              >
                <label>
                  <input required type="checkbox" />
                  {l('authorized')}
                </label>
                <button className="btn">{l('submit')}</button>
              </form>
            </section>
          )}
          <section className="panel">
            <h2>{l('team')}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const key = secret(),
                  form = e.currentTarget
                void save(
                  'invite',
                  { email: String(new FormData(form).get('email')).trim(), secret: key },
                  t,
                  () => {
                    setUrl(location.origin + '/business#' + key)
                    form.reset()
                  },
                )
              }}
            >
              <label>
                {l('email')}
                <input required type="email" name="email" />
              </label>
              <button className="btn">{l('invite')}</button>
            </form>
            {url && <LinkResult url={url} lang={lang} />}
            {t.invites?.map((i) => (
              <div className="entry row" key={i.id}>
                {date(i.expires, lang)} IST
                <button onClick={() => save('cancelInvite', { id: i.id }, t, () => setUrl(''))}>
                  {l('revoke')}
                </button>
              </div>
            ))}
            {t.members?.map((m) => (
              <div key={m.id} className="entry">
                <strong>{m.name || l('recruiter')}</strong>
                <small>{m.id}</small>
                <div className="row">
                  {(['remove', 'transfer'] as const).map((cmd) => (
                    <button
                      className="danger"
                      key={cmd}
                      onClick={() => {
                        if (window.confirm(l(cmd) + ' · ' + (m.name || m.id) + '?'))
                          void save(cmd, { id: m.id }, t, () => setUrl(''))
                      }}
                    >
                      {l(cmd)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      <details className="panel">
        <summary>{l('report')}</summary>
        <Reason c={c} cmd="report" team={t} />
      </details>
    </>
  )
}

export function Admin(c: Controls) {
  const { w, lang, l, save } = c
  const [search, setSearch] = useState('')
  if (!w.authority)
    return (
      <>
        <p role="alert" className="note">
          {l('denied')}
        </p>
        <Authenticator {...c} />
      </>
    )
  const matches = w.queue?.filter((t) =>
    (t.label + ' ' + t.id).toLowerCase().includes(search.trim().toLowerCase()),
  )
  return (
    <>
      <section className="panel">
        <h2>{l('queue')}</h2>
        <label>
          {copy[lang].search}
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        {!matches?.length && <p>{l('none')}</p>}
      </section>
      {matches?.map((t) => (
        <section className="panel" key={t.id}>
          <TeamTitle {...c} team={t} />
          <small>ID · {t.id}</small>
          {t.claimable && (
            <button className="btn" onClick={() => save('claim', {}, t)}>
              {l('claim')}
            </button>
          )}
          {t.assigned && (
            <>
              <strong>{t.contact}</strong>
              <Documents controls={c} team={t} />
            </>
          )}
          {(t.assigned || t.canRevoke) && <Reason cmd="review" c={c} team={t} />}
          {t.subject && <Restrictions c={c} id={t.subject} />}
        </section>
      ))}
      <section className="panel">
        <h2>{l('report')}</h2>
        {!w.reports?.length && <p>{l('none')}</p>}
        {w.reports?.map((r) => (
          <div key={r.id} className="entry">
            <small>{r.team}</small>
            <p>{r.reason}</p>
            {r.escalated && <strong>{l('escalate')}</strong>}
            {r.subject ? (
              <Restrictions c={c} id={r.subject} />
            ) : (
              !r.escalated && (
                <Reason cmd="escalate" c={c} team={w.queue?.find((t) => t.id === r.team)} id={r.id} />
              )
            )}
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>{l('audit')}</h2>
        {!w.audit?.length && <p>{l('none')}</p>}
        {w.audit?.map((e, i) => (
          <div className="entry" key={i}>
            <strong>
              {e.command} · {date(e.recorded, lang)} IST
            </strong>
            <small>
              {e.actor} · {e.team}
            </small>
            <p>
              {e.after_state && status(l, e.after_state)} {e.reason}
            </p>
          </div>
        ))}
      </section>
    </>
  )
}
function Restrictions({ c, id }: { c: Controls; id: string }) {
  return (
    <details>
      <summary>
        {c.l('restrict')} / {c.l('restore')}
      </summary>
      <small>{id}</small>
      <Reason c={c} cmd="restrict" id={id} restricted />
      <Reason c={c} cmd="restrict" id={id} restricted={false} />
    </details>
  )
}

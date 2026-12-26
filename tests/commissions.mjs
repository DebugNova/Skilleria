import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { freshDatabase } from '../scripts/database.mjs'
const db = await freshDatabase().catch((e) => {
  console.error(e.message, e.position)
  process.exit(1)
})
const q = async (sql, p = []) => (await db.query(sql, p)).rows[0]
async function actor(staff = false) {
  const id = randomUUID(),
    session = randomUUID(),
    factor = randomUUID()
  await q('insert into auth.users values($1,$2,now(),null,null)', [id, id + '@example.invalid'])
  await q('insert into auth.sessions values($1,$2,null,$3)', [session, id, factor])
  await q('insert into identity_private.accounts(id,eligible) values($1,true)', [id])
  if (staff) {
    await q("insert into auth.mfa_factors values($1,$2,'verified')", [factor, id])
    await q("insert into identity_private.staff values($1,'reviewer',$2)", [id, factor])
  }
  const call = async (cmd = 'load', data = {}, aal = 'aal2') =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims',$1,true)", [
        JSON.stringify({ sub: id, session_id: session, aal }),
      ])
      await tx.exec('set local role authenticated')
      return (
        await tx.query('select public.commission_v1($1,$2) as data', [
          cmd,
          { request: randomUUID(), ...data },
        ])
      ).rows[0].data
    })
  return Object.assign(call, { id, session })
}

import { journeys, service, request, quote, stamp, brief, proposal } from './commission-scenarios.mjs'
try {
  const people = await Promise.all([false, false, false, false, true].map(actor))
  const [buyer, a, , other, staff] = people
  const board = async () => (await q('select public.commission_board_v1() data')).data
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role)
    await assert.rejects(q('select commission_private.desk(null,true)'), { code: '42501' })
    if (role === 'anon')
      await assert.rejects(q("select public.commission_v1('load','{}')"), { code: '42501' })
    for (const t of ['services', 'projects', 'bids', 'milestones', 'files', 'posts', 'timeline']) {
      for (const stmt of [
        'select * from @',
        'delete from @',
        'insert into @ default values',
        'update @ set id=default',
      ])
        await assert.rejects(q(stmt.replace('@', 'commission_private.' + t)), { code: '42501' })
    }
    await db.exec('reset role')
  }
  await assert.rejects(
    a('offerService', { terms: { ...service, category: 'unsafe' }, credential: 'Training' }),
    /INVALID/,
  )
  await journeys(people, board, q)
  for (const terminal of ['complete', 'cancelled']) {
    const title = 'Remote ' + terminal
    await other('brief', { terms: { ...brief, title } })
    const project = (await other()).projects.find((x) => x.terms.title === title).id
    await other('submitBrief', { project, version: 1 })
    await staff('publishBrief', { project, version: 2, note: 'Checked terms' })
    await a('bid', { project, version: 3, terms: proposal, consent: true, label: 'Synthetic freelancer' })
    const load = async (who) => (await who()).projects.find((x) => x.id === project)
    const bid = (await load(other)).bids[0].id
    await other('award', { project, bid, version: 3, bidVersion: 2, consent: true })
    if (terminal === 'complete') {
      for (const m of (await load(a)).steps) {
        const data = { project, bid, step: m.id, consent: true }
        const version = (await load(a)).version
        await assert.rejects(other('beginStep', { ...data, version }), /DENIED/)
        await a('beginStep', { ...data, version })
        await a('submitStep', { ...data, version: version + 1, file: { text: 'Synthetic work' } })
        await other('approveStep', { ...data, version: version + 2 })
      }
    } else {
      await q(
        "update commission_private.milestones set terms=jsonb_set(terms,'{due}',to_jsonb($1::text)) where project=$2",
        [stamp(-1), project],
      )
      assert.ok((await staff()).issues.some((x) => x.kind === 'stalled'))
      await other('cancelProject', { project, bid, version: 4, note: 'Cancelled by agreement' })
    }
    for (const who of [a, other]) {
      const result = await load(who)
      assert.equal(result.state, terminal)
      assert.ok(result.steps.every((m) => m.state === (terminal === 'complete' ? 'accepted' : 'cancelled')))
      assert.equal(result.summary.payment, 'disabled')
    }
  }
  console.log('Q4 both parties verified completed and cancelled contracts and staff saw overdue milestones')
  const s = (await a()).services[0]
  const make = async (title) => {
    await buyer('requestQuotes', {
      terms: { ...request, title },
      services: [{ id: s.id, version: s.version }],
      address: 'Private',
      consent: true,
    })
    const j = (await buyer()).projects.find((x) => x.terms.title === title)
    return { project: j.id, bid: j.bids[0].id, version: 1, bidVersion: 1, consent: true }
  }
  const t = await make('Refusal')
  await a('refuse', { ...t, note: 'Unavailable' })
  await assert.rejects(a('post', { ...t, note: 'test' }), /DENIED/)
  const v = await make('Remove')
  await buyer('removeBid', { ...v, note: 'Change' })
  await assert.rejects(a('bid', { ...v, terms: quote }), /DENIED/)
  const u = await make('Absence')
  await a('bid', { ...u, terms: quote })
  await buyer('award', { ...u, bidVersion: 2 })
  await a('confirmBooking', { ...u, version: 2 })
  await assert.rejects(buyer('absent', { ...u, version: 3, note: 'Early' }), /DENIED/)
  const { team } = await q(
    "insert into identity_private.teams(owner,label) values($1,'Synthetic') returning id team",
    [buyer.id],
  )
  const { job } = await q("insert into work_private.jobs(team,terms) values($1,'{}') returning id job", [
    team,
  ])
  const employment = { kind: 'gig', start: stamp(0.5), end: stamp(1) }
  const hire = () =>
    q(
      "insert into work_private.applications(job,person,applied,agreed,state) values($1,$2,'{}',$3,'accepted')",
      [job, a.id, employment],
    )
  await assert.rejects(hire(), /OVERLAP/)
  await q(
    "update commission_private.projects set slot=tstzrange(now()-interval '1 hour',now()) where id=$1",
    [u.project],
  )
  await buyer('absent', { ...u, version: 3, note: 'Missed appointment' })
  await a('complaint', { ...u, version: 4, note: 'Disagree' })
  await hire()
  const shift = await make('Job conflict')
  await assert.rejects(a('bid', { ...shift, terms: quote }), /OVERLAP/)
  await q("update commission_private.projects set expires=now()-interval '1 hour' where id=$1", [
    shift.project,
  ])
  assert.ok((await staff()).issues.some((x) => x.kind === 'expired'))
  await assert.rejects(a('bid', { ...shift, terms: quote }), /EXPIRED/)
  await q('delete from auth.sessions where id=$1', [other.session])
  await assert.rejects(other('offerService', { terms: service }), /SESSION/)
  assert.equal((await staff('load', {}, 'aal1')).issues.length, 0)
  console.log(
    'Q4 grants, session expiry, removal, refusal, absence, complaint, shift conflicts both ways and MFA passed',
  )
} catch (e) {
  console.error(
    e.message,
    e.where,
    e.stack
      ?.split('\n')
      .filter((x) => x.includes('tests/'))
      .join('\n'),
  )
  process.exitCode = 1
} finally {
  await db.close()
}

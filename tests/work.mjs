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
  const call = async (cmd = 'load', data = {}, aal = 'aal2', desk = false) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims',$1,true)", [
        JSON.stringify({ sub: id, session_id: session, aal }),
      ])
      await tx.exec('set local role authenticated')
      return (
        await tx.query(
          desk ? 'select public.commerce_v1($1,$2) as data' : 'select public.work_v1($1,$2) as data',
          [cmd, { request: randomUUID(), ...data }],
        )
      ).rows[0].data
    })
  return Object.assign(call, { id, session, desk: (cmd, data) => call(cmd, data, 'aal2', true) })
}
const stamp = (hours) =>
  new Date(Math.floor(Date.now() / 60000) * 60000 + (hours + 5.5) * 3600000).toISOString().slice(0, 16)
const gig = {
  kind: 'gig',
  area: 'gs-road',
  title: 'Synthetic banquet server',
  duties: 'Serve food',
  eligibility: 'Adult',
  responsible: 'Catering lead',
  cycle: 'After shift',
  experience: 'entry',
  cancellation: 'Notify team before cutoff',
  unit: 'shift',
  pay: 70000,
  seats: 2,
  start: stamp(2),
  end: stamp(7),
  deadline: stamp(1),
  cutoff: stamp(1),
  payDate: stamp(8),
  break: 15,
  travel: 'Own travel',
  urgent: 'yes',
  remote: 'no',
}
const board = async () => (await q('select public.work_board_v1() as data')).data
try {
  const owner = await actor(true),
    reviewer = await actor(true),
    worker = await actor(),
    other = await actor(),
    third = await actor()
  const { team } = await q(
    "insert into identity_private.teams(owner,label,contact,state,valid_until) select id,'Test caterer',email,'approved',now()+interval '60 days' from auth.users where id=$1 returning id team",
    [owner.id],
  )
  const draft = (terms, who = owner) => who('draft', { team, terms })
  const post = async (terms) => {
    await draft(terms)
    const job = (await owner()).jobs.find((j) => j.state === 'draft').id
    await owner('submitJob', { job, version: 1 })
    const approval = { job, version: 2, note: 'Terms reviewed' }
    await assert.rejects(owner('approve', approval), /DENIED/)
    await assert.rejects(reviewer('approve', approval, 'aal1'), /DENIED/)
    await reviewer('approve', approval)
    assert.ok((await board()).some((x) => x.id === job))
    return { job, version: 3 }
  }
  await assert.rejects(draft(gig, worker), /DENIED/)
  const job = await post(gig)
  await worker('apply', job)
  assert.equal((await owner()).apps[0].cv, null)
  assert.equal((await worker()).apps[0].state, 'submitted')
  assert.equal((await other()).apps.length, 0)
  console.log('Verified owner → independent moderation → worker applied without CV')
  const find = async (who, j = job) => (await who()).apps.find((x) => x.job === j.job)
  const input = (a, data = {}) => ({ job: a.job, app: a.id, version: a.version, ...data })
  const act = async (who, cmd, data = {}, applicant = worker, j = job) =>
    who(cmd, input(await find(applicant, j), data))
  const take = (who, j = job) => act(who, 'acceptOffer', { consent: true }, who, j)
  const offer = (who, j = job, data = {}) => act(owner, 'offer', data, who, j)
  const denied = (promise) => assert.rejects(promise, /DENIED|STALE|EXPIRED|CONFLICT/)
  await assert.rejects(draft({ ...gig, pay: undefined }), /INVALID/)
  await assert.rejects(draft({ ...gig, end: gig.start }), /INVALID/)
  await assert.rejects(draft({ ...gig, eligibility: '' }), /INVALID/)
  await denied(worker('apply', job))
  await denied(act(other, 'offer'))
  await denied(act(reviewer, 'message', { note: 'Unsolicited' }))
  await act(worker, 'message', { note: 'Ready to work' })
  await act(owner, 'message', { note: 'Please arrive on time' })
  await other('apply', job)
  await third('apply', job)
  for (const w of [worker, other, third]) await offer(w)
  const args = input(await find(worker), { consent: true, request: randomUUID() })
  await worker('acceptOffer', args)
  const eventCount = async () => Number((await q('select count(*) n from identity_private.outbox')).n)
  const before = await eventCount()
  await worker('acceptOffer', args)
  assert.equal(await eventCount(), before)
  await denied(worker('acceptOffer', { ...args, consent: false }))
  const outcomes = await Promise.allSettled([take(other), take(third)])
  assert.equal(outcomes.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal(outcomes.find((x) => x.status === 'rejected').reason.message, 'SHIFT_FULL')
  const [winner, backup] = outcomes[0].status === 'fulfilled' ? [other, third] : [third, other]
  assert.equal((await board()).length, 0)
  await act(owner, 'reserve', {}, backup)
  await act(winner, 'withdrawApp', { note: 'Unable to attend' }, winner)
  assert.equal((await find(backup)).state, 'reserve')
  await denied(take(backup))
  await offer(backup)
  await act(owner, 'remind', {}, backup)
  await take(backup)
  assert.equal((await owner()).apps.filter((a) => a.state === 'accepted').length, 2)
  const old = await find(worker)
  await offer(worker, job, { terms: { ...gig, pay: 75000 } })
  assert.equal((await find(worker)).agreed.pay, 70000)
  await denied(worker('acceptOffer', input(old, { consent: true })))
  await take(worker)
  assert.equal((await find(worker)).agreed.pay, 75000)
  const overlap = await post({ ...gig, title: 'Other shift' })
  await worker('apply', overlap)
  await offer(worker, overlap)
  await assert.rejects(take(worker, overlap), /OVERLAP/)
  assert.equal((await find(worker, overlap)).shifts.length, 0)
  await q(
    "update work_private.jobs set terms=jsonb_set(terms,'{deadline}',to_jsonb('2020-01-01T00:00'::text)) where id=$1",
    [overlap.job],
  )
  await assert.rejects(take(worker, overlap), /EXPIRED/)
  assert.equal((await board()).length, 0)
  const shift = async (who, j = job) => (await find(who, j)).shifts[0].id
  const id = await shift(worker),
    id2 = await shift(backup)
  const move = async (id) =>
    q(
      "update work_private.shifts set slot=tstzrange(now()-interval '1 hour',now()+interval '2 hours') where id=$1",
      [id],
    )
  await move(id)
  await move(id2)
  const pin = String(Math.floor(Math.random() * 90000000) + 10000000)
  await act(owner, 'code', { shift: id, pin })
  assert.ok(!JSON.stringify(await worker()).includes(pin))
  await denied(act(worker, 'in', { shift: id, pin: '00000000' }))
  await q('update work_private.shifts set until_at=now() where id=$1', [id])
  await denied(act(worker, 'in', { shift: id, pin }))
  await act(owner, 'code', { shift: id, pin })
  await act(worker, 'in', { shift: id, pin })
  await denied(act(worker, 'in', { shift: id, pin }))
  await act(worker, 'correct', { shift: id, minutes: 285, note: 'Missed checkout' })
  await act(owner, 'confirm', { shift: id })
  await denied(act(owner, 'confirm', { shift: id }))
  const confirm = input(await find(worker), { request: randomUUID(), shift: id })
  await worker('confirm', confirm)
  await worker('confirm', confirm)
  assert.equal((await worker()).records.length, 1)
  await act(owner, 'paid', { shift: id })
  await act(worker, 'dispute', { shift: id, note: 'Payment missing' })
  const review = async (kind, decision) => {
    const issue = (await reviewer()).issues.find((x) => x.kind === kind)
    assert.ok(issue && !issue.evidence)
    await denied(owner('claimIssue', { issue: issue.id, version: 1 }))
    await reviewer('claimIssue', { issue: issue.id, version: 1 })
    assert.ok((await reviewer()).issues.find((x) => x.id === issue.id).evidence)
    await reviewer('resolve', { issue: issue.id, version: 2, note: 'Reviewed evidence', decision })
  }
  const ticket = (await worker.desk()).cases.find((c) => c.kind === 'wage')
  assert.equal(ticket.state, 'open')
  await worker.desk('attach', { id: ticket.id, version: ticket.version, note: 'Shift log attached' })
  assert.ok(!(await owner.desk()).cases.some((c) => c.id === ticket.id))
  await review('dispute')
  const resolved = (await worker.desk()).cases.find((c) => c.id === ticket.id)
  assert.equal(resolved.state, 'decided')
  assert.equal(resolved.history.at(-1).note, 'Reviewed evidence')
  await reviewer.desk('closeCase', {
    id: ticket.id,
    version: resolved.version,
    note: 'Request direct settlement',
  })
  assert.equal((await worker.desk()).orders.length, 0)
  const outcomeId = (await worker.desk()).outcomes[0].record
  await worker.desk('rate', { id: outcomeId, stars: 3, note: 'Late payment' })
  await owner.desk('rate', { id: outcomeId, stars: 5, note: 'Good work' })
  assert.equal((await worker.desk()).ratings[0].stars, 5)
  console.log('Q5 worker wage dispute, case evidence, decision, closure, no order and mutual reviews passed')
  await act(owner, 'paid', { shift: id })
  await act(worker, 'acknowledge', { shift: id })
  assert.equal((await find(worker)).shifts[0].wage, 'acknowledged')
  assert.ok(!JSON.stringify(await worker()).includes('receipt'))
  await act(owner, 'noShow', { shift: id2, note: 'Attendance missing' }, backup)
  await review('noShow', 'excuse')
  await act(owner, 'correct', { shift: id2, minutes: 265, note: 'Checked roster' }, backup)
  await act(backup, 'confirm', { shift: id2 }, backup)
  await act(owner, 'confirm', { shift: id2 }, backup)
  await act(worker, 'block')
  await denied(act(owner, 'message', { note: 'Blocked' }))
  await act(worker, 'reportWork', { note: 'Safety concern' })
  await review('reportWork')
  assert.ok((await find(worker)).events.some((e) => e.detail === 'Ready to work'))
  assert.deepEqual((await find(worker)).events, (await owner()).apps.find((x) => x.id === old.id).events)
  assert.equal((await owner()).jobs.find((j) => j.id === job.job).completed, 2)
  await owner('closeJob', { ...job, note: 'All shifts completed' })
  console.log(
    'Q3 gig, final seat, retry, reserve, replacement, changed terms, overlap, deadline, attendance, no-show, wage, block and staff review passed',
  )
  const base = { ...gig }
  for (const key of ['urgent', 'cutoff', 'payDate', 'travel', 'break']) delete base[key]
  const role = (day) => ({ ...base, start: stamp(day * 24 + 2), end: stamp(day * 24 + 6), seats: 1 })
  const day = (n) => new Date(stamp(n * 24 + 2) + 'Z').getUTCDay() || 7
  const monday = 8 - day(0)
  const full = {
    ...role(monday),
    title: 'Synthetic manager',
    kind: 'full-time',
    unit: 'month',
    pay: 3200000,
    maxPay: 4200000,
    benefits: 'Meals',
    probation: 'Three months',
    workplace: 'Office',
  }
  await assert.rejects(draft({ ...full, maxPay: 1 }), /INVALID/)
  const career = await post(full)
  const record = (await worker()).records[0].id
  await denied(other('apply', { ...career, proof: record }))
  await worker('apply', { ...career, proof: record })
  const pipeline = async () => (await owner()).apps.find((a) => a.job === career.job)
  assert.equal((await pipeline()).proof.id, record)
  await worker('hideProof', { record })
  assert.equal((await pipeline()).proof, null)
  await act(owner, 'shortlist', {}, worker, career)
  await act(owner, 'interview', { meeting: stamp(0.5) }, worker, career)
  await act(worker, 'interviewYes', {}, worker, career)
  await offer(worker, career)
  const previous = await find(worker, career)
  await offer(worker, career, { terms: { ...full, pay: 3800000 } })
  await denied(worker('acceptOffer', input(previous, { consent: true })))
  await take(worker, career)
  await act(owner, 'hire', {}, worker, career)
  assert.equal((await pipeline()).offers.length, 2)
  assert.equal((await pipeline()).agreed.pay, 3800000)
  assert.equal((await pipeline()).shifts.length, 0)
  assert.equal((await worker()).records.filter((r) => r.outcome === 'hired').length, 1)
  const pt = {
    ...role(monday),
    kind: 'part-time',
    days: '13',
    weeks: 2,
    skip: stamp((monday + 2) * 24 + 2).slice(0, 10),
  }
  const part = await post(pt)
  await worker('apply', part)
  await offer(worker, part)
  await assert.rejects(take(worker, part), /OVERLAP/)
  await winner('apply', part)
  await offer(winner, part)
  await take(winner, part)
  assert.equal((await find(winner, part)).shifts.length, 3)
  const contract = {
    ...role(monday + 15),
    kind: 'contract',
    scope: 'Fixture installation',
    safety: 'Wear gloves',
    supervisor: 'Lead',
    certificate: 'Fitting',
    lastDay: stamp((monday + 15) * 24 + 2).slice(0, 10),
  }
  const fixed = await post(contract)
  await assert.rejects(winner('apply', fixed), /QUALIFICATION/)
  await q(
    `update identity_private.accounts set profile='{"certifications":"Fitting","skills":"Fitter"}', visible='{skills}' where id=$1`,
    [winner.id],
  )
  await winner('discover', { discover: true, from: stamp(0), to: stamp(800) })
  assert.equal((await owner()).talent[0].profile.skills, 'Fitter')
  await owner('addTalent', { person: winner.id, team })
  assert.ok((await owner()).talent[0].teams.includes(team))
  await winner('apply', fixed)
  await offer(winner, fixed)
  await take(winner, fixed)
  const sid = await shift(winner, fixed)
  await move(sid)
  await act(owner, 'code', { pin, shift: sid }, winner, fixed)
  await act(winner, 'in', { pin, shift: sid }, winner, fixed)
  await act(winner, 'out', { shift: sid }, winner, fixed)
  await act(winner, 'confirm', { shift: sid }, winner, fixed)
  await act(owner, 'confirm', { shift: sid }, winner, fixed)
  assert.equal((await find(winner, fixed)).state, 'complete')
  console.log(
    'Q3 professional interview, salary versions, selective proof, recurring exception, skilled qualification and completion passed',
  )
  await winner('saveSearch', { filter: { kind: 'gig', area: 'gs-road' } })
  const listing = await post(gig)
  assert.equal(
    (
      await q("select count(*) n from identity_private.outbox where kind='match' and recipient=$1", [
        winner.id,
      ])
    ).n,
    1,
  )
  await winner('favourite', listing)
  assert.ok((await winner()).saved.includes(listing.job))
  const rival = await actor()
  await q(
    "insert into identity_private.teams(owner,label,contact,state,valid_until) select id,'Other business',email,'approved',now()+interval '30 days' from auth.users where id=$1",
    [rival.id],
  )
  assert.equal((await rival()).apps.length, 0)
  assert.equal((await rival()).jobs.length, 0)
  await denied(rival('pause', listing))
  await denied(rival('message', input(await find(worker, career), { note: 'Unrelated hiring team' })))
  await denied(rival('draft', { team, terms: gig }))
  const ownCV = await q(
    "insert into identity_private.documents(person,body) values($1,'Synthetic resume') returning id",
    [worker.id],
  )
  await denied(rival('apply', { ...listing, cv: ownCV.id }))
  await worker('apply', { ...listing, cv: ownCV.id })
  const documentFor = async (who) => (await who()).apps.find((a) => a.job === listing.job)?.cv
  assert.equal(await documentFor(owner), 'Synthetic resume')
  assert.equal(await documentFor(rival), undefined)
  assert.equal(await documentFor(reviewer), undefined)
  await q('delete from identity_private.documents where id=$1', [ownCV.id])
  assert.equal(await documentFor(owner), null)
  await act(worker, 'withdrawApp', { note: 'Schedule changed' }, worker, listing)
  const peer = await actor()
  await q('insert into identity_private.members values($1,$2,false)', [team, peer.id])
  assert.ok((await peer()).apps.length > 0)
  const concurrent = await Promise.allSettled([owner('pause', listing), peer('pause', listing)])
  assert.equal(concurrent.filter((x) => x.status === 'fulfilled').length, 1)
  await q('update identity_private.members set revoked=true where person=$1', [peer.id])
  assert.equal((await peer()).apps.length, 0)
  await denied(peer('resumeJob', { ...listing, version: 4 }))
  await owner('edit', { ...listing, version: 4, terms: gig })
  await owner('duplicate', { ...listing, version: 5 })
  await owner('submitJob', { ...listing, version: 5 })
  await assert.rejects(reviewer('rejectJob', { ...listing, version: 6 }), /INVALID/)
  await reviewer('rejectJob', { ...listing, version: 6, note: 'Clarify breaks' })
  const copy = (await owner()).jobs.find((j) => j.state === 'draft')
  await owner('cancelJob', { job: copy.id, version: 1, note: 'Duplicate' })
  await q('delete from auth.sessions where id=$1', [peer.session])
  await assert.rejects(peer(), /SESSION/)
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role)
    if (role === 'anon') await assert.rejects(q("select public.work_v1('load','{}')"), { code: '42501' })
    await assert.rejects(q('select work_private.snapshot(null,true)'), { code: '42501' })
    for (const table of [
      'jobs',
      'applications',
      'events',
      'shifts',
      'records',
      'issues',
      'preferences',
      'shortlist',
      'favourites',
    ]) {
      for (const stmt of ['select * from ', 'delete from ', 'insert into ', 'update '])
        await assert.rejects(
          q(
            stmt +
              'work_private.' +
              table +
              (stmt.startsWith('insert')
                ? ' default values'
                : stmt.startsWith('update')
                  ? ' set ' +
                    ({ preferences: 'person', shortlist: 'person', favourites: 'person' }[table] ?? 'id') +
                    '=null'
                  : ''),
          ),
          { code: '42501' },
        )
    }
    await db.exec('reset role')
  }
  console.log('Q3 alert, favourites, team race, removal, moderation, revocation and private grants passed')
} catch (e) {
  console.error(
    e.message,
    e.where,
    e.stack
      ?.split('\n')
      .filter((l) => l.includes('tests/work'))
      .join('\n'),
  )
  process.exitCode = 1
} finally {
  await db.close()
}

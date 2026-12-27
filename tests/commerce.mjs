import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { freshDatabase } from '../scripts/database.mjs'
import { recover } from './recovery.mjs'
const db = await freshDatabase().catch((e) => {
  console.error(e.message, e.position)
  process.exit(1)
})
const q = async (sql, p = []) => (await db.query(sql, p)).rows[0]
async function actor(staff) {
  const id = randomUUID(),
    session = randomUUID(),
    factor = randomUUID()
  await q('insert into auth.users values($1,$2,now(),null,null)', [id, id + '@example.invalid'])
  await q('insert into auth.sessions values($1,$2,null,$3)', [session, id, factor])
  await q('insert into identity_private.accounts(id,eligible) values($1,true)', [id])
  if (staff) {
    await q("insert into auth.mfa_factors values($1,$2,'verified')", [factor, id])
    await q('insert into identity_private.staff values($1,$3,$2)', [id, factor, staff])
  }
  const call = async (cmd = 'load', data = {}, aal = 'aal2') =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims',$1,true)", [
        JSON.stringify({ sub: id, session_id: session, aal }),
      ])
      await tx.exec('set local role authenticated')
      return (
        await tx.query('select public.commerce_v1($1,$2) as data', [cmd, { request: randomUUID(), ...data }])
      ).rows[0].data
    })
  return Object.assign(call, { id, session })
}

import { randomBytes, createHmac } from 'node:crypto'
import { verifyFixture } from '../src/server/synthetic-events.ts'
try {
  const buyer = await actor(),
    seller = await actor(),
    other = await actor(),
    reviewer = await actor('reviewer'),
    lead = await actor('lead'),
    finance = await actor('reviewer')
  await q('insert into commerce_private.finance values ($1),($2)', [lead.id, finance.id])
  const { team } = await q(
    "insert into identity_private.teams(owner,label,state,valid_until,contact) select id,'Studio','approved',now()+interval '60 days',email from auth.users where id=$1 returning id team",
    [buyer.id],
  )
  const denied = (x) => assert.rejects(x, /DENIED|INVALID|CONFLICT|STALE|LIMIT/)
  const tables = (
    await db.query(
      "select relname tablename,attname from pg_class join pg_attribute on attrelid=oid and attnum=1 where relnamespace='commerce_private'::regnamespace and relrowsecurity",
    )
  ).rows
  assert.equal(tables.length, 10)
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role)
    for (const { tablename, attname } of tables) {
      const name = 'commerce_private.' + tablename
      for (const stmt of [
        'select * from ' + name,
        'delete from ' + name,
        'update ' + name + ' set ' + attname + '=default',
        'insert into ' + name + ' default values',
        'truncate ' + name,
      ])
        await assert.rejects(q(stmt), { code: '42501' })
    }
    for (const stmt of [
      "select commerce_private.ingest('{}')",
      "select identity_private.legacy_action('restrict','{}')",
      'select commerce_private.reconcile(null,null,0,0,0)',
    ])
      await assert.rejects(q(stmt), { code: '42501' })
    if (role === 'anon') await assert.rejects(q("select public.commerce_v1('load','{}')"), { code: '42501' })
    await db.exec('reset role')
  }
  const support = await buyer('load', { view: 'contact' })
  assert.ok(!('orders' in support) && !('price' in support))
  const billing = await buyer('load', { view: 'billing' })
  assert.ok(!('cases' in billing) && !('ratings' in billing))
  const key = randomBytes(32)
  const deliver = async (data, bad = false) => {
    const raw = Buffer.from(JSON.stringify(data))
    const sig = createHmac('sha256', bad ? randomBytes(32) : key)
      .update(raw)
      .digest('hex')
    const e = verifyFixture(raw, sig, key)
    return (await q('select commerce_private.ingest($1) result', [e])).result
  }
  const event = (order, kind, amount = 49900, extra = {}) => ({
    order,
    kind,
    amount,
    mode: 'synthetic',
    currency: 'INR',
    payer: buyer.id,
    event: randomUUID(),
    operation: randomUUID(),
    ...extra,
  })
  const terms = { price: 'test-1', expected: 49900, consent: true }
  const order = async (args = { team }) => {
    const data = { ...terms, ...args, request: randomUUID() }
    await buyer('order', data)
    await buyer('order', data)
    await denied(buyer('order', { ...data, expected: 1 }))
    await denied(buyer('order', { ...terms, ...args }))
    return (await buyer()).orders.find((o) => o.state === 'pending').id
  }
  const plan = async () => (await buyer()).plans[0]
  await denied(other('order', { team, ...terms }))
  await denied(buyer('order', { team, ...terms, amount: 1 }))
  await denied(buyer('order', { team, ...terms, expected: 1 }))
  await denied(buyer('order', { team, ...terms, consent: false }))
  for (const k of ['failed', 'timeout', 'cancelled']) {
    const id = await order()
    assert.equal(await deliver(event(id, k)), 'posted')
    assert.equal((await plan()).state, 'free')
  }
  const id = await order(),
    paid = event(id, 'paid')
  await assert.rejects(deliver(paid, true), /SIGNATURE/)
  await assert.rejects(deliver({ ...paid, mode: 'live' }), /INVALID/)
  for (const mismatch of [
    { currency: 'USD' },
    { amount: 12 },
    { order: randomUUID() },
    { payer: other.id },
    { kind: 'unknown' },
  ])
    assert.equal(await deliver({ ...paid, ...mismatch, event: randomUUID() }), 'exception')
  await denied(buyer('paid', { id }))
  assert.equal((await plan()).state, 'free')
  assert.equal(await deliver(paid), 'posted')
  for (let n = 0; n < 3; n++) assert.equal(await deliver(paid), 'duplicate')
  assert.equal(await deliver({ ...paid, event: randomUUID() }), 'duplicate')
  assert.equal(await deliver(event(id, 'failed')), 'ignored')
  await denied(deliver({ ...paid, amount: 1 }))
  assert.equal((await plan()).state, 'active')
  assert.equal((await buyer()).orders.filter((o) => o.paid).length, 1)
  assert.equal((await other()).orders.length, 0)
  assert.equal((await reviewer()).orders.length, 0)
  assert.equal((await lead()).exceptions.length, 5)
  assert.equal(Number((await q('select count(*) n from commerce_private.journal')).n), 1)
  await recover(db, buyer, other, id)
  await denied(buyer('order', { team, ...terms }))
  console.log(
    'Q5.1 private grants, signed fixtures, mismatch quarantine, duplicate event and delayed failure passed',
  )
  const age = async (oid, days) =>
    q("update commerce_private.orders set through_at=now()+$2*interval '1 day' where id=$1", [oid, days])
  await age(id, 1)
  const next = await order()
  await deliver(event(next, 'paid'))
  assert.equal((await plan()).listings, 25)
  await age(next, -1)
  await age(id, -31)
  const failed = await order()
  await deliver(event(failed, 'failed'))
  assert.equal((await plan()).state, 'grace')
  for (const a of [seller, other, finance])
    await q('insert into identity_private.members(team,person) values($1,$2)', [team, a.id])
  await buyer('cancelPlan', { team })
  assert.equal((await plan()).state, 'expired')
  await denied(q('insert into identity_private.members(team,person) values($1,$2)', [team, lead.id]))
  for (let i = 0; i < 10; i++)
    await q("insert into work_private.jobs(team,terms,state) values($1,'{}','pending')", [team])
  await denied(q("insert into work_private.jobs(team,terms,state) values($1,'{}','pending')", [team]))
  console.log(
    'Q5.2 invoices, explicit renewal, failure, grace, cancellation, expiry, listing and member limits passed',
  )
  const { project } = await q(
    "insert into commission_private.projects(buyer,local_job,terms,address,expires,state) values($1,true,$2,'Private',now(),'complete') returning id project",
    [buyer.id, { title: 'Cleaning' }],
  )
  const { bid } = await q(
    "insert into commission_private.bids(project,seller,label,offers) values($1,$2,'Helper',$3) returning id bid",
    [project, seller.id, JSON.stringify([{ total: 105000 }])],
  )
  await q('update commission_private.projects set winner=$1 where id=$2', [bid, project])
  const booking = await order({ project, expected: 105000 })
  const pay = (k, n, args) => deliver(event(booking, k, n, { seller: seller.id, ...args }))
  const match = async (gross, r, s) =>
    (await q('select commerce_private.reconcile($1,$2,$3,$4,$5) ok', [randomUUID(), booking, gross, r, s])).ok
  await pay('paid', 105000)
  const note = 'Checked statement'
  async function refund(amount) {
    const args = { id: booking, amount, note }
    await denied(reviewer('refund', args))
    await finance('refund', args)
    const id = (await finance()).approvals.find((d) => d.state === 'pending').id
    await denied(finance('approve', { id, note }))
    await denied(reviewer('approve', { id, note }))
    await lead('approve', { id, note })
    assert.equal(await pay('refund', amount, { operation: id }), 'posted')
    assert.equal(await pay('refund', amount, { operation: id }), 'duplicate')
  }
  await refund(5001)
  assert.equal(await match(105000, 5001, 0), true)
  const attempt = { operation: randomUUID() }
  await pay('processing', 99999, attempt)
  await pay('failedTransfer', 99999, attempt)
  assert.equal((await seller()).orders[0].held, true)
  assert.equal(await pay('processing', 99999), 'exception')
  assert.equal(await match(105000, 5000, 0), false)
  assert.equal(await match(105000, 5001, 0), true)
  const retry = { operation: randomUUID() }
  await pay('processing', 99999, retry)
  assert.equal(await pay('settled', 99999, attempt), 'exception')
  assert.equal(await pay('settled', 99999, retry), 'posted')
  assert.equal(await match(105000, 5001, 99999), true)
  await pay('reversed', 99999, retry)
  assert.equal(await match(105000, 5001, 0), true)
  await refund(99999)
  assert.equal(await match(105000, 105000, 0), true)
  assert.equal((await seller()).orders[0].state, 'refunded')
  assert.equal(await deliver(event(next, 'chargeback')), 'posted')
  assert.ok((await buyer()).cases.some((c) => c.kind === 'refund'))
  console.log(
    'Q5.3 partial 5001, failed transfer, hold, recovery 99999, reversal and full 105000 paise return matched, chargeback tracked',
  )

  const rate = { id: project, stars: 4, note: 'Clear scope' }
  await denied(other('rate', rate))
  await buyer('rate', rate)
  await denied(buyer('rate', rate))
  await seller('rate', rate)
  assert.deepEqual((await seller()).ratings, [{ stars: 4, count: 1 }])
  const review = (await seller()).reviews.find((r) => !r.mine).id
  await seller('reply', { id: review, note: 'Thank you' })
  await seller('challenge', { id: review, note: 'Please review' })
  const ticket = (await seller()).cases.find((c) => c.review === review).id
  const step = (who, cmd, version, id = ticket) => who(cmd, { id, version, note })
  await denied(step(other, 'attach', 1))
  await denied(step(buyer, 'claim', 1))
  assert.equal((await reviewer()).cases.find((c) => c.id === ticket).reason, null)
  await step(seller, 'attach', 1)
  await denied(step(reviewer, 'claim', 1))
  await step(reviewer, 'claim', 2)
  assert.match((await reviewer()).cases.find((c) => c.id === ticket).evidence, /Clear scope/)
  await step(reviewer, 'remove', 3)
  assert.deepEqual((await seller()).ratings, [])
  await step(buyer, 'appeal', 4)
  await denied(step(reviewer, 'claim', 5))
  await step(lead, 'claim', 5)
  await step(lead, 'retain', 6)
  await step(lead, 'closeCase', 7)
  await denied(step(seller, 'appeal', 8))
  assert.equal((await lead()).cases.find((c) => c.id === ticket).history.length, 7)
  assert.equal((await seller()).ratings[0].stars, 4)
  await buyer('report', { kind: 'unsafe', note: 'Unsafe location' })
  const urgent = (await buyer()).cases.find((c) => c.urgent)
  const urgentDelivery = async () => (await q(
    "select count(delivered)::int n from identity_private.outbox where kind='desk.urgent' and recipient=$1",
    [lead.id],
  )).n
  const previous = await urgentDelivery()
  assert.ok((await lead()).cases.some((c) => c.id === urgent.id && c.urgent))
  assert.equal(await urgentDelivery(), previous + 1)
  console.log('Q6.3 urgent alert delivered once to the independent lead inbox')
  await denied(step(reviewer, 'claim', 1, urgent.id))
  await denied(lead('claim', { id: urgent.id, version: 1, note }, 'aal1'))
  await step(lead, 'claim', 1, urgent.id)
  await step(lead, 'decide', 2, urgent.id)
  await step(lead, 'closeCase', 3, urgent.id)
  assert.ok(!JSON.stringify((await lead()).stats).includes('Unsafe'))
  assert.equal(
    (await q("select count(*)::int n from identity_private.outbox where kind like '%Unsafe%'")).n,
    0,
  )
  const report = { kind: 'abuse', note: 'Deposit request', request: randomUUID() }
  await other('report', report)
  // An inbox read that does not commit must leave delivery eligible for retry.
  await db.exec('begin')
  await q('update identity_private.outbox set delivered=now() where recipient=$1', [other.id])
  await db.exec('rollback')
  const notices = () =>
    q(
      'select count(*)::int n,count(delivered)::int delivered from identity_private.outbox where recipient=$1',
      [other.id],
    )
  assert.deepEqual(await notices(), { n: 1, delivered: 0 })
  await other('report', report)
  assert.deepEqual(await notices(), { n: 1, delivered: 1 })
  const abuse = (await other()).cases.find((c) => c.kind === 'abuse')
  await step(reviewer, 'claim', 1, abuse.id)
  await step(reviewer, 'escalate', 2, abuse.id)
  await denied(step(reviewer, 'claim', 3, abuse.id))
  await step(lead, 'claim', 3, abuse.id)
  assert.equal((await lead()).cases.find((c) => c.id === abuse.id).urgent, true)
  await q('update identity_private.accounts set updates=false where id=$1', [other.id])
  const existing = await notices()
  await other('report', { kind: 'support', note })
  assert.equal((await notices()).n, existing.n)
  await q('delete from auth.sessions where id=$1', [other.session])
  await assert.rejects(other(), /SESSION/)
  console.log(
    'Q5.4 eligibility, replies, rating removal, evidence privacy, appeal independence, urgent lead MFA, history, opt-out, expired session passed',
  )
} catch (e) {
  console.error(
    e.message,
    e.where,
    e.stack
      ?.split('\n')
      .filter((l) => l.includes('commerce.mjs'))
      .join('\n'),
  )
  process.exitCode = 1
} finally {
  await db.close()
}

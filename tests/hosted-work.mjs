// Manual only. Isolated development test inboxes, no delivery or admin credentials.
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { TOTP, Secret } from 'otpauth'
import assert from 'node:assert/strict'
const env = process.env
assert.ok(
  env.APP_ENV === 'development' &&
    env.NEXT_PUBLIC_SUPABASE_URL === 'https://qpzylmcazuakwklrhipc.supabase.co',
)
const ok = async (promise) => {
  const { data, error } = await promise
  if (error)
    throw Error(
      ['SHIFT_FULL', 'OVERLAP', 'STALE', 'INVALID', 'DENIED', 'CONFLICT', 'SESSION'].includes(error.message)
        ? error.message
        : error.code || 'AUTH',
    )
  return data
}
const clients = []
async function enter(f) {
  assert.ok(/^q2-[a-f0-9-]+@example\.invalid$/.test(f.email))
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  clients.push(db)
  const identity = (cmd = 'load', data = {}) =>
    ok(db.rpc('identity_v1', { cmd, payload: { request: randomUUID(), ...data } }))
  const call = (cmd = 'load', data = {}) =>
    ok(db.rpc('work_v1', { cmd, payload: { request: randomUUID(), ...data } }))
  const auth = await ok(db.auth.verifyOtp({ type: f.type ?? 'signup', token_hash: f.token_hash }))
  assert.ok(auth.user.id === f.id)
  if (!(await identity()).account.eligible)
    await identity('consent', { eligible: true, terms: 'dev-1', privacy: 'dev-1', version: 0 })
  return Object.assign(call, { db, identity })
}
const stamp = (h) => new Date(Date.now() + (5.5 + h) * 3600000).toISOString().slice(0, 16)
const gig = {
  kind: 'gig',
  area: 'gs-road',
  title: 'Synthetic Q3 catering drill',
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
async function check() {
  const [owner, staff, ...workers] = await Promise.all(JSON.parse(env.Q2_TEMP).map(enter))
  assert.equal(workers.length, 3)
  const team = (await owner.identity()).teams.find((x) => x.state === 'approved').id
  const factor = await ok(staff.db.auth.mfa.enroll({ factorType: 'totp', issuer: 'Skilleria' }))
  const code = new TOTP({ secret: Secret.fromBase32(factor.totp.secret) }).generate()
  await ok(staff.db.auth.mfa.challengeAndVerify({ factorId: factor.id, code }))
  assert.ok(!(await staff.identity()).authority)
  console.log('Q3 waiting for designated temporary MFA reviewer')
  for (let i = 0; i < 45 && !(await staff.identity()).authority; i++)
    await new Promise((resolve) => setTimeout(resolve, 2000))
  assert.equal((await staff.identity()).authority, 'reviewer')
  await assert.rejects(workers[0]('draft', { team, terms: gig }), /DENIED/)
  const post = async (terms) => {
    await owner('draft', { team, terms })
    const job = (await owner()).jobs.find((j) => j.state === 'draft').id
    await owner('submitJob', { job, version: 1 })
    await staff('approve', { job, version: 2, note: 'Verified synthetic terms' })
    return job
  }
  const job = await post(gig)
  const apply = async (w, job) => {
    await w('apply', { job, version: 3 })
    return (await w()).apps.find((a) => a.job === job).id
  }
  const apps = await Promise.all(workers.map((w) => apply(w, job)))
  await Promise.all(apps.map((app) => owner('offer', { app, job, version: 1 })))
  const requests = apps.map((app) => ({ app, job, version: 2, request: randomUUID(), consent: true }))
  const results = await Promise.allSettled(workers.map((w, i) => w('acceptOffer', requests[i])))
  const i = results.findIndex((x) => x.status === 'rejected')
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 2)
  assert.equal(results[i].reason.message, 'SHIFT_FULL')
  const k = (i + 1) % 3
  await workers[k]('acceptOffer', requests[k])
  const read = async () => (await owner()).apps.filter((a) => a.job === job)
  assert.equal((await read()).filter((a) => a.state === 'accepted').length, 2)
  assert.equal(
    (await read()).find((a) => a.id === apps[k]).events.filter((e) => e.cmd === 'acceptOffer').length,
    1,
  )
  await owner('reserve', { app: apps[i], job, version: 2 })
  await workers[k]('withdrawApp', { app: apps[k], job, version: 3, note: 'Change in availability' })
  assert.equal((await read()).find((a) => a.id === apps[i]).state, 'reserve')
  await owner('offer', { app: apps[i], job, version: 3 })
  await workers[i]('acceptOffer', { app: apps[i], job, version: 4, consent: true })
  assert.equal((await read()).filter((a) => a.state === 'accepted').length, 2)
  console.log(
    'Q3 hosted three independent sessions, two seats, one SHIFT_FULL, replay and explicit reserve acceptance passed',
  )
  const one = await post({ ...gig, seats: 1, start: stamp(9), end: stamp(12), payDate: stamp(14) })
  const ids = await Promise.all(workers.slice(0, 2).map((w) => apply(w, one)))
  for (const app of ids) await owner('offer', { job: one, app, version: 1 })
  const last = await Promise.allSettled(
    ids.map((app, n) => workers[n]('acceptOffer', { job: one, app, version: 2, consent: true })),
  )
  assert.equal(last.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal(last.find((x) => x.status === 'rejected').reason.message, 'SHIFT_FULL')
  const conflict = await post({ ...gig, title: 'Synthetic Q3 second shift' })
  const same = await apply(workers[i], conflict)
  await owner('offer', { job: conflict, app: same, version: 1 })
  await assert.rejects(
    workers[i]('acceptOffer', { job: conflict, app: same, version: 2, consent: true }),
    /OVERLAP/,
  )
  const edit = await Promise.allSettled(
    ['pause', 'pause'].map((cmd) => owner(cmd, { job: conflict, version: 3 })),
  )
  assert.equal(edit.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal(edit.find((x) => x.status === 'rejected').reason.message, 'STALE')
  assert.equal((await staff()).apps.length, 0)
  console.log('Q3 hosted last place, overlap, competing edits and no staff pipeline passed')
  const day = 8 - (new Date(stamp(2) + 'Z').getUTCDay() || 7)
  const terms = {
    ...gig,
    title: 'Synthetic Q3 professional',
    kind: 'full-time',
    seats: 1,
    start: stamp(day * 24 + 2),
    end: stamp(day * 24 + 7),
    pay: 3000000,
    maxPay: 4500000,
    cycle: 'Monthly',
    unit: 'month',
    workplace: 'Office',
    probation: 'One month',
    benefits: 'Transport',
  }
  for (const key of ['urgent', 'payDate', 'cutoff', 'travel', 'break']) delete terms[key]
  const salary = await post(terms),
    app = await apply(workers[k], salary)
  const act = (who, cmd, version, data = {}) => who(cmd, { job: salary, app, version, ...data })
  await act(owner, 'interview', 1, { meeting: stamp(0.5) })
  await act(workers[k], 'interviewYes', 2)
  await act(owner, 'offer', 3)
  await act(owner, 'offer', 4, { terms: { ...terms, pay: 4000000 } })
  await act(workers[k], 'acceptOffer', 5, { consent: true })
  await act(owner, 'hire', 6)
  const hired = (await workers[k]()).apps.find((x) => x.id === app)
  assert.equal(hired.state, 'hired')
  assert.equal(hired.agreed.pay, 4000000)
  assert.equal(hired.shifts.length, 0)
  console.log('Q3 hosted salaried interview and second offer hire passed')
}
try {
  await check()
} catch (e) {
  console.error(
    'Q3 hosted failed',
    /^[a-zA-Z_0-9]{1,32}$/.test(e.message) ? e.message : 'assertion',
    e.stack?.match(/hosted-work.mjs:\d+/g),
  )
  process.exitCode = 1
} finally {
  await Promise.all(clients.map((c) => c.auth.signOut({ scope: 'local' })))
}

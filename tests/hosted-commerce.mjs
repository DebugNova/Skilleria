// Manual Q5 only. The operator supplies four temporary synthetic accounts via the runner environment.
// Do not save fixtures or put hosted credentials in CI.
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { Secret, TOTP } from 'otpauth'
const env = process.env
assert.ok(
  env.APP_ENV === 'development' &&
    env.NEXT_PUBLIC_SUPABASE_URL === 'https://qpzylmcazuakwklrhipc.supabase.co',
)
const clients = []
const ok = async (r) => {
  const { data, error } = await r
  if (error)
    throw Error(
      ['STALE', 'DENIED', 'INVALID', 'EXPIRED', 'CONFLICT', 'SESSION', 'LIMIT', 'OVERLAP'].includes(
        error.message,
      )
        ? error.message
        : error.code || 'AUTH',
    )
  return data
}
async function enter({ id, password }) {
  assert.match(id, /^[0-9a-f-]{36}$/)
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  clients.push(client)
  const auth = await ok(client.auth.signInWithPassword({ email: 'q5-' + id + '@example.invalid', password }))
  assert.ok(auth.user.id === id)
  const rpc =
    (name) =>
    (cmd = 'load', data = {}) =>
      ok(client.rpc(name, { cmd, payload: { request: randomUUID(), ...data } }))
  const identity = rpc('identity_v1')
  if (!(await identity()).account.eligible)
    await identity('consent', { eligible: true, terms: 'dev-1', privacy: 'dev-1', version: 0 })
  return Object.assign(rpc('commerce_v1'), { identity, client })
}
async function until(ready) {
  for (let attempt = 0; attempt < 90; attempt++) {
    if (await ready()) return
    await new Promise((r) => setTimeout(r, 2000))
  }
  throw Error('TIMEOUT')
}
async function mfa(user) {
  const factor = await ok(user.client.auth.mfa.enroll({ factorType: 'totp', issuer: 'Skilleria' }))
  const code = new TOTP({ secret: Secret.fromBase32(factor.totp.secret) }).generate()
  await ok(user.client.auth.mfa.challengeAndVerify({ factorId: factor.id, code }))
  assert.ok(!(await user.identity()).authority)
}
try {
  const accounts = JSON.parse(env.Q5_TEMP)
  delete env.Q5_TEMP
  assert.equal(accounts.length, 4)
  const [buyer, seller, reviewer, lead] = await Promise.all(accounts.map(enter))
  await Promise.all([mfa(reviewer), mfa(lead)])
  console.log('Awaiting isolated MFA assignment and synthetic team and project')
  await until(
    async () =>
      (await lead.identity()).authority === 'lead' && (await reviewer.identity()).authority === 'reviewer',
  )
  const { plans, projects } = await buyer()
  const args = { team: plans[0].team, expected: 49900, price: 'test-1', consent: true }
  await assert.rejects(seller('order', args), /DENIED/)
  const results = await Promise.allSettled([buyer('order', args), buyer('order', args)])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal((await buyer()).orders.length, 1)
  assert.equal((await buyer()).plans[0].state, 'free')
  console.log('One pending order. Awaiting private synthetic event replay')
  await until(async () => (await buyer()).plans[0].state === 'active')
  assert.equal((await seller()).orders.length, 0)
  const id = projects[0].project
  const rate = { id, stars: 4, note: 'Clear instructions' }
  await assert.rejects(reviewer('rate', rate), /DENIED/)
  await buyer('rate', rate)
  await assert.rejects(buyer('rate', rate), /CONFLICT/)
  await seller('rate', rate)
  const review = (await seller()).reviews.find((x) => !x.mine).id
  await seller('reply', { id: review, note: 'Thank you' })
  await seller('challenge', { id: review, note: 'Review requested' })
  const ticket = (await seller()).cases[0].id
  const step = (who, cmd, version) => who(cmd, { id: ticket, version, note: 'Review evidence' })
  await step(seller, 'attach', 1)
  assert.ok(!(await reviewer()).cases[0].reason)
  await step(reviewer, 'claim', 2)
  await step(reviewer, 'remove', 3)
  assert.equal((await seller()).ratings.length, 0)
  await step(buyer, 'appeal', 4)
  await assert.rejects(step(reviewer, 'claim', 5), /DENIED/)
  await step(lead, 'claim', 5)
  await step(lead, 'retain', 6)
  await step(lead, 'closeCase', 7)
  assert.equal((await seller()).ratings[0].count, 1)
  await buyer('report', { kind: 'harassment', note: 'Safety report' })
  assert.ok(!(await reviewer()).cases.some((c) => c.urgent))
  assert.ok((await lead()).cases.some((c) => c.urgent))
  console.log(
    'Hosted Q5 order race, entitlement, review removal, independent appeal and urgent routing passed',
  )
} catch (e) {
  console.error(
    'Hosted Q5 failed',
    /^[A-Za-z_0-9]{1,40}$/.test(e.message) ? e.message : 'assertion',
    e.stack?.match(/hosted-commerce\.mjs:\d+/g),
  )
  process.exitCode = 1
} finally {
  await Promise.all(clients.map((c) => c.auth.signOut({ scope: 'local' })))
}

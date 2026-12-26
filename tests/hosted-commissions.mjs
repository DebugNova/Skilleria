// Manual Q4 only. The operator supplies five temporary synthetic accounts via the runner environment.
// Do not save fixtures or put hosted credentials in CI.
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { Secret, TOTP } from 'otpauth'
import { journeys } from './commission-scenarios.mjs'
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
  const auth = await ok(client.auth.signInWithPassword({ email: 'q4-' + id + '@example.invalid', password }))
  assert.ok(auth.user.id === id)
  const rpc =
    (name) =>
    (cmd = 'load', data = {}) =>
      ok(client.rpc(name, { cmd, payload: { request: randomUUID(), ...data } }))
  const identity = rpc('identity_v1')
  if (!(await identity()).account.eligible)
    await identity('consent', { eligible: true, terms: 'dev-1', privacy: 'dev-1', version: 0 })
  return Object.assign(rpc('commission_v1'), { identity, client })
}
try {
  const accounts = JSON.parse(env.Q4_TEMP)
  delete env.Q4_TEMP
  assert.equal(accounts.length, 5)
  const participants = await Promise.all(accounts.map(enter))
  const staff = participants[4]
  const factor = await ok(staff.client.auth.mfa.enroll({ factorType: 'totp', issuer: 'Skilleria' }))
  const code = new TOTP({ secret: Secret.fromBase32(factor.totp.secret) }).generate()
  await ok(staff.client.auth.mfa.challengeAndVerify({ factorId: factor.id, code }))
  assert.ok(!(await staff.identity()).authority)
  console.log('Q4 awaiting isolated factor assignment')
  for (let i = 0; i < 60 && !(await staff.identity()).authority; i++)
    await new Promise((r) => setTimeout(r, 2000))
  assert.equal((await staff.identity()).authority, 'reviewer')
  await journeys(participants, () => ok(staff.client.rpc('commission_board_v1')))
  console.log('Q4 hosted HTTPS journeys passed')
} catch (e) {
  console.error(
    'Q4 hosted failed',
    /^[A-Za-z_0-9]{1,40}$/.test(e.message) ? e.message : 'assertion',
    e.stack?.match(/(?:hosted-commissions|commission-scenarios)\.mjs:\d+/g),
  )
  process.exitCode = 1
} finally {
  await Promise.all(clients.map((c) => c.auth.signOut({ scope: 'local' })))
}

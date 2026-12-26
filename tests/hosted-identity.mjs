// Explicit development run only. Synthetic one-time links are supplied in memory.
import { serve } from './server.mjs'
import { chromium } from 'playwright-core'
import { createClient } from '@supabase/supabase-js'
import { randomBytes, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { TOTP, Secret } from 'otpauth'
const env = process.env
assert.ok(
  env.APP_ENV === 'development' &&
    env.NEXT_PUBLIC_SUPABASE_URL === 'https://qpzylmcazuakwklrhipc.supabase.co',
)
const client = () =>
  createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
const db = client(),
  second = client()
const random = () => randomBytes(32).toString('hex')
const rpc = (c, cmd, payload = {}) => c.rpc('identity_v1', { cmd, payload })
const ok = async (promise) => {
  const { data, error } = await promise
  if (error) throw Error(error.code || 'AUTH')
  return data
}
const get = async (c = db) => ok(rpc(c, 'load'))
const send = async (cmd, data = {}, team) =>
  ok(
    rpc(db, cmd, {
      ...data,
      request: randomUUID(),
      version: (await get()).account.version,
      team: team?.id,
      teamVersion: team?.version,
    }),
  )
const verify = async (c, fixture, type) => {
  assert.ok(/^q2-[a-f0-9-]+@example\.invalid$/.test(fixture.email))
  const user = await ok(c.auth.verifyOtp({ token_hash: fixture.token_hash, type }))
  assert.ok(user.session && user.user.id === fixture.id)
  return user
}
async function check() {
  const [entry, other] = JSON.parse(env.Q2_TEMP)
  const type = process.argv[2]
  if (type === 'recovery') {
    await verify(db, entry, type)
    const password = random()
    await ok(db.auth.updateUser({ password }))
    await ok(second.auth.signInWithPassword({ email: entry.email, password }))
    assert.ok((await get(second)).account.id === entry.id)
    const access = (await second.auth.getSession()).data.session.access_token
    await ok(db.auth.signOut({ scope: 'others' }))
    const stale = await fetch(env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/rpc/identity_v1', {
      method: 'POST',
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        authorization: 'Bearer ' + access,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cmd: 'load', payload: {} }),
    })
    assert.ok(!stale.ok && (await stale.json()).message === 'SESSION')
    assert.ok((await get()).account.id === entry.id)
    assert.ok((await second.auth.verifyOtp({ token_hash: entry.token_hash, type })).error)
    if (process.argv.includes('--browser')) {
      const server = await serve('hosted-identity')
      const browser = await chromium.launch()
      try {
        const p = await browser.newPage()
        p.setDefaultTimeout(20000)
        await p.goto(server.url + '/login')
        await p.locator('[name=email]').fill(entry.email)
        await p.locator('[name=password]').fill(password)
        const click = (name) => p.getByRole('button', { name, exact: true }).click()
        await click('Sign in')
        await p.locator('.identity form').first().waitFor()
        await p.waitForURL(server.url + '/dashboard')
        await p.getByText('I am 18 or older').waitFor()
        for (const box of await p.getByRole('checkbox').all()) await box.check()
        await click('Get started')
        await p.locator('[name=skills]').fill('Synthetic design')
        await click('Save changes')
        await p.getByText('Saved', { exact: true }).waitFor()
        await p.reload()
        assert.ok((await p.locator('[name=skills]').inputValue()) === 'Synthetic design')
        await p.goto(server.url + '/settings')
        await p.locator('[name=marketing]').check()
        await click('Save changes')
        await p.waitForFunction(() => !document.querySelector('fieldset').disabled)
        await click('Withdraw sharing and communication consent')
        await p.waitForFunction(() => !document.querySelector('[name=marketing]').checked)
        await p.getByText('I understand I will lose access').click()
        await click('Request account closure')
        await p.getByText('Closure requested').waitFor()
        assert.ok((await ok(rpc(db, 'export'))).account.closure)
        await click('Sign out')
        await p.waitForURL(server.url + '/login')
        assert.ok(!server.logs().includes(entry.email))
        console.log('Hosted browser sign-in, consent, save, reload, withdrawal, closure and sign-out passed')
      } finally {
        await browser.close()
        await server.close()
      }
    }
    console.log(
      'Recovery, password sign-in, single use, live session and immediate second-session denial passed',
    )
    return
  }
  await verify(db, entry, 'signup')
  await send('consent', { eligible: true, terms: 'dev-1', privacy: 'dev-1' })
  if (type === 'reviewer') {
    const factor = await ok(db.auth.mfa.enroll({ factorType: 'totp', issuer: 'Skilleria' }))
    const code = new TOTP({ secret: Secret.fromBase32(factor.totp.secret) }).generate()
    await ok(db.auth.mfa.challengeAndVerify({ factorId: factor.id, code }))
    assert.ok(!(await get()).authority)
    console.log('Hosted TOTP challenge passed. MFA alone confers no staff role.')
    let ws
    for (let tries = 0; tries < 45; tries++) {
      ws = await get()
      if (ws.authority) break
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }
    assert.equal(ws.authority, 'reviewer')
    const org = ws.queue.find((t) => t.label === 'Synthetic Q2' && t.claimable)
    assert.ok(org)
    await send('claim', {}, org)
    ws = await get()
    const file = ws.files.find((f) => f.team === org.id)
    assert.ok(file)
    assert.ok((await ok(rpc(db, 'read', { id: file.id, request: randomUUID() }))).body)
    await send(
      'review',
      { state: 'approved', reason: 'Synthetic exercise only' },
      ws.queue.find((t) => t.id === org.id),
    )
    assert.ok((await rpc(db, 'read', { id: file.id, request: randomUUID() })).error)
    assert.ok((await get()).audit.some((a) => a.command === 'review'))
    console.log('Assigned MFA review, document expiry and audit passed')
    return
  }
  await verify(second, other, 'signup')
  await ok(
    rpc(second, 'consent', {
      eligible: true,
      terms: 'dev-1',
      privacy: 'dev-1',
      request: randomUUID(),
      version: 0,
    }),
  )
  await send('profile', {
    profile: {
      name: 'Synthetic',
      skills: 'Design',
      availability: 'Monday',
      locality: 'dispur',
      education: 'Private',
    },
    visible: ['skills'],
  })
  const key = random(),
    guest = client()
  await send('share', { secret: key, days: 1 })
  const read = () => ok(guest.rpc('passport_v1', { secret: key }))
  assert.deepEqual(await read(), { skills: 'Design' })
  const link = (await get()).shares[0]
  await send('revoke', { id: link.id })
  assert.equal(await read(), null)
  await send('role', { role: 'recruiter' })
  await send('create', { label: 'Synthetic Q2' })
  const team = async () => (await get()).teams[0]
  const invite = random()
  await send('invite', { secret: invite, email: other.email }, await team())
  await ok(rpc(second, 'accept', { secret: invite, version: 1, request: randomUUID() }))
  assert.ok((await get(second)).teams.length === 1)
  await send('evidence', { mime: 'text/plain', body: 'Synthetic authority letter' }, await team())
  await send('submit', { authorized: true }, await team())
  const doc = (await get()).files[0]
  assert.ok((await rpc(second, 'read', { id: doc.id, request: randomUUID() })).error)
  await send('remove', { id: other.id }, await team())
  assert.ok(!(await get(second)).teams.length)
  await send('role', { role: 'worker' })
  assert.equal((await get()).account.profile.skills, 'Design')
  const exported = await ok(rpc(second, 'export'))
  assert.ok(!exported.documents && !exported.memberships)
  assert.ok((await rpc(guest, 'load')).error)
  console.log(
    'Hosted profile, sharing, invitations, file denial, membership revocation, export and role switching passed',
  )
}
try {
  await check()
} catch (e) {
  console.error(
    'Hosted identity failed',
    /^[a-z_0-9]{1,50}$/i.test(e.message) ? e.message : 'assertion',
    e.stack?.match(/hosted-identity.mjs:\d+/g),
  )
  process.exitCode = 1
} finally {
  await Promise.all([db.auth.signOut(), second.auth.signOut()])
}

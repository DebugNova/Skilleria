import assert from 'node:assert/strict'
import { randomUUID, randomBytes } from 'node:crypto'
import { freshDatabase } from '../scripts/database.mjs'

const db = await freshDatabase()
const query = async (sql, args = []) => (await db.query(sql, args)).rows[0]
const secret = () => randomBytes(32).toString('hex')
const as = async (user, aal = 'aal1') => {
  await db.exec('reset role')
  await query("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({ sub: user?.id, session_id: user?.session, aal }),
  ])
  await db.exec('set role ' + (user ? 'authenticated' : 'anon'))
}
const rpc = async (cmd, payload = {}) =>
  (await query('select public.identity_v1($1,$2) as data', [cmd, payload])).data
const load = () => rpc('load')
const run = async (cmd, data = {}, team) =>
  rpc(cmd, {
    version: (await load()).account.version,
    request: randomUUID(),
    team: team?.id,
    teamVersion: team?.version,
    ...data,
  })
const current = async () => {
  const w = await load()
  return w.teams[0] || w.queue?.[0]
}
const act = async (cmd, data) => run(cmd, data, await current())
const share = async (key) => (await query('select public.passport_v1($1) as data', [key])).data
async function setup(authority) {
  const user = {
    id: randomUUID(),
    session: randomUUID(),
    email: randomUUID() + '@example.invalid',
    factor: randomUUID(),
  }
  await db.exec('reset role')
  await query('insert into auth.users values($1,$2,now(),null,null)', [user.id, user.email])
  await query('insert into auth.sessions values($1,$2,null,$3)', [user.session, user.id, user.factor])
  await as(user)
  await assert.rejects(run('role', { role: 'worker' }), /CONSENT/)
  await assert.rejects(run('consent', { eligible: true }), /INVALID/)
  await run('consent', { eligible: true, terms: 'dev-1', privacy: 'dev-1' })
  if (authority) {
    await db.exec('reset role')
    await query('insert into auth.mfa_factors values($1,$2,$3)', [user.factor, user.id, 'verified'])
    await query('insert into identity_private.staff values($1,$2,$3)', [user.id, authority, user.factor])
  }
  return user
}
try {
  const owner = await setup('reviewer'),
    peer = await setup(),
    outsider = await setup(),
    reviewer = await setup('reviewer'),
    lead = await setup('lead')
  await as()
  await assert.rejects(load(), { code: '42501' })
  for (const user of [null, peer, reviewer]) {
    await as(user)
    for (const table of [
      'staff',
      'accounts',
      'documents',
      'members',
      'shares',
      'audit',
      'reports',
      'outbox',
    ]) {
      for (const sql of ['select * from ', 'delete from ', 'insert into ', 'update ']) {
        await assert.rejects(
          query(
            sql +
              'identity_private.' +
              table +
              (sql[0] === 'i'
                ? ' default values'
                : sql[0] === 'u'
                  ? ' set ' +
                    {
                      staff: 'authority',
                      accounts: 'version',
                      members: 'revoked',
                      documents: 'body',
                      shares: 'scope',
                      audit: 'command',
                      reports: 'reason',
                      outbox: 'kind',
                    }[table] +
                    '=default'
                  : ''),
          ),
          { code: '42501' },
        )
      }
    }
  }
  await as(owner, 'aal2')
  const profile = {
    name: 'Synthetic',
    skills: 'Cooking',
    education: 'Private college',
    locality: 'dispur',
    areas: 'Beltola',
    availability: 'Weekends',
  }
  await assert.rejects(run('profile', { profile: { ...profile, phone: 'private' }, visible: [] }), /INVALID/)
  await assert.rejects(
    run('profile', { profile: { ...profile, skills: 'email@example.invalid' }, visible: ['skills'] }),
    /PRIVATE/,
  )
  const first = {
    profile,
    visible: ['skills'],
    request: randomUUID(),
    version: (await load()).account.version,
  }
  await run('profile', first)
  await run('profile', first)
  await assert.rejects(run('profile', { ...first, visible: [] }), /CONFLICT/)
  await assert.rejects(run('profile', { ...first, request: randomUUID() }), /STALE/)
  assert.deepEqual((await load()).preview, { skills: 'Cooking' })
  await assert.rejects(run('role', { role: 'lead' }))
  await run('role', { role: 'recruiter' })
  const key = secret()
  await run('share', { days: 1, secret: key })
  const link = (await load()).shares[0]
  await as()
  assert.deepEqual(await share(key), { skills: 'Cooking' })
  await as(outsider)
  await assert.rejects(run('revoke', { id: link.id }), /DENIED/)
  assert.deepEqual((await load()).account.profile, {})
  await as(owner, 'aal2')
  await run('profile', { profile, visible: ['skills', 'name'] })
  assert.deepEqual(await share(key), { skills: 'Cooking' })
  await run('revoke', { id: link.id })
  assert.equal(await share(key), null)
  const expired = secret()
  await run('share', { days: 1, secret: expired })
  await db.exec("reset role;update identity_private.shares set expires=now()-interval '1 hour'")
  await as(owner, 'aal2')
  assert.equal(await share(expired), null)
  const file = { mime: 'text/plain', body: 'Test document' }
  for (const invalid of [
    { mime: 'image/png' },
    { body: '<script>' },
    { body: 'A'.repeat(65537) },
    { body: '' },
  ]) {
    await assert.rejects(run('resume', { ...file, ...invalid }))
  }
  await run('resume', file)
  const resume = (await load()).files[0]
  await run('create', { label: 'Q2 test' })
  const team = await current()
  const invite = secret(),
    old = secret()
  await act('invite', { email: peer.email, secret: old })
  await db.exec("reset role;update identity_private.invites set expires=now()-interval '1 hour'")
  await as(peer)
  await assert.rejects(run('accept', { secret: old }), /EXPIRED/)
  await as(owner)
  await act('invite', { email: peer.email, secret: invite })
  await as(outsider)
  await assert.rejects(run('accept', { secret: invite }), /EXPIRED/)
  await as(peer)
  await run('accept', { secret: invite })
  await assert.rejects(run('accept', { secret: invite }), /EXPIRED/)
  await run('role', { role: 'recruiter' })
  assert.equal((await current()).id, team.id)
  await assert.rejects(act('submit', { authorized: true }), /DENIED/)
  await as(owner, 'aal2')
  await act('evidence', file)
  const evidence = (await load()).files.find((x) => x.team)
  await act('submit', { authorized: true })
  await assert.rejects(act('claim'), /DENIED/)
  await assert.rejects(act('review', { state: 'approved', reason: 'Self review' }), /DENIED/)
  await as(peer)
  const stale = await current()
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  await as(outsider)
  await assert.rejects(run('read', { id: resume.id }), /DENIED/)
  await run('report', { team: team.id, reason: 'Synthetic case' })
  await as(reviewer)
  await assert.rejects(run('claim', {}, stale), /DENIED/)
  await as(reviewer, 'aal2')
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  await act('claim')
  await act('escalate', { id: (await load()).reports[0].id, reason: 'Needs review' })
  await assert.rejects(run('read', { id: resume.id }), /DENIED/)
  assert.equal((await run('read', { id: evidence.id })).body, file.body)
  await act('review', { state: 'changes', reason: 'Need letter' })
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  await as(owner)
  await act('submit', { authorized: true })
  await as(reviewer, 'aal2')
  await act('claim')
  await assert.rejects(act('review', { state: 'rejected' }), /INVALID/)
  await act('review', { state: 'approved', reason: 'Letter checked' })
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  await as(owner)
  assert.equal((await current()).state, 'approved')
  await assert.rejects(act('remove', { id: owner.id }), /DENIED/)
  await act('remove', { id: peer.id })
  await run('role', { role: 'worker' })
  assert.deepEqual((await load()).account.profile, profile)
  await as(peer)
  assert.equal((await load()).teams.length, 0)
  await assert.rejects(run('evidence', file, stale), /DENIED/)
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  assert.equal((await rpc('export')).memberships, null)
  await db.exec("reset role;update identity_private.teams set valid_until=now()-interval '1 hour'")
  await as(reviewer, 'aal2')
  assert.equal((await current()).state, 'expired')
  await act('review', { state: 'expired', reason: 'Validity ended' })
  await as(owner)
  const reinvite = secret()
  await act('invite', { email: peer.email, secret: reinvite })
  await as(peer)
  await run('accept', { secret: reinvite })
  await as(owner)
  await act('transfer', { id: peer.id })
  assert.equal((await current()).owner, false)
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  await as(peer)
  assert.equal((await current()).owner, true)
  assert.equal((await current()).state, 'draft')
  await assert.rejects(run('read', { id: evidence.id }), /DENIED/)
  await assert.rejects(act('submit', { authorized: true }), /INVALID/)
  await as(owner)
  await act('leave')
  await run('discard', { id: resume.id })
  await assert.rejects(run('read', { id: resume.id }), /DENIED/)
  const count = (await load()).messages.length
  await run('seen')
  assert.equal((await load()).messages.length, count)
  assert.ok((await load()).messages.every((m) => m.seen))
  await as(lead, 'aal2')
  await assert.rejects(run('restrict', { id: lead.id, restricted: true, reason: 'Self test' }), /DENIED/)
  await assert.rejects(run('restrict', { id: peer.id, restricted: true, reason: 'Q2 test' }), /DENIED/)
  const desk = async (cmd, data = {}) =>
    (await query('select public.commerce_v1($1,$2) as data', [cmd, { request: randomUUID(), ...data }])).data
  await as(reviewer, 'aal2')
  await desk('suspend', { id: peer.id, note: 'Example restriction' })
  await as(peer)
  assert.equal((await load()).account.restricted, false)
  await as(lead, 'aal2')
  await desk('approve', { id: (await desk('load')).approvals[0].id, note: 'Independent check' })
  await as(peer)
  await assert.rejects(run('role', { role: 'worker' }), /DENIED/)
  await as(outsider)
  await run('preferences', { updates: true, marketing: true, locale: 'as' })
  await run('withdraw')
  assert.equal((await load()).account.marketing, false)
  await run('close', { confirm: true })
  await assert.rejects(run('preferences', { marketing: true, updates: true, locale: 'en' }), /DENIED/)
  const data = await rpc('export')
  assert.ok(data.account.closure)
  assert.equal(data.reports.length, 1)
  assert.equal(data.documents, null)
  assert.equal(JSON.stringify(data).includes(owner.email), false)
  await db.exec('reset role')
  await query('delete from auth.sessions where id=$1', [peer.session])
  await as(peer)
  await assert.rejects(load(), /SESSION/)
  console.log(
    'Q2 restricted SQL, consent, versioning, isolation, sharing, uploads, MFA, review, team, reports, closure and revocation passed',
  )
} catch (e) {
  console.error(
    e.message,
    e.where || '',
    e.stack
      ?.split('\n')
      .filter((x) => x.includes('tests/identity'))
      .join('\n'),
  )
  process.exitCode = 1
} finally {
  await db.close()
}

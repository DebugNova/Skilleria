import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export const stamp = (h) => new Date(Date.now() + (h + 5.5) * 3600000).toISOString().slice(0, 16)
export const photo = { rgb: 'AQID', width: 1, height: 1 }
export const service = {
  title: 'Synthetic cleaning',
  basis: 'Per visit',
  category: 'cleaning',
  areas: ['dispur', 'beltola'],
  rate: 50000,
  buffer: 15,
  start: stamp(-2),
  end: stamp(48),
  pause: stamp(6),
  resume: stamp(7),
}
export const request = {
  title: 'Room cleaning',
  category: 'cleaning',
  area: 'dispur',
  scope: 'Dust surfaces',
  expires: stamp(0.18),
  start: stamp(0.4),
  end: stamp(2),
}
export const quote = {
  scope: 'Dust surfaces',
  exclusions: 'Outside',
  base: 40000,
  materials: 5000,
  visit: 5500,
  expires: stamp(0.15),
  start: stamp(0.4),
  end: stamp(2),
}
export const brief = {
  title: 'Design a poster',
  scope: 'Two designs',
  skills: 'Layout',
  budget: 120000,
  deadline: stamp(48),
  expires: stamp(4),
  ownership: 'Client on approval',
  confidentiality: 'Private',
}
export const proposal = {
  scope: 'Two posters',
  exclusions: 'Printing',
  portfolio: 'Synthetic samples',
  availability: 'Weekdays',
  expires: stamp(3),
  total: 100000,
  plan: [
    { title: 'Draft', rate: 30000, due: stamp(12), limit: 1 },
    { title: 'Poster', rate: 70000, due: stamp(24), limit: 1 },
  ],
}
const single = async (promises) => {
  const results = await Promise.allSettled(promises)
  assert.equal(
    results.filter((x) => x.status === 'fulfilled').length,
    1,
    results.map((x) => x.reason?.message).join(','),
  )
  return results.find((x) => x.status === 'rejected').reason
}
export async function journeys([buyer, a, b, other, staff], board, q) {
  const add = async (person, title) => {
    await person('offerService', { terms: { ...service, title }, credential: 'Private training' })
    const s = (await person()).services.find((x) => x.mine)
    assert.ok(!(await board()).services.some((x) => x.id === s.id))
    const approve = { service: s.id, version: s.version, note: 'Checked synthetic scope and training' }
    await assert.rejects(person('approveService', approve), /DENIED/)
    await staff('approveService', approve)
    return { id: s.id, version: 2 }
  }
  const A = await add(a, 'Synthetic provider A'),
    B = await add(b, 'Synthetic provider B')
  assert.ok(!JSON.stringify(await board()).includes('Private training'))
  const project = async (who, id) => (await who()).projects.find((x) => x.id === id)
  const create = async (who, title, services = [A], terms = request) => {
    await who('requestQuotes', {
      terms: { ...terms, title },
      address: 'Private synthetic destination',
      services,
      consent: true,
      file: photo,
    })
    return (await who()).projects.find((x) => x.terms.title === title)
  }
  const key = (j, bid = j.winner) => ({
    project: j.id,
    bid: bid ?? undefined,
    version: j.version,
    consent: true,
  })
  const send = async (who, id, cmd, data = {}) => who(cmd, { ...key(await project(who, id)), ...data })
  const bid = async (who, j, terms = quote) => {
    const t = (await project(who, j.id)).bids[0]
    await who('bid', { ...key(j, t.id), bidVersion: t.version, terms })
    return { ...key(j, t.id), bidVersion: t.version + 1 }
  }
  const j = await create(buyer, 'Compare', [A, B])
  assert.equal((await project(a, j.id)).address, null)
  assert.deepEqual(await a('preview', { file: j.photo }), photo)
  await assert.rejects(other('preview', { file: j.photo }), /DENIED/)
  const qa = await bid(a, j),
    qb = await bid(b, j, { ...quote, base: 50000 })
  assert.equal((await project(buyer, j.id)).bids.length, 2)
  assert.equal((await project(a, j.id)).bids.length, 1)
  await assert.rejects(other('award', qa), /DENIED/)
  await assert.rejects(buyer('award', { ...qa, total: 1 }), /INVALID/)
  if (q) {
    await q(
      `update commission_private.bids set offers=jsonb_set(offers,'{0,expires}',to_jsonb($1::text)) where id=$2`,
      [stamp(-1), qb.bid],
    )
    await assert.rejects(buyer('award', qb), /EXPIRED/)
    await bid(b, j, { ...quote, base: 49000 })
  }
  const win = { ...qa, request: randomUUID() }
  await buyer('award', win)
  await buyer('award', win)
  await assert.rejects(buyer('award', { ...win, consent: false }), /CONFLICT/)
  assert.equal((await project(a, j.id)).address, 'Private synthetic destination')
  assert.ok(!JSON.stringify(await b()).includes('Private synthetic destination'))
  await assert.rejects(b('preview', { file: j.photo }), /DENIED/)
  assert.equal((await project(buyer, j.id)).summary.total, 50500)
  await send(a, j.id, 'confirmBooking')
  await send(buyer, j.id, 'remind')
  const c = await create(other, 'Overlap')
  await assert.rejects(bid(a, c, { ...quote, start: stamp(2.2), end: stamp(3) }), /OVERLAP/)
  await assert.rejects(bid(a, c, { ...quote, start: stamp(5.5), end: stamp(6.1) }), /OVERLAP/)
  const later = { ...quote, start: stamp(3), end: stamp(4) }
  const rival = await create(buyer, 'Second booking')
  const ca = await bid(a, c, later),
    ra = await bid(a, rival, later)
  // Compete for the very slot proposed in a pending reschedule after both parties saw it free.
  const original = q && (await q('select slot::text from commission_private.projects where id=$1', [j.id]))
  if (q) await send(buyer, j.id, 'move', { terms: later })
  assert.match((await single([other('award', ca), buyer('award', ra)])).message, /OVERLAP/)
  assert.ok((await staff()).issues.some((i) => i.kind === 'conflict'))
  if (q) {
    await assert.rejects(send(a, j.id, 'agree'), /OVERLAP/)
    assert.deepEqual(
      await q('select slot::text from commission_private.projects where id=$1', [j.id]),
      original,
    )
    await send(a, j.id, 'declineChange')
  }
  await assert.rejects(send(buyer, j.id, 'move', { terms: later }), /OVERLAP/)
  assert.equal((await project(buyer, j.id)).changes.length, 0)
  await send(a, j.id, 'move', { terms: { start: stamp(0.38), end: stamp(1.7) } })
  await assert.rejects(send(a, j.id, 'agree'), /DENIED/)
  await send(buyer, j.id, 'agree')
  await send(a, j.id, 'extra', { note: 'Extra room', amount: 1099 })
  await assert.rejects(send(a, j.id, 'agree'), /DENIED/)
  await assert.rejects(send(buyer, j.id, 'agree', { amount: 100 }), /INVALID/)
  await send(buyer, j.id, 'agree')
  assert.equal((await project(a, j.id)).summary.total, 51599)
  await send(a, j.id, 'arrive')
  await send(a, j.id, 'deliver', { note: 'Finished dusting' })
  await send(buyer, j.id, 'finish')
  assert.equal((await project(a, j.id)).address, null)
  const repeat = await create(buyer, 'Fresh request', [A, B])
  const x = await bid(a, repeat, { ...quote, start: stamp(8), end: stamp(9) })
  const y = await bid(b, repeat, { ...quote, start: stamp(8), end: stamp(9) })
  assert.match((await single([buyer('award', x), buyer('award', y)])).message, /STALE/)
  await send(buyer, repeat.id, 'cancelProject', { note: 'Changed plans' })
  console.log(
    'Q4.1–2 quote comparison, protected photo and address, slot and winner races, reschedule, extras, completion and rebook passed',
  )
  await buyer('brief', { terms: brief })
  const job = (await buyer()).projects.find((j) => j.terms.title === brief.title)
  await buyer('submitBrief', key(job))
  await staff('publishBrief', { project: job.id, version: 2, note: 'Checked' })
  const offer = { project: job.id, version: 3, terms: proposal, label: 'Designer', consent: true }
  await assert.rejects(a('bid', { ...offer, terms: { ...proposal, total: 1 } }), /INVALID/)
  await Promise.all([a('bid', offer), b('bid', { ...offer, label: 'Second designer' })])
  const first = (await project(a, job.id)).bids[0]
  const second = (await project(b, job.id)).bids[0]
  await buyer('shortlistBid', { ...key({ ...job, version: 3 }, first.id), bidVersion: 2 })
  await a('bid', {
    ...offer,
    bid: first.id,
    bidVersion: 3,
    terms: { ...proposal, exclusions: 'No printing' },
  })
  assert.equal((await project(b, job.id)).bids.length, 1)
  const award = { project: job.id, version: 3, consent: true, bid: first.id, bidVersion: 4 }
  const reject = { ...award, bid: second.id, bidVersion: 2 }
  assert.match((await single([buyer('award', award), buyer('award', reject)])).message, /STALE/)
  const contract = await project(buyer, job.id)
  const [winner, loser] = contract.winner === first.id ? [a, b] : [b, a]
  assert.equal(contract.steps.length, 2)
  assert.equal(contract.bids.find((z) => z.id === first.id).offers.length, 2)
  await send(winner, job.id, 'amend', { note: 'Include alt text' })
  await send(buyer, job.id, 'agree')
  const [one, two] = contract.steps.map((s) => s.id)
  const deliver = (step, text) => send(winner, job.id, 'submitStep', { step, file: { text } })
  await send(winner, job.id, 'beginStep', { step: one })
  await assert.rejects(deliver(one, '<script>'), /INVALID/)
  await deliver(one, 'Draft A')
  await send(buyer, job.id, 'revise', { step: one, note: 'Larger type' })
  await deliver(one, 'Draft B')
  await assert.rejects(send(buyer, job.id, 'revise', { step: one, note: 'Again' }), /DENIED/)
  await send(buyer, job.id, 'approveStep', { step: one })
  await send(winner, job.id, 'beginStep', { step: two })
  await deliver(two, 'Final')
  await send(buyer, job.id, 'revise', { step: two, note: 'Spacing' })
  await deliver(two, 'Correction')
  await send(buyer, job.id, 'disputeStep', { step: two, note: 'Wrong layout' })
  const outcome = await project(winner, job.id)
  assert.deepEqual(
    outcome.steps.map((m) => m.state),
    ['accepted', 'disputed'],
  )
  assert.equal(outcome.summary.payment, 'disabled')
  for (const [i, f] of outcome.steps[0].files.entries()) {
    assert.equal((await buyer('preview', { file: f.id })).text, ['Draft A', 'Draft B'][i])
    for (const outsider of [loser, staff, other])
      await assert.rejects(outsider('preview', { file: f.id }), /DENIED/)
  }
  assert.equal(outcome.steps[0].files.length, 2)
  console.log(
    'Q4.3 one award, versioned terms, immutable submissions, revisions, acceptance and dispute passed',
  )
  const thread = { project: job.id, bid: contract.winner }
  const message = {
    ...thread,
    note: 'Private message',
    consent: true,
    request: randomUUID(),
    file: { text: 'Private file' },
  }
  await assert.rejects(winner('post', { ...message, consent: false }), /DENIED/)
  await winner('post', message)
  await winner('post', message)
  const chat = async () => (await project(buyer, job.id)).bids.find((z) => z.id === contract.winner)
  assert.equal((await chat()).unread, 1)
  const attachment = (await chat()).messages[0].attachment
  assert.equal((await buyer('preview', { file: attachment })).text, 'Private file')
  await assert.rejects(loser('preview', { file: attachment }), /DENIED/)
  if (q) {
    for (let k = 0; k < 21; k++) await winner('post', { ...thread, consent: true, note: 'Message ' + k })
    const latest = await chat()
    assert.equal(latest.messages.length, 20)
    assert.equal((await buyer('older', { bid: thread.bid, before: latest.messages[0].id })).length, 2)
  }
  await buyer('readPosts', { ...thread, through: (await chat()).messages.at(-1).id })
  assert.equal((await chat()).unread, 0)
  await winner('reportTask', { ...thread, note: 'Check conduct' })
  await buyer('block', { ...thread, note: 'End contact' })
  await assert.rejects(winner('post', { ...message, request: randomUUID() }), /DENIED/)
  await assert.rejects(winner('older', { bid: thread.bid }), /DENIED/)
  await assert.rejects(buyer('preview', { file: attachment }), /DENIED/)
  await assert.rejects(buyer('preview', { file: outcome.steps[0].files[0].id }), /DENIED/)
  assert.deepEqual((await chat()).messages, [])
  assert.ok((await staff()).issues.some((i) => i.kind === 'reportTask'))
  console.log('Q4.4 replay, unread, attachment checks, report, revocation and block passed')
}

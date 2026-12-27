import { chromium, firefox, webkit } from 'playwright-core'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { freshDatabase } from '../scripts/database.mjs'
import { fixture, inspect } from './browser-actors.mjs'
import { serve } from './server.mjs'
const local = await serve('identity')
async function exercise(engine, executablePath) {
  const db = await freshDatabase()
  const browser = await engine.launch({ executablePath })
  const errors = []
  async function actor(guest = false) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const a = await fixture(ctx, db)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(e.name))
    p.setDefaultTimeout(9000)
    await db.query(
      `insert into identity_private.accounts(id,eligible,profile) values ($1,true,'{"certifications":"Fitting"}')`,
      [a.id],
    )
    if (guest) return { ...a, p }
    await p.goto(local.url + '/login')
    await p.locator('[name=email]').fill(a.email)
    await p.locator('[name=password]').fill(randomUUID())
    await p.getByRole('button', { name: 'Sign in', exact: true }).click()
    await p.waitForURL(local.url + '/dashboard')
    return { ...a, p }
  }
  try {
    const owner = await actor(),
      worker = await actor(true),
      staff = await actor(),
      p = owner.p,
      b = worker.p,
      r = staff.p
    await db.query(
      "insert into identity_private.teams(owner,label,contact,state,valid_until) values($1,'Test caterer',$2,'approved',now()+interval '2 months')",
      [owner.id, owner.email],
    )
    const factor = randomUUID()
    await db.query('update auth.sessions set factor_id=$2 where user_id=$1', [staff.id, factor])
    await db.query("insert into auth.mfa_factors values($1,$2,'verified')", [factor, staff.id])
    await db.query("insert into identity_private.staff values($1,'reviewer',$2)", [staff.id, factor])
    const fit = async (page) => {
      await page.evaluate(() => document.fonts.ready)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'width ' + page.viewportSize().width + ' ' + (await page.evaluate(() => [...document.querySelectorAll('main :not(.workTabs *)')]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1).slice(-3)
          .map((el) => el.tagName + '.' + el.className).join(' '))),
      )
    }
    const click = async (page, name) => page.getByRole('button', { name, exact: true }).click()
    const text = (page, label) => page.getByText(label, { exact: true }).first()
    const saved = async (page) => {
      await page
        .locator('.workDesk:not(.commissions) [role=status]')
        .getByText('Saved', { exact: true })
        .or(page.locator('.workDesk:not(.commissions) .note', { hasText: 'Saved' }))
        .first()
        .waitFor()
    }
    const open = async (page, path) => {
      await page.goto(local.url + path)
      await page.locator('.workDesk:not(.commissions) fieldset').waitFor()
    }
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      for (const lang of ['hi', 'as', 'en']) {
        await open(p, '/hire?lang=' + lang)
        await p.locator('.workDesk:not(.commissions) details summary').first().click()
        await fit(p)
        if (engine === chromium && lang === 'en' && [320, 1440].includes(width)) await inspect(p)
      }
    }
    const stamp = (h) => new Date(Date.now() + (h + 5.5) * 3600000).toISOString().slice(0, 16)
    const monday = 8 - (new Date(stamp(2) + 'Z').getUTCDay() || 7)
    const jobs = [
      ['gig', 'Banquet server', 0, { travel: 'Bus', break: '15', cutoff: stamp(1), payDate: stamp(8) }],
      [
        'full-time',
        'Operations lead',
        monday,
        { workplace: 'Office', benefits: 'Lunch', probation: 'One month', maxPay: '50000' },
      ],
      [
        'part-time',
        'Weekend shift',
        monday + 5,
        { days: '67', weeks: '2', skip: stamp((monday + 6) * 24 + 2).slice(0, 10) },
      ],
      [
        'contract',
        'Fitting crew',
        monday + 19,
        {
          scope: 'Fit shelves',
          safety: 'Gloves',
          certificate: 'Fitting',
          supervisor: 'Lead',
          lastDay: stamp((monday + 19) * 24 + 2).slice(0, 10),
        },
      ],
    ]
    await b.setViewportSize({ width: 360, height: 850 })
    for (const [kind, title, day, extra] of jobs) {
      await open(p, '/hire')
      await text(p, 'Create a vacancy').click()
      const form = p.locator('form:has([name=title])').first()
      await form.locator('[name=kind]').selectOption(kind)
      const fields = {
        title,
        duties: 'Help the team',
        eligibility: 'Adult',
        responsible: 'Lead',
        cycle: 'Monthly',
        cancellation: 'Contact team',
        seats: '1',
        start: stamp(day * 24 + 2),
        end: stamp(day * 24 + 6),
        deadline: stamp(1),
        pay: kind === 'full-time' ? '30000' : '700',
        ...extra,
      }
      for (const [k, v] of Object.entries(fields)) await form.locator('[name=' + k + ']').fill(v)
      await click(form, 'Save draft')
      await click(p, 'Submit for review')
      await text(p, 'Under review').waitFor()
      await open(r, '/admin')
      // Other admin panels can finish loading above the queue while the reviewer types.
      const decision = r.locator('.workDesk:not(.commissions) section.panel')
        .filter({ hasText: title }).locator('form').filter({ hasText: 'Approve and open' })
      await decision.locator('[name=note]').fill('Test terms checked')
      const [approval] = await Promise.all([
        r.waitForResponse(response => response.url().endsWith('/rpc/work_v1') &&
          response.request().method() === 'POST' && response.request().postDataJSON().cmd === 'approve'),
        decision.getByRole('button', { name: 'Approve and open', exact: true }).press('Enter'),
      ])
      assert.equal(approval.status(), 200)
      await saved(r)
      if (kind === 'gig') {
        await open(b, '/work')
        await b.locator('a.job').first().click()
        await b.waitForURL(/\/work\/[a-f0-9-]{36}$/)
        const link = b.url()
        await b.locator('article a[href^="/login?next="]').click()
        await b.locator('[name=email]').fill(worker.email)
        assert.equal(new URL(b.url()).searchParams.get('next'), new URL(link).pathname)
        await b.locator('[name=password]').fill(randomUUID())
        await click(b, 'Sign in')
        await b.waitForURL(link)
        await text(b, 'Apply free').waitFor()
      }
      await open(b, '/work')
      await fit(b)
      assert.equal(await p.locator('h1').innerText(), 'Hire Talent')
      assert.equal(await b.locator('.workTabs [href="/hire"]').innerText(), 'Hire Talent')
      if (kind === 'gig' && engine === chromium) await inspect(b)
      await b.locator('a.job').filter({ hasText: title }).click()
      await b.waitForURL(/\/work\/[a-f0-9-]{36}$/)
      await text(b, 'Apply free').waitFor()
      await fit(b)
      if (kind === 'gig') {
        if (engine === chromium) await inspect(b)
        worker.interrupt()
        await click(b, 'Apply free')
        await b.locator('.workDesk:not(.commissions) [role=alert]').waitFor()
      }
      await click(b, 'Apply free')
      await saved(b)
      await open(p, '/hire')
      const application = p.locator('article').filter({ hasText: title })
      if (kind === 'full-time') {
        await application.locator('[name=meeting]').fill(stamp(0.5))
        await click(application, 'Interview')
        await saved(p)
        await open(b, '/applications')
        await click(b, 'Accept interview')
        await saved(b)
        await open(p, '/hire')
      }
      await application.locator('summary', { hasText: 'Send offer' }).click()
      await click(application, 'Send offer')
      await saved(p)
      await open(b, '/applications')
      const mine = b.locator('article').filter({ hasText: title })
      await mine.getByRole('checkbox').check()
      await click(mine, 'Accept offer')
      await saved(b)
      if (kind === 'full-time') {
        await open(p, '/hire')
        await click(application, 'Confirm hire')
        await saved(p)
      }
      await b.reload()
      await mine.locator('.pill', { hasText: kind === 'full-time' ? 'Hired' : 'Accepted' }).waitFor()
      await fit(b)
      await p.reload()
      await application.locator('.pill', { hasText: kind === 'full-time' ? 'Hired' : 'Accepted' }).waitFor()
      console.log(engine.name(), kind, 'persisted in both browser contexts')
    }
    await open(b, '/careers')
    await fit(b)
    await text(b, 'Verified work history').waitFor()
    if (engine === chromium) await inspect(b)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
    await db.close()
  }
}
try {
  await exercise(chromium, process.env.CHROME_BIN)
  await exercise(webkit, process.env.WEBKIT_BIN)
  await exercise(firefox, process.env.FIREFOX_BIN)
} finally {
  await local.close()
}

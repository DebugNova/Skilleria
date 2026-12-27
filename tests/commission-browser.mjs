import { brief, request, quote, service, proposal } from './commission-scenarios.mjs'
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
  async function actor() {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const a = await fixture(ctx, db)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(e.name))
    p.setDefaultTimeout(9000)
    await db.query(
      `insert into identity_private.accounts(id,eligible,profile) values ($1,true,'{"certifications":"Fitting"}')`,
      [a.id],
    )
    await p.goto(local.url + '/login')
    await p.locator('[name=email]').fill(a.email)
    await p.locator('[name=password]').fill(randomUUID())
    await p.getByRole('button', { name: 'Sign in', exact: true }).click()
    await p.waitForURL(local.url + '/dashboard')
    return { ...a, p }
  }
  try {
    const owner = await actor(),
      worker = await actor(),
      staff = await actor(),
      p = owner.p,
      b = worker.p,
      r = staff.p
    const factor = randomUUID()
    await db.query('update auth.sessions set factor_id=$2 where user_id=$1', [staff.id, factor])
    await db.query("insert into auth.mfa_factors values($1,$2,'verified')", [factor, staff.id])
    await db.query("insert into identity_private.staff values($1,'reviewer',$2)", [staff.id, factor])
    const fit = async (page) => {
      await page.evaluate(() => document.fonts.ready)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'width ' + page.viewportSize().width,
      )
    }

    const open = async (page, path) => {
      await page.goto(local.url + path)
      await page.locator('.commissions fieldset').first().waitFor()
    }
    const form = (page, cmd) => page.locator('.commissions form[data-command="' + cmd + '"]').first()
    const expand = async (f) => {
      const summary = f.locator('xpath=ancestor::details[not(@open)][1]/summary')
      if (await summary.count()) await summary.click()
    }
    const fill = async (f, data) => {
      for (const [name, value] of Object.entries(data)) {
        const control = f.locator('[name="' + name + '"]')
        if (name === 'areas') await f.locator('[value=dispur]').check()
        else if (['area', 'category'].includes(name)) await control.selectOption(value)
        else if (name === 'file')
          await control.setInputFiles({
            name: 'sample.txt',
            mimeType: 'text/plain',
            buffer: Buffer.from(value),
          })
        else await control.fill(String(value))
      }
      if (await f.locator('[name=consent]').count()) await f.locator('[name=consent]').check()
    }
    const submit = async (page, cmd, data = {}, failed = false) => {
      const f = form(page, cmd)
      await f.waitFor({ state: 'attached' })
      await expand(f)
      await fill(f, data)
      const done = page
        .waitForResponse((r) => r.url().endsWith('commission_v1') && r.request().postDataJSON().cmd === cmd)
        .catch(() => null)
      await f.locator('button').click()
      if (failed) {
        await page.locator('.commissions [role=alert]').waitFor()
        return
      }
      const res = await done
      if (!res?.ok()) throw Error(cmd + ' failed ' + (await res?.json())?.code)
      await page.locator('.commissions [role=status]', { hasText: 'Saved' }).waitFor()
    }
    const go = async (page, route, title) => {
      await open(page, route)
      await page.locator('.commissions .entry a', { hasText: title }).first().click()
      await page.locator('.commissions h2', { hasText: title }).waitFor()
    }
    await open(b, '/provider')
    await submit(b, 'offerService', { ...service, areas: ['dispur'], rate: 500, credential: 'Training' })
    await open(r, '/admin')
    await submit(r, 'approveService', { note: 'Checked' })
    await open(p, '/services?area=dispur')
    const selectProvider = p.locator('.commissions article input')
    await selectProvider.focus()
    await p.keyboard.press('Space')
    assert.ok(await selectProvider.isChecked())
    const requestForm = form(p, 'requestQuotes')
    const png = await p.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1])
    await requestForm
      .locator('[type=file]')
      .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
    await submit(p, 'requestQuotes', { ...request, address: 'Synthetic location' })
    await go(b, '/provider', request.title)
    assert.ok(!(await b.getByText('Synthetic location', { exact: false }).count()))
    await b.getByRole('button', { name: 'Preview file' }).click()
    await b.locator('.commissions canvas[role=img]').waitFor()
    await submit(b, 'bid', { ...quote, base: 400, materials: 50, visit: 55 })
    await go(p, '/services', request.title)
    await p.setViewportSize({ width: 390, height: 880 })
    await fit(p)
    if (engine === chromium) {
      await inspect(p)
      await p.screenshot({ path: 'test-results/commission-quote.png', fullPage: true })
    }
    await submit(p, 'award')
    await b.reload()
    await b.getByText(/Synthetic location/).waitFor()
    await submit(b, 'confirmBooking')
    await submit(b, 'arrive')
    await submit(b, 'deliver', { note: 'Done' })
    await p.reload()
    await submit(p, 'finish')
    await p.getByText('Completed', { exact: true }).first().waitFor()
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      for (const lang of ['as', 'hi', 'en']) {
        await open(p, '/freelance?lang=' + lang)
        await expand(form(p, 'brief'))
        await fit(p)
        if (engine === chromium && lang === 'en' && [320, 1440].includes(width)) await inspect(p)
      }
    }
    await submit(p, 'brief', { ...brief, budget: 1200 })
    await go(p, '/freelance', brief.title)
    await submit(p, 'submitBrief')
    await open(r, '/admin')
    await submit(r, 'publishBrief', { note: 'Checked' })
    await open(b, '/freelance')
    const { plan, ...offer } = proposal
    await submit(b, 'bid', {
      ...offer,
      label: 'Designer',
      total: 1000,
      ...Object.fromEntries(
        plan.flatMap((step, i) =>
          Object.entries({ ...step, rate: step.rate / 100 }).map(([k, v]) => [i + '.' + k, v]),
        ),
      ),
    })
    await go(p, '/freelance', brief.title)
    await submit(p, 'award')
    await go(b, '/freelance', brief.title)
    await submit(b, 'beginStep')
    await submit(b, 'submitStep', { file: 'Draft' })
    await p.reload()
    await submit(p, 'revise', { note: 'Larger type' })
    await b.reload()
    await submit(b, 'submitStep', { file: 'Revised' })
    await p.reload()
    await submit(p, 'approveStep')
    await submit(b, 'post', { note: 'First milestone complete', file: 'Sample' })
    await b.reload()
    worker.interrupt()
    await submit(b, 'post', { note: 'Retry only once' }, true)
    assert.equal(
      (await db.query("select count(*)::int n from commission_private.posts where body='Retry only once'"))
        .rows[0].n,
      1,
    )
    await b.evaluate(() => window.dispatchEvent(new Event('online')))
    await b.locator('.commissions .bubble', { hasText: 'Retry only once' }).waitFor()
    await submit(b, 'post', { note: 'Retry only once' })
    await b.reload()
    await submit(b, 'beginStep')
    await submit(b, 'submitStep', { file: 'Version two' })
    await p.reload()
    await submit(p, 'disputeStep', { note: 'Missing details' })
    await p.reload()
    await p.locator('.commissions summary', { hasText: 'Unread' }).click()
    assert.equal(await p.getByText('Retry only once', { exact: true }).count(), 1)
    await submit(p, 'readPosts')
    await p.locator('.commissions summary', { hasText: 'Unread 0' }).waitFor()
    await fit(p)
    if (engine === chromium) {
      await p.screenshot({ path: 'test-results/commission-contract.png', fullPage: true })
      await inspect(p)
    }
    await p.setViewportSize({ width: 320, height: 900 })
    await fit(p)
    await submit(p, 'block', { note: 'End communication' })
    await b.evaluate(() => window.dispatchEvent(new Event('online')))
    await form(b, 'post').waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      'Q4 service, protected photo, two milestones, versions, dispute, reconnect, block and localized layouts passed',
    )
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

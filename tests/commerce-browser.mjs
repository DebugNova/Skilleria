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
    await db.query("insert into identity_private.staff values($1,'lead',$2)", [staff.id, factor])
    const fit = async (page) => {
      await page.evaluate(() => document.fonts.ready)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'width ' + page.viewportSize().width,
      )
    }

    await db.query(
      "insert into identity_private.teams(owner,label,contact,state,valid_until) values($1,'Test studio',$2,'approved',now()+interval '2 months')",
      [owner.id, owner.email],
    )
    const open = async (page, path) => {
      const response = await page.goto(local.url + path)
      assert.match(response.headers()['cache-control'], /no-store/)
      await page.locator('.commerce').first().waitFor()
    }
    const form = (page, cmd) => page.locator('.commerce form[data-command="' + cmd + '"]').first()
    const send = async (page, cmd, note) => {
      const f = form(page, cmd)
      await f.waitFor({ state: 'attached' })
      const toggle = f.locator('xpath=ancestor::details[not(@open)][1]/summary')
      if (await toggle.count()) await toggle.click()
      if (note) await f.locator('textarea').fill(note)
      await f.locator('button').click()
    }
    await open(p, '/billing')
    await form(p, 'order').locator('input').focus()
    await p.keyboard.press('Space')
    await p.keyboard.press('Tab')
    await p.keyboard.press('Enter')
    await p.getByText(/Test studio.*Pending/).waitFor()
    await p.reload()
    await p.getByText(/Test studio.*Pending/).waitFor()
    if (engine === chromium) await inspect(p)
    await send(p, 'cancelOrder')
    await p.getByText(/Test studio.*Cancelled/).waitFor()
    await open(p, '/contact')
    await form(p, 'report').locator('select').selectOption('unsafe')
    owner.interrupt()
    await send(p, 'report', 'Unstable platform')
    await p.locator('.identity [role=alert]').waitFor()
    await send(p, 'report')
    await p.getByText('Unstable platform', { exact: true }).waitFor()
    assert.equal(await p.locator('.commerce article').count(), 1)
    await open(b, '/contact')
    assert.equal(await b.locator('.commerce article').count(), 0)
    await open(r, '/admin')
    assert.equal(await r.getByText('Unstable platform').count(), 0)
    await send(r, 'claim', 'Safety review')
    await r.getByText('Unstable platform').waitFor()
    await send(r, 'decide', 'Hold activity')
    await send(r, 'closeCase', 'Confirmed safe')
    await r.getByText('Confirmed safe').waitFor()
    await open(p, '/contact')
    await send(p, 'appeal', 'Request independent review')
    await p.getByText('Under appeal').waitFor()
    for (const path of ['/contact', '/billing']) {
      for (const lang of ['en', 'hi', 'as']) {
        await open(p, path + '?lang=' + lang)
        for (const width of [320, 360, 390, 768, 1024, 1440]) {
          await p.setViewportSize({ width, height: 880 })
          await fit(p)
          if (engine === chromium && lang === 'en' && width === 390) {
            await inspect(p)
            await p.locator('.commerce').screenshot({ path: 'test-results' + path + '.png' })
          }
        }
      }
    }
    assert.ok(!local.logs().includes('Unstable platform'))
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      'Q5 keyboard order, cancellation, lost acknowledgement, ticket privacy, staff remedy, appeal and layouts passed',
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

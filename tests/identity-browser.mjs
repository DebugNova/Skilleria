import { chromium, firefox, webkit } from 'playwright-core'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { fixture, inspect } from './browser-actors.mjs'
import { freshDatabase } from '../scripts/database.mjs'
import { serve } from './server.mjs'
const local = await serve('identity'),
  db = await freshDatabase()
async function exercise(engine, executablePath) {
  const browser = await engine.launch({ executablePath })
  try {
    const errors = []
    async function page() {
      const ctx = await browser.newContext({ reducedMotion: 'reduce' })
      const actor = await fixture(ctx, db)
      const p = await ctx.newPage()
      p.setDefaultTimeout(10000)
      p.on('pageerror', (e) => errors.push(e.name))
      return { p, ...actor }
    }
    const owner = await page(),
      other = await page(),
      p = owner.p
    const click = async (name, page = p) => page.getByRole('button', { name, exact: true }).click()
    const open = async (path) => p.goto(local.url + path)
    const fit = async () => {
      await p.evaluate(() => document.fonts.ready)
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'reflow ' + p.viewportSize().width,
      )
    }
    async function join({ p, email }) {
      await p.goto(local.url + '/login?next=https://example.invalid')
      await p.locator('input[name=email]').fill(email)
      await p.locator('input[name=password]').fill(randomUUID())
      await click('Sign in', p)
      await p.waitForURL(local.url + '/dashboard')
      await p.getByText('I am 18 or older').waitFor()
      for (const box of await p.getByRole('checkbox').all()) await box.check()
      await click('Get started', p)
      await p.locator('[name=skills]').waitFor()
    }
    await open('/join')
    await p.getByRole('button', { name: 'Create account' }).waitFor()
    if (engine === chromium) await inspect(p)
    const visitor = await page()
    await visitor.p.goto(local.url + '/login?next=/applications')
    await click('Continue with Google', visitor.p)
    await visitor.p.waitForURL(local.url + '/applications')
    await visitor.p.getByText('I am 18 or older').waitFor()
    // Until the project has Google switched on, the button says so and goes nowhere.
    const early = await page()
    await early.p.route('**/auth/v1/settings', (route) => route.fulfill({ json: { external: { google: false } }, headers: { 'Access-Control-Allow-Origin': '*' } }))
    await early.p.goto(local.url + '/login')
    await early.p.getByText('Google sign-in isn’t switched on yet').waitFor()
    await early.p.getByRole('button', { name: 'Continue with Google' }).click({ force: true })
    assert.equal(new URL(early.p.url()).pathname, '/login')
    const callback = await page()
    for (const path of ['join', 'recover']) {
      const q = callback.p
      await q.goto(local.url + '/' + path)
      await q.locator('[name=email]').fill(callback.email)
      if (path === 'join') await q.locator('[name=password]').fill(randomUUID())
      await click(path === 'join' ? 'Create account' : 'Send recovery link', q)
      await q.getByText(/check your inbox/).waitFor()
      await q.goto(local.url + '/auth/callback?code=' + randomUUID())
      if (path === 'join') {
        await q.waitForURL(local.url + '/dashboard')
        await q.getByText('I am 18 or older').waitFor()
        await click('Sign out', q)
        await q.waitForURL(local.url + '/login')
      } else {
        await q.waitForURL(local.url + '/recover')
        await q.locator('[name=password]').fill(randomUUID())
        await click('Save changes', q)
        await q.waitForURL(local.url + '/settings')
      }
    }
    await callback.p.context().close()
    await join(owner)
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      for (const lang of ['hi', 'as', 'en']) {
        await open('/passport?lang=' + lang)
        await p.locator('[name=skills]').waitFor()
        await p
          .locator('.profileField + details')
          .first()
          .evaluate((el) => (el.open = true))
        await fit()
      }
      if (engine === chromium && [320, 1440].includes(width)) await inspect(p)
    }
    await p.locator('[name=name]').fill('Private name')
    await p.locator('[name=skills]').fill('Carpentry')
    await p.locator('[name=locality]').selectOption('dispur')
    await p.locator('[name=availability]').fill('Morning')
    await p.locator('input[value=skills]').check()
    owner.interrupt()
    await click('Save changes')
    await p.locator('.identity [role=alert]').waitFor()
    assert.equal(await p.locator('[name=skills]').inputValue(), 'Carpentry')
    await click('Save changes')
    await p.getByText('Create link').waitFor()
    await p.reload()
    await click('Create link')
    const url = await p.locator('.result input').inputValue()
    await other.p.goto(url)
    await other.p.getByText('Carpentry').waitFor()
    assert.ok(!(await other.p.locator('main').innerText()).includes('Private name'))
    await click('Revoke')
    await p.locator('.result').waitFor({ state: 'detached' })
    await other.p.reload()
    await other.p.locator('main [role=alert]').waitFor()
    await join(other)
    await open('/dashboard')
    await p.locator('[name=role]').selectOption('recruiter')
    await click('Switch role')
    await p.locator('.pill', { hasText: 'Recruiter' }).waitFor()
    await open('/business')
    await p.locator('[name=label]').fill('Test business')
    await click('Create business')
    await p.getByRole('link', { name: /Test business/ }).click()
    await p.locator('[name=email]').fill(other.email)
    await click('Invite recruiter · 48 hours')
    await other.p.goto(await p.locator('.result input').inputValue())
    await click('Accept invitation', other.p)
    await other.p.getByRole('link', { name: /Test business/ }).click()
    await other.p.getByRole('button', { name: 'Leave team' }).waitFor()
    await p.reload()
    p.once('dialog', (d) => d.accept())
    await click('Remove recruiter')
    await p.getByRole('button', { name: 'Remove recruiter' }).waitFor({ state: 'detached' })
    await other.p.reload()
    await other.p.locator('main [role=alert]').waitFor()
    await p
      .locator('[name=file]')
      .setInputFiles({ name: 'proof.txt', mimeType: 'text/plain', buffer: Buffer.from('Synthetic letter') })
    await click('Upload')
    await click('View document')
    await p.locator('pre').getByText('Synthetic letter').waitFor()
    await p.getByRole('checkbox').check()
    await click('Submit for review')
    await p.getByText('Submitted', { exact: true }).waitFor()
    await p.setViewportSize({ width: 320, height: 860 })
    await fit()
    await open('/settings')
    await p.locator('[name=marketing]').check()
    await click('Save changes')
    await p.getByText('Saved', { exact: true }).waitFor()
    await click('Withdraw sharing and communication consent')
    await p.waitForFunction(() => !document.querySelector('[name=marketing]').checked)
    await fit()
    if (engine === chromium) await inspect(p)
    const download = p.waitForEvent('download')
    await click('Export my data')
    assert.equal((await download).suggestedFilename(), 'skilleria.json')
    await p.getByText('I understand I will lose access').click()
    await click('Request account closure')
    await p.getByText('Closure requested').waitFor()
    assert.deepEqual(errors, [])
    assert.ok(!local.logs().includes(url.split('#')[1]))
    console.log(
      engine.name(),
      'Q2 responsive, draft retry, profile, private share, team removal, evidence, export and closure passed',
    )
  } finally {
    await browser.close()
  }
}
try {
  await exercise(chromium, process.env.CHROME_BIN)
  await exercise(webkit, process.env.WEBKIT_BIN)
  await exercise(firefox, process.env.FIREFOX_BIN)
} finally {
  await db.close()
  await local.close()
}

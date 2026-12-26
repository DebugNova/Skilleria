import { chromium, webkit } from 'playwright-core'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { freshDatabase } from '../scripts/database.mjs'
import { serve } from './server.mjs'
const local = await serve('identity'),
  db = await freshDatabase()
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
async function inspect(p) {
  await p.addScriptTag({ path: axe })
  const issues = await p.evaluate(async () =>
    (
      await window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
      })
    ).violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target.join())]),
  )
  assert.deepEqual(issues, [])
}
async function fixture(context) {
  const id = randomUUID(),
    session = randomUUID(),
    email = 'q2-' + id + '@example.invalid'
  await db.query('insert into auth.users values($1,$2,now(),null,null)', [id, email])
  await db.query('insert into auth.sessions values($1,$2,null,null)', [session, id])
  let signed = false,
    interrupt = false
  await context.route('https://identity-test.supabase.co/**', async (route) => {
    const r = route.request(),
      path = new URL(r.url()).pathname
    const send = (json, status = 200) =>
      route.fulfill({ status, json, headers: { 'Access-Control-Allow-Origin': '*' } })
    if (path === '/auth/v1/signup' || path === '/auth/v1/recover') {
      assert.ok(r.postDataJSON().code_challenge)
      return send(path.endsWith('signup') ? { id, email } : {})
    }
    if (path === '/auth/v1/user') return send({ id, email })
    if (path === '/auth/v1/token') {
      signed = true
      return send({
        user: { id, email },
        access_token: randomUUID(),
        refresh_token: randomUUID(),
        expires_in: 3600,
        token_type: 'bearer',
      })
    }
    if (path === '/auth/v1/logout') {
      signed = false
      return send({})
    }
    if (path.startsWith('/rest/v1/rpc/')) {
      const { cmd, payload, secret } = r.postDataJSON()
      if (interrupt && cmd === 'profile') {
        interrupt = false
        return route.abort()
      }
      try {
        const out = await db.transaction(async (tx) => {
          await tx.query("select set_config('request.jwt.claims',$1,true)", [
            JSON.stringify({ sub: id, session_id: session }),
          ])
          await tx.exec('set local role ' + (signed ? 'authenticated' : 'anon'))
          const res = cmd
            ? await tx.query('select public.identity_v1($1,$2) as data', [cmd, payload])
            : await tx.query('select public.passport_v1($1) as data', [secret])
          return res.rows[0].data
        })
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(out),
          headers: { 'Access-Control-Allow-Origin': '*' },
        })
      } catch (e) {
        return send({ code: e.code, message: e.message }, 400)
      }
    }
    await route.abort()
  })
  return {
    email,
    interrupt: () => {
      interrupt = true
    },
  }
}
async function exercise(engine, executablePath) {
  const browser = await engine.launch({ executablePath })
  try {
    const errors = []
    async function page() {
      const ctx = await browser.newContext({ reducedMotion: 'reduce' })
      const actor = await fixture(ctx)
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
} finally {
  await db.close()
  await local.close()
}

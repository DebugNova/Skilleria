import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
export async function inspect(p) {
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
export async function fixture(context, db) {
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
    if (path === '/auth/v1/settings') return send({ external: { email: true, google: true } })
    // Google is played by a redirect straight back with a one-time code.
    if (path === '/auth/v1/authorize') {
      const ask = new URL(r.url()).searchParams
      assert.equal(ask.get('provider'), 'google')
      assert.ok(ask.get('code_challenge'))
      return route.fulfill({
        contentType: 'text/html',
        body: `<script>location.replace(${JSON.stringify(ask.get('redirect_to') + '?code=' + randomUUID())})</script>`,
      })
    }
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
      const { cmd, payload, secret, filters } = r.postDataJSON()
      if (interrupt && ['profile', 'apply'].includes(cmd)) {
        interrupt = false
        return route.abort()
      }
      try {
        const out = await db.transaction(async (tx) => {
          await tx.query("select set_config('request.jwt.claims',$1,true)", [
            JSON.stringify({ sub: id, session_id: session, aal: 'aal2' }),
          ])
          await tx.exec('set local role ' + (signed ? 'authenticated' : 'anon'))
          const res = path.endsWith('/commerce_v1')
            ? await tx.query('select public.commerce_v1($1,$2) as data', [cmd, payload])
            : path.endsWith('/commission_v1')
              ? await tx.query('select public.commission_v1($1,$2) as data', [cmd, payload])
              : path.endsWith('/commission_board_v1')
                ? await tx.query('select public.commission_board_v1() as data')
                : path.endsWith('/work_v1')
                  ? await tx.query('select public.work_v1($1,$2) as data', [cmd, payload])
                  : path.endsWith('/work_board_v1')
                    ? await tx.query('select public.work_board_v1() as data')
                    : path.endsWith('/work_find_v1')
                      ? await tx.query('select public.work_find_v1($1) as data', [filters])
                    : cmd
                      ? await tx.query('select public.identity_v1($1,$2) as data', [cmd, payload])
                      : await tx.query('select public.passport_v1($1) as data', [secret])
          return res.rows[0].data
        })
        // Lose the acknowledgement after a committed message. Retrying must reuse its request ID.
        if (interrupt && ['post', 'report', 'order'].includes(cmd)) {
          interrupt = false
          return route.abort()
        }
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
    id,
    email,
    interrupt: () => {
      interrupt = true
    },
  }
}

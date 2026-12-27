import { PGlite } from '@electric-sql/pglite'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

// Only invoked with the disposable Q5 database. Never accepts a URI or writes a backup to disk.
export async function recover(source, buyer, other, order) {
  let db = source
  const rpc = (who, cmd = 'load', args = {}, billing = false) => db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claims',$1,true)",[
      JSON.stringify({sub:who.id,session_id:who.session,aal:'aal1'}),
    ])
    await tx.exec('set local role authenticated')
    const sql = billing ? 'select public.commerce_v1($1,$2) data' : 'select public.identity_v1($1,$2) data'
    return (await tx.query(sql,[cmd,{request:randomUUID(),...args}])).rows[0].data
  })
  const version = (await rpc(buyer)).account.version
  const body = 'Private synthetic CV · দক্ষতা'
  await rpc(buyer,'resume',{version,body,mime:'text/plain'})
  const id = (await rpc(buyer)).files[0].id
  const counts = async () => (await db.query(`select
    (select count(*) from auth.users) people, (select count(*) from identity_private.documents) files,
    (select count(*) from commerce_private.orders) orders, (select count(*) from commerce_private.journal) postings,
    (select count(*) from identity_private.outbox) notices, (select count(*) from identity_private.audit) actions`)).rows
  const expected = await counts()
  const image = await source.dumpDataDir('none',true)
  const start = performance.now()
  db = new PGlite({loadDataDir:image})
  try {
    await db.waitReady
    assert.deepEqual(await counts(),expected)
    assert.equal((await rpc(buyer,'read',{id})).body,body)
    await assert.rejects(rpc(other,'read',{id}),/DENIED/)
    assert.equal((await rpc(other)).files.length,0)
    assert.equal((await rpc(buyer,'load',{},true)).plans[0].state,'active')
    const reconcile = async gross => (await db.query(
      'select commerce_private.reconcile($1,$2,$3,0,0) ok',[randomUUID(),order,gross])).rows[0].ok
    assert.equal(await reconcile(49900),true)
    console.log('Q6.3 isolated restore, counts, protected bytes, denial and reconciliation',Math.round(performance.now()-start),'ms')
    assert.equal(await reconcile(49899),false)
    assert.equal((await db.query('select held from commerce_private.orders where id=$1',[order])).rows[0].held,true)
    const functions='public.commerce_v1(text,jsonb),commerce_private.act(text,jsonb)'
    await db.exec('revoke execute on function '+functions+' from authenticated')
    await assert.rejects(rpc(buyer,'load',{},true),{code:'42501'})
    assert.equal((await rpc(buyer)).account.id,buyer.id)
    assert.equal(await reconcile(49900),true)
    await db.exec('grant execute on function '+functions+' to authenticated')
    assert.equal((await rpc(buyer,'load',{},true)).plans[0].state,'active')
    console.log('Q6.3 mismatch held, commerce disabled, identity available, reconciliation and recovery passed')
  } finally { await db.close() }
}

import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {freshDatabase} from '../scripts/database.mjs'
const db=await freshDatabase()
try{
  const sql=execFileSync(process.execPath,['scripts/sample-data.mjs','sql'],{encoding:'utf8'})
  await db.exec(sql);await db.exec(sql)
  await db.exec('set role anon')
  const found=(await db.query("select public.work_find_v1('{\"limit\":48}') data")).rows[0].data
  assert.equal(found.total,14)
  assert.ok(found.items.every(i=>i.label.startsWith('Sample ')))
  const board=(await db.query('select public.commission_board_v1() data')).rows[0].data
  assert.equal(board.services.length,3);assert.equal(board.briefs.length,3)
  assert.ok([...board.services,...board.briefs].every(i=>i.terms.title.includes('(sample)')))
  console.log('Sample listings validate, rerun safely and stay labelled')
}finally{await db.close()}

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {filters,project,money,date} from '../src/domain/catalog.ts'
import {origin,route} from '../src/domain/routes.ts'

test('validates URLs and constrains verticals',()=>{
  assert.deepEqual(filters({q:'  Chef ',area:'dispur',kind:'week',cursor:'45'}),{q:'Chef',area:'dispur',kind:'week',after_id:45})
  for(const params of [{q:['a','b']},{q:'x'.repeat(81)},{area:'unknown'},{market:'other'},{q:'a\nb'},{kind:'__proto__'},{cursor:'0'},{cursor:'2147483648'}])assert.equal(filters(params),null)
  assert.equal(filters({kind:'gig'},'services').kind,'service')
  assert.equal(filters({kind:'service'},'work'),null)
})
test('whitelists output fields and paginates without disclosing the next row',()=>{
  const item={id:1,title:'Synthetic',hours:'4–9 pm',pay_paise:70550,unit:'shift',category:'gig',posted_at:'2026-12-26T00:00:00Z',locality:'dispur',verified_business:false,private:'secret'}
  const data={available:true,items:Array.from({length:13},(_,i)=>({...item,id:13-i})),areas:['dispur']}
  const result=project(data)
  assert.equal(result.next,2)
  assert.equal(result.items.length,12)
  assert.equal(JSON.stringify(result).includes('secret'),false)
  assert.throws(()=>project({...data,items:[{...item,pay_paise:-1}]}))
  assert.throws(()=>project({}))
})
test('formats INR and local dates',()=>{
  assert.equal(money(12345678,'en'),'₹1,23,456.78')
  assert.match(date('2026-12-25T20:30:00Z','en'),/26 December 2026/)
})
test('routes, preview and canonical boundary',()=>{
  for(const path of ['login','auth/callback','p/token','admin','bookings/1','legal/privacy','contracts/abc'])assert.equal(route(path),'unavailable')
  assert.equal(route('/invalid'),null)
  for(const site of [undefined,'http://example.org','https://example.org/x','https://a@example.org'])assert.equal(origin('production',site),null)
  assert.equal(origin('preview','https://example.org'),null)
  assert.equal(origin('production','https://example.org/'),'https://example.org')
})
test('translation parity',()=>{
  const dictionary=l=>JSON.parse(readFileSync('src/i18n/'+l+'.json','utf8'))
  for(const lang of ['as','hi']){
    assert.deepEqual(Object.keys(dictionary(lang)),Object.keys(dictionary('en')))
    assert.ok(Object.values(dictionary(lang)).every(Boolean))
  }
})

import {returnPath,identityRoute,validateText} from '../src/domain/identity.ts'
test('identity paths reject redirects and private document misuse',()=>{
  for(const value of ['//external.invalid','/\\other','https://external.invalid','/login','/%2fexternal.invalid','/admin?next=x','/work#hidden'])assert.equal(returnPath(value),'/dashboard')
  assert.equal(returnPath('/work?area=dispur'),'/work?area=dispur')
  assert.ok(identityRoute('p/view')&&identityRoute('business')&&!identityRoute('business/../../'))
  assert.equal(validateText('Resume'), 'Resume')
  for(const value of ['','<script>','অ'.repeat(24000)])assert.throws(()=>validateText(value))
})

import {matches, hours, localTime, workPath} from '../src/domain/work.ts'

test('employment search uses IST weeks, schedule exceptions and combined filters', () => {
  const d = {
    title:'Assistant', duties:'Event setup', area:'dispur', kind:'part-time',
    start:'2027-01-04T10:00', end:'2027-01-04T16:00', days:'13', weeks:2,
    skip:'2027-01-06', unit:'shift', experience:'entry', remote:'no'
  }
  const f = {q:'EVENT', area:'dispur', kind:'part-time', day:'2027-01-11', unit:'shift', duration:'short', experience:'entry', remote:'no'}
  assert.equal(hours(d),6)
  assert.equal(matches(d,f),true)
  for(const wrong of [{q:'Driver'}, {day:'2027-01-06'}, {day:'2027-01-18'}, {day:'2027-01-05'},
    {remote:'yes'}, {duration:'long'}, {unit:'month'}, {area:'beltola'}, {experience:'experienced'}])
    assert.equal(matches(d,{...f,...wrong}),false)
  assert.equal(matches(d,{kind:'week'},Date.parse('2027-01-03T18:29Z')),false)
  assert.equal(matches(d,{kind:'week'},Date.parse('2027-01-03T18:30Z')),true)
  assert.equal(localTime('2027-01-03T18:30Z'),'2027-01-04T00:00')
  const path='work/00000000-0000-4000-8000-000000000001'
  assert.ok(workPath(path))
  assert.equal(returnPath('/'+path),'/'+path)
  assert.equal(returnPath('/work/../../evil'),'/dashboard')
})

import {paise,commissionPath,payments} from '../src/domain/commissions.ts'
test('commission route, exact paise and disabled payment adapter',()=>{
  assert.equal(paise('123456.78'),12345678)
  assert.equal(paise('0.29'),29)
  for(const v of ['0.001','-1','1e3','Infinity',''])assert.throws(()=>paise(v))
  for(const path of ['services','provider','freelance','contracts/00000000-0000-4000-8000-000000000000']){
    assert.ok(commissionPath(path))
    assert.equal(returnPath('/'+path),'/'+path)
  }
  assert.ok(!commissionPath('contracts/../../admin'))
  const review={total:50500,payoutBasis:50500,currency:'INR',payment:'disabled',revision:1}
  assert.deepEqual(payments.review(review),review)
  assert.throws(()=>payments.review({...review,total:0}))
  for(const status of ['approved','paid','funded','failed']) {
    assert.throws(()=>payments.receive({status,environment:'test'}),/DISABLED/)
    assert.throws(()=>payments.review({...review,payment:status}),/INVALID/)
  }
})

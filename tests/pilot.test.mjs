import {test} from 'node:test'
import assert from 'node:assert/strict'
import {report} from '../src/domain/pilot.ts'
const row=(metric,value,i=1)=>({metric,value,test:true,key:String(i).padStart(32,'0')})
const cohort={week:'2026-12-21',market:'guwahati',area:'dispur',category:'gig',channel:'field',observations:[
  row('filled',1),row('filled',1),row('filled',0,2),row('repeatEmployer',null),
  row('responseMinutes',20),row('responseMinutes',10,2),row('responseMinutes',15,3),
  row('outcomes',1),row('revenue',1500),row('costs',800),row('firstWorkerOutcomes',1),row('acquisitionSpend',500),
]}
test('Q6 pilot excludes synthetic observations, reports mature denominators and exact paise',()=>{
  const live=report(cohort)
  assert.deepEqual(live.results,[])
  assert.equal(live.paise.contribution,null)
  const drill=report(cohort,'drill')
  assert.deepEqual(drill.results.slice(0,3),[
    {metric:'filled',successes:1,n:2,pending:0,rate:.5},
    {metric:'repeatEmployer',successes:null,n:0,pending:1,rate:null},
    {metric:'responseMinutes',n:3,pending:0,median:15,p90:20},
  ])
  assert.deepEqual(drill.paise,{contribution:700,perOutcome:1500,perEmployer:null,perWorker:500})
  assert.ok(!JSON.stringify(drill).includes(cohort.observations[0].key))
  const pilot=report({...cohort,observations:[...cohort.observations,{...row('filled',1),test:false}]})
  assert.equal(pilot.results[0].rate,1)
  for(const bad of [row('filled',0),row('absent',2),row('costs',.1),row('unexpected',1),
    {...row('filled',1),note:'private'}])assert.throws(()=>report({...cohort,observations:[...cohort.observations,bad]},'drill'))
})

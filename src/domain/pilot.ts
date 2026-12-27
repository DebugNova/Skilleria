// Each input is a final observation for one denominator unit, never a click stream.
// The trusted upstream projection assigns a stable per-metric key, even on replay.
import { areas, kinds } from './catalog.ts'

const metrics = {
  supply: 'count', demand: 'count', employerCancellations: 'count', unfilled: 'count',
  responseMinutes: 'time', fillMinutes: 'time', resolutionMinutes: 'time',
  filled: 'ratio', hired: 'ratio', completed: 'ratio', buyerCancelled: 'ratio',
  sellerCancelled: 'ratio', absent: 'ratio', paidOnTime: 'ratio', disputed: 'ratio',
  refunded: 'ratio', repeatEmployer: 'ratio', repeatWorker: 'ratio',
  mobileAbandoned: 'ratio', slowRetrySucceeded: 'ratio', noticeDelivered: 'ratio',
  revenue: 'money', costs: 'money', acquisitionSpend: 'money',
  outcomes: 'count', newPayingEmployers: 'count', firstWorkerOutcomes: 'count',
} as const
type Metric = keyof typeof metrics
type Row = { key: string; metric: Metric; test: boolean; value: number | null }
type Cohort = {
  week: string; market: 'guwahati'; area: string; category: string
  channel: 'direct'|'referral'|'field'|'paid'; observations: Row[]
}
const invalid = () => { throw Error('INVALID_COHORT') }
export function report(c: Cohort, mode: 'pilot'|'drill' = 'pilot') {
  const date = new Date(c.week+'T00:00:00Z')
  if (typeof c.week!=='string' || !/^\d{4}-\d\d-\d\d$/.test(c.week) || date.getUTCDay()!==1 || date.toISOString().slice(0,10)!==c.week ||
    c.market!=='guwahati' || !areas.some(x=>x===c.area) || !kinds.slice(2).some(x=>x===c.category) ||
    !['direct','referral','field','paid'].includes(c.channel) || !Array.isArray(c.observations) ||
    !['pilot','drill'].includes(mode)) invalid()
  const seen = new Map<string, number|null>()
  const groups = new Map<Metric, number[]>()
  const unknown = new Map<Metric, number>()
  for (const row of c.observations) {
    const {metric, value, key} = row
    if (typeof row.test!=='boolean' || typeof key!=='string' || !/^[a-f0-9]{32}$/.test(key) ||
        !Object.hasOwn(metrics,metric) || Object.keys(row).length!==4) invalid()
    if (row.test!==(mode==='drill')) continue
    const id = metric + '/' + key
    if (seen.has(id)) {
      if (seen.get(id)!==value) throw Error('CONFLICT')
      continue
    }
    seen.set(id,value)
    const group = groups.get(metric) ?? []
    groups.set(metric,group)
    if (value===null) {
      unknown.set(metric,(unknown.get(metric)??0)+1)
      continue
    }
    if (!Number.isSafeInteger(value) || (value<0 && metric!=='revenue') ||
        (metrics[metric]==='ratio' && value>1) || (metrics[metric]==='count' && value!==1)) invalid()
    group.push(value)
  }
  function sum(values: number[]) {
    const total = values.reduce((a,b)=>a+b,0)
    if (!Number.isSafeInteger(total)) invalid()
    return total
  }
  const results = Array.from(groups, ([metric,values])=>{
    const n=values.length, pending=unknown.get(metric)??0
    values.sort((a,b)=>a-b)
    const total=n?sum(values):null
    const median=n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null
    const stats=metrics[metric]==='time'?{median,p90:n?values[Math.ceil(.9*n)-1]:null}:
      metrics[metric]==='ratio'?{successes:total,rate:n?sum(values)/n:null}:{total}
    return {metric,n,pending,...stats}
  })
  function amount(metric: Metric) {
    const v=groups.get(metric)
    return v?.length && !unknown.has(metric)?sum(v):null
  }
  const revenue=amount('revenue'), costs=amount('costs'), spend=amount('acquisitionSpend')
  function per(value:number|null,metric:Metric){
    const count=amount(metric)
    return count&&value!==null?Math.round(value/count):null
  }
  return {mode,week:c.week,market:c.market,area:c.area,category:c.category,channel:c.channel,results,
    paise:{contribution:revenue!==null&&costs!==null?sum([revenue,-costs]):null,
      perOutcome:per(revenue,'outcomes'),perEmployer:per(spend,'newPayingEmployers'),
      perWorker:per(spend,'firstWorkerOutcomes')}}
}

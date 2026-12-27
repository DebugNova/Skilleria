export type Terms = Record<string, string | number>
export const kinds = ['gig', 'part-time', 'full-time', 'contract']
export const fields: Record<string, string[]> = {
  gig: ['travel', 'break', 'cutoff', 'payDate', 'urgent'],
  'part-time': ['days', 'weeks', 'skip'],
  'full-time': ['maxPay', 'workplace', 'probation', 'benefits'],
  contract: ['lastDay', 'scope', 'certificate', 'safety', 'supervisor'],
}
export const common = [
  'title',
  'area',
  'duties',
  'eligibility',
  'experience',
  'responsible',
  'remote',
  'seats',
  'start',
  'end',
  'deadline',
  'unit',
  'pay',
  'cycle',
  'cancellation',
]
export type Listing = {
  id: string
  label: string
  terms: Terms
  state: string
  version: number
  remaining: number
  posted: string
  valid: string
  team: string
  mine: boolean
  reason: string
  filled?: string
  completed: number
  cancelled: number
}
export type Found = { items: Listing[]; total: number; next: number | null }
export type Proof = {
  id: string
  title: string
  label: string
  outcome: string
  issued: string
  visible: boolean
}
export type Shift = {
  id: string
  state: string
  start: string
  end: string
  until_at: string
  arrived: string
  departed: string
  wage: string
  minutes: number
  worker_ok: boolean
  team_ok: boolean
}
export type Event = { cmd: string; detail?: string; at: string; worker: boolean; after: string }
export type App = {
  id: string
  version: number
  job: string
  listing: Listing
  mine: boolean
  state: string
  candidate: string
  offers: Terms[]
  applied: Terms
  agreed?: Terms
  meeting: string
  blocked: boolean
  cv: string
  proof?: Proof
  qualification: string
  portfolio: string
  events: Event[]
  shifts: Shift[]
}
export type Search = Record<string, string>
export type Workspace = {
  jobs: Listing[]
  apps: App[]
  records: Proof[]
  saved: string[]
  prefs?: { discover: boolean; available_from: string; available_to: string; searches: Search[] }
  talent: { id: string; profile: Search; start: string; end: string; teams: string[] }[]
  issues: {
    id: string
    title: string
    kind: string
    claimed: boolean
    version: number
    evidence?: { reason: string; terms: Terms; events: Event[]; shift?: Shift }
  }[]
}
export const routes = ['work', 'hire', 'careers', 'saved', 'applications', 'schedule', 'inbox']
export function workPath(path: string) {
  return routes.includes(path) || /^work\/[a-f0-9-]{36}$/.test(path)
}
export const localTime = (v: string) =>
  v ? new Date(Date.parse(v) + 19800000).toISOString().slice(0, 16) : ''
export const instant = (s: string | number) => Date.parse(s + '+05:30')
export const hours = (d: Terms) => (instant(d.end) - instant(d.start)) / 3600000
const searchKeys = ['q', 'kind', 'area', 'day', 'remote', 'experience', 'duration', 'unit']
// Everything the address bar may send to the search function. Unknown keys and oversized text are dropped.
export function searchFrom(query: string): Search {
  const found = [...new URLSearchParams(query)].filter(([k, v]) => searchKeys.includes(k) && v)
  const f = Object.fromEntries(found.map(([k, v]) => [k, k === 'q' ? v.trim().slice(0, 80) : v]))
  if (f.day && !/^\d{4}-\d\d-\d\d$/.test(f.day)) delete f.day
  return f
}

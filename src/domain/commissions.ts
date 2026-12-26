export const commissionPath = (path: string) =>
  ['services', 'freelance', 'provider'].includes(path) ||
  /^(services|projects|bookings|contracts)\/[a-f0-9-]{36}$/.test(path)
export type Terms = Record<string, string | number | string[] | TermsList | boolean> & {
  title?: string
  plan?: TermsList
  areas?: string[]
}
type TermsList = Terms[]
export type Listing = { id: string; terms: Terms; version: number; valid?: string }
export type Service = Listing & {
  mine: boolean
  credential: string
  state: string
  reason?: string
  listed: boolean
}
export type Post = { id: number; body: string; attachment?: string; mine: boolean; created: string }
export type Bid = {
  id: string
  version: number
  offers: Terms[]
  service: string
  label: string
  unread: number
  closed: boolean
  messages: Post[]
  shortlisted: boolean
}
export type Step = {
  id: string
  seq: number
  state: string
  terms: Terms
  revisions: number
  reason: string
  files: { id: string; created: string }[]
}
export type Summary = {
  currency: 'INR'
  total: number
  payoutBasis: number
  payment: 'disabled'
  revision: number
}
export type Project = Listing & {
  mine: boolean
  local: boolean
  address?: string
  photo?: string
  reason: string
  state: string
  winner: string
  bids: Bid[]
  steps: Step[]
  summary?: Summary
  changes: Terms[]
  pending?: Terms
  evidence: string
  extras: number
  history: { action: string; note: string; at: string; step?: string; detail?: Terms }[]
}
export type Desk = {
  services: Service[]
  projects: Project[]
  review: Listing[]
  issues: { id: string; kind: string; note?: string }[]
}
export type Board = { services: Listing[]; briefs: Listing[] }
export function slot(j: Project) {
  return (
    j.changes.findLast((t) => t.kind === 'move') ??
    j.bids.find((b) => b.id === j.winner)?.offers.at(-1) ??
    j.terms
  )
}
export function paise(text: string) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(text)) throw Error('INVALID')
  const [whole, frac = ''] = text.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}
// Phase 5 adapters must explicitly replace this boundary. Workflow approval cannot post a payment.
export type PaymentPort = { review: (terms: Summary) => Summary; receive: (event: unknown) => never }
export const payments: PaymentPort = {
  review(terms) {
    if (
      terms.currency !== 'INR' ||
      terms.payment !== 'disabled' ||
      !Number.isSafeInteger(terms.total) ||
      terms.total <= 0 ||
      terms.total !== terms.payoutBasis
    )
      throw Error('INVALID')
    return terms
  },
  receive() {
    throw Error('DISABLED')
  },
}

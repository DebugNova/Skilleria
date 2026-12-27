export const destinations = [
  'dashboard',
  'billing',
  'contact',
  'settings',
  'passport',
  'provider',
  'onboarding',
  'admin',
  'notifications',
  'inbox',
  'business',
  'login',
  'join',
  'recover',
  'auth/callback',
  'legal/terms',
  'legal/privacy',
  'p/view',
]
export function identityRoute(path: string) {
  return destinations.includes(path) || /^business\/[a-f0-9-]{36}$/.test(path)
}
export function returnPath(value: string | null) {
  if (
    !value ||
    !/^\/(applications|saved|schedule|inbox|(work|services|projects|contracts|bookings)\/[a-f0-9-]{36}|billing|contact|dashboard|settings|passport|provider|onboarding|notifications|admin|business(\/[a-f0-9-]{36})?|(work|services|freelance|careers|hire)(\?[^#\\\s]*)?)$/.test(
      value,
    )
  )
    return '/dashboard'
  return value
}
export const fields = [
  'name',
  'skills',
  'locality',
  'availability',
  'areas',
  'experience',
  'education',
  'languages',
  'certifications',
  'references',
  'portfolio',
] as const
export const roles = ['worker', 'provider', 'recruiter', 'customer', 'client', 'freelancer'] as const
export type Profile = Partial<Record<(typeof fields)[number], string>>
export type Check =
  'draft' | 'submitted' | 'reviewing' | 'approved' | 'changes' | 'rejected' | 'revoked' | 'expired'
export type Expiry = { id: string; expires: string }
export type Team = {
  id: string
  label: string
  version: number
  state: Check
  owner: boolean
  reason?: string
  valid_until?: string
  invites?: Expiry[]
  members?: { id: string; name: string }[]
  assigned?: boolean
  claimable?: boolean
  canRevoke?: boolean
  contact?: string
  subject?: string
}
export type Workspace = {
  account: {
    id: string
    version: number
    profile: Profile
    visible: string[]
    active_role: (typeof roles)[number]
    eligible: boolean
    closure: string | null
    restricted: boolean
    marketing: boolean
    updates: boolean
    locale: string
  }
  preview: Profile
  shares: Expiry[]
  teams: Team[]
  queue?: Team[]
  authority?: 'reviewer' | 'lead'
  files: { id: string; team: string | null; created: string }[]
  messages: { id: number; kind: string; seen: boolean; created: string }[]
  reports?: { id: string; reason: string; team: string; escalated: boolean; subject?: string }[]
  audit?: {
    actor: string
    team: string
    command: string
    reason: string
    recorded: string
    after_state?: Check
  }[]
}
export function validateText(value: string) {
  if (!value.trim() || new TextEncoder().encode(value).length > 65536 || /[<>]/.test(value))
    throw Error('INVALID')
  return value
}

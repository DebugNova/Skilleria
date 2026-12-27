import { useEffect, type ReactNode } from 'react'
import {
  Bell, BookOpen, Bookmark, BriefcaseBusiness, Building2, CalendarDays, FileCheck2, House, Inbox,
  LogOut, MessagesSquare, ReceiptText, Search, Settings2, ShieldCheck, UserCog, UsersRound,
} from 'lucide-react'
import { copy } from '@/i18n'
import type { Dye } from '@/silk/scenes'
import { Silk } from '@/components/silk'
import { textFor } from '../commerce/copy'
import { words } from '../work/copy'
import { checked, type Controls } from './client'

// The title of every signed-in page, on a strip of cloth in that section's colour.
const dyes: Record<string, Dye> = {
  work: 'gig', saved: 'gig', applications: 'gig', hire: 'contract', business: 'contract', careers: 'full-time',
  passport: 'full-time', schedule: 'part-time', provider: 'services', services: 'services', freelance: 'freelance',
  inbox: 'freelance', billing: 'white', contact: 'white', settings: 'white',
}
export function DeskHead({ title, section, pill, children }: { title: ReactNode; section: string; pill?: string; children?: ReactNode }) {
  return (
    <div className="deskScene">
      <Silk scene="strip" dye={dyes[section] ?? 'part-time'} />
      <div className="row">
        <h1>{title}</h1>
        {pill && <span className="pill">{pill}</span>}
      </div>
      {children}
    </div>
  )
}
export function Logout({ run, client, l }: Controls) {
  return (
    <button
      onClick={() =>
        run(async () => {
          checked(await client.auth.signOut({ scope: 'local' }))
          location.replace('/login')
        })
      }
    >
      <LogOut size={19} />
      {l('logout')}
    </button>
  )
}
// Without a workspace yet, the menu still works: a page can be left while it loads.
type Frame = Pick<Controls, 'lang' | 'l'> & Partial<Controls>
export function Shell({ c, active, children }: { c: Frame; active: string; children: ReactNode }) {
  const { w, lang, l } = c,
    t = copy[lang],
    work = words(lang),
    desk = textFor(lang)
  const groups = [
    [
      ['dashboard', House, l('dashboard')],
      ['work', Search, t.work],
      ['applications', FileCheck2, work('applications')],
      ['schedule', CalendarDays, work('schedule')],
      ['saved', Bookmark, work('saved')],
      ['inbox', Inbox, work('inbox')],
    ],
    [
      ['passport', BookOpen, t.passport],
      ['careers', BriefcaseBusiness, t.careers],
      ['provider', UserCog, l('provider')],
      ['hire', UsersRound, t.hire],
      ['business', Building2, l('business')],
    ],
    [
      ['notifications', Bell, l('notifications')],
      ['billing', ReceiptText, desk('billing')],
      ['contact', MessagesSquare, desk('contact')],
      ['settings', Settings2, l('settings')],
      ...(w?.authority ? ([['admin', ShieldCheck, l('admin')]] as const) : []),
    ],
  ] as const
  // On phones the site's own menu and bottom bar take over from this column, so they need to know these two things.
  const unread = !!w?.messages.some((m) => !m.seen),
    staff = !!w?.authority
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('skilleria-frame', { detail: { unread, staff } }))
  }, [unread, staff])
  return (
    <div className="desk">
      <aside>
        <nav id="workspaceMenu" aria-label={l('dashboard')}>
          {groups.map((group, n) => (
            <div key={n}>
              {group.map(([k, Icon, label]) => (
                <a key={k} aria-current={active === k ? 'page' : undefined} href={'/' + k}>
                  <Icon size={19} />
                  {label}
                  {k === 'notifications' && unread && <span className="unread" />}
                </a>
              ))}
            </div>
          ))}
        </nav>
        {w ? (
          <Logout {...(c as Controls)} />
        ) : (
          <button disabled>
            <LogOut size={19} />
            {l('logout')}
          </button>
        )}
      </aside>
      <div className="workspace">{children}</div>
    </div>
  )
}

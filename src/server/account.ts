import type {AccountLabels} from '@/components/navigation'
import type {Config} from '@/features/identity/client'
import {translate} from '@/features/identity/copy'
import {textFor} from '@/features/commerce/copy'
import {words} from '@/features/work/copy'
import type {Locale} from '@/i18n'
// Accounts exist in connected development only. The key is the publishable one, meant for browsers.
export function accountConfig():Config|null{
  const {APP_ENV:env,NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key}=process.env
  return env==='development'&&url&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key?.startsWith('sb_publishable_')?{url,key}:null
}
// The words of the account menu, in the page's language only.
export function accountLabels(lang:Locale):AccountLabels{
  const l=translate(lang),work=words(lang),desk=textFor(lang)
  return {applications:work('applications'),schedule:work('schedule'),saved:work('saved'),messages:work('inbox'),inbox:l('inbox'),
    provider:l('provider'),business:l('business'),notifications:l('notifications'),billing:desk('billing'),contact:desk('contact'),
    settings:l('settings'),admin:l('admin'),join:l('join'),logout:l('logout'),failure:l('failure'),
    account:lang==='hi'?'खाता':lang==='as'?'একাউণ্ট':'Account'}
}

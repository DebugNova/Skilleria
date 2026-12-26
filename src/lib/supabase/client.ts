import {createClient} from '@supabase/supabase-js'
import type { Database } from './database.types'

// Anonymous catalog only. Never forward a user's credentials into public reads.
export function publicClient(
  url=process.env.NEXT_PUBLIC_SUPABASE_URL,
  key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
){
  if(!url||!key?.startsWith('sb_publishable_')||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))return null
  return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
}

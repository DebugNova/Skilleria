import {spawn} from 'node:child_process'
const args=['node_modules/next/dist/bin/next','start','-H',process.argv.includes('--lan')?'0.0.0.0':'127.0.0.1','-p',process.env.PORT||'3000']
const child=spawn(process.execPath,args,{stdio:'inherit',env:{
  ...process.env,APP_ENV:'local',NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'',NEXT_TELEMETRY_DISABLED:'1'
}})
child.on('exit',code=>{process.exitCode=code??1})

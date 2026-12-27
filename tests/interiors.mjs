import {chromium} from 'playwright-core'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {serve} from './server.mjs'
import {fixture,inspect} from './browser-actors.mjs'
import {freshDatabase} from '../scripts/database.mjs'
import {pages} from '../src/domain/routes.ts'
import {destinations} from '../src/domain/identity.ts'

// SCOPE=public or SCOPE=account runs one half. They share nothing, so they can run side by side.
const scope=process.env.SCOPE??'all'
// WIDTHS=360,1440 checks only those, so one run can be split into independent parts.
const some=process.env.WIDTHS?.split(',').map(Number)
const sizes=list=>some?list.filter(w=>some.includes(w)):list
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
const publicSite=await serve()
const app=await serve('identity')
const db=await freshDatabase()
const errors=[]
const screenshots=process.env.PAGE_SHOTS==='1'
const output='test-results/interiors'
if(screenshots)mkdirSync(output,{recursive:true})

async function visit(page,server,route,lang,mode){
  const url=new URL('/'+route,server.url)
  url.searchParams.set('lang',lang)
  const response=await page.goto(url.href)
  const label=[mode,route.replace(/[/?=&]/g,'-'),lang,page.viewportSize().width].join('-')
  assert.equal(response.status(),route==='unknown-page'?404:200,label)
  await page.locator('main h1').first().waitFor()
  // The outline of a page counts as loading, not as the page.
  await page.locator('.bones:visible').first().waitFor({state:'hidden'})
  // A completed but empty search stays live as a status region.
  await page.locator('.identity .note[role="status"]').first().waitFor({state:'hidden',timeout:5000})
  const problems=await page.evaluate(async()=>{
    await document.fonts.ready
    const issues=[]
    if(document.documentElement.scrollWidth>innerWidth)issues.push('document')
    const form=document.querySelector('.mast .search')
    if(form&&form.getBoundingClientRect().top-document.querySelector('.mast .lead').getBoundingClientRect().bottom<16)issues.push('search spacing')
    for(const el of document.querySelectorAll('main :is(a,button,h1,h2,h3,summary),header a,footer a')){
      if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)issues.push(el.tagName+'.'+el.className)
    }
    return issues
  })
  if(problems.length){errors.push([label,problems.slice(0,3)]);console.log(label,problems)}
  if(screenshots&&lang==='en'&&[360,1440].includes(page.viewportSize().width))
    await page.screenshot({path:output+'/'+label+'.jpg',type:'jpeg',quality:76,fullPage:true})
  if(lang==='en'&&page.viewportSize().width===360){
    try{await inspect(page)}catch(e){errors.push([label,e.actual])}
  }
}
try{
  if(scope!=='account'){
  const guest=await browser.newPage({reducedMotion:'reduce',hasTouch:true})
  guest.on('pageerror',e=>errors.push(['guest',e.name]))
  guest.setDefaultTimeout(6000)
  const common=[...pages.slice(1),'legal/terms','legal/privacy','legal/fees','error','unknown-page','unavailable']
  const gated=[...destinations.filter(x=>!common.includes(x)),'saved','applications','schedule','legal/refunds','legal/cancellations',...['work','projects','services','bookings','contracts','orders','cases','business'].map(k=>k+'/1')]
  for(const width of sizes([360,1440,320,390,768,1024])){
    await guest.setViewportSize({width,height:850})
    for(const lang of ['en','hi','as']){
      for(const route of [...common,...(lang==='en'&&[360,1440,320].includes(width)?gated:[])])await visit(guest,publicSite,route,lang,'public')
    }
    console.log('Public routes checked',width)
  }
  await guest.setViewportSize({width:320,height:740})
  await guest.goto(publicSite.url+'/hire?lang=en')
  await guest.getByRole('button',{name:'Select city'}).click()
  await guest.locator('dialog[open]').waitFor()
  await guest.keyboard.press('Escape')
  await guest.locator('a[href="#plan"]').click()
  await guest.waitForURL(/#plan$/)
  assert.ok(await guest.locator('.planner').evaluate(el=>el.getBoundingClientRect().top<innerHeight))
  const box=guest.locator('.planner input').first()
  await box.check()
  await guest.locator('.planner button').click()
  assert.equal(await box.isChecked(),false)
  await guest.goto(publicSite.url+'/help')
  await guest.locator('summary').nth(1).click()
  assert.equal(await guest.locator('details[open]').count(),2)
  await guest.goto(publicSite.url+'/services')
  await guest.locator('.chips a').first().click()
  await guest.waitForURL(/q=Cleaning/)
  assert.equal(await guest.getByRole('searchbox').inputValue(),'Cleaning')
  await guest.close()
  }
  if(scope!=='public'){

  const ctx=await browser.newContext({reducedMotion:'reduce',hasTouch:true})
  const actor=await fixture(ctx,db)
  await db.query('insert into identity_private.accounts(id,eligible) values ($1,true)',[actor.id])
  const page=await ctx.newPage()
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>errors.push(['app',e.name]))
  for(const width of sizes([360,1440])){
    await page.setViewportSize({width,height:850})
    for(const route of ['join','recover','login','hire','careers','services','work','freelance','legal/privacy','legal/terms','auth/callback','p/view'])
      await visit(page,app,route,'en','guest')
  }
  await page.goto(app.url+'/login')
  await page.locator('[name=email]').fill(actor.email)
  await page.locator('[name=password]').fill(randomUUID())
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  await page.waitForURL(app.url+'/dashboard')
  const account=['dashboard','notifications','settings','work','hire','careers','inbox','applications','schedule','saved','business','passport','billing','contact','admin','provider','services','freelance']
  for(const width of sizes([360,1440,320])){
    await page.setViewportSize({width,height:850})
    for(const lang of width===320?['hi','as','en']:['en']){
      for(const route of account)await visit(page,app,route,lang,'account')
    }
    console.log('Account routes checked',width)
    const absent='00000000-0000-4000-8000-000000000000'
    for(const path of ['work','services','business','projects','contracts','bookings'])
      await visit(page,app,path+'/'+absent,'en','missing')
  }
  await page.setViewportSize({width:320,height:850})
  await page.goto(app.url+'/dashboard')
  await page.locator('.quick').getByRole('button',{name:'Account'}).click()
  await page.locator('dialog[open] a[href="/notifications"]').click()
  await page.waitForURL(app.url+'/notifications')
  }
  assert.deepEqual(errors,[])
  console.log('Public, gated and account route layouts, checklists, FAQ, search suggestions and account navigation passed')
}finally{
  await browser.close()
  await app.close()
  await publicSite.close()
  await db.close()
}

import {chromium,firefox,webkit} from 'playwright-core'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {fixture,inspect} from './browser-actors.mjs'
import {freshDatabase} from '../scripts/database.mjs'
import {serve} from './server.mjs'

// The phone frame: bottom bar, sheets and reach on real screen shapes, upright and on their side.
// ENGINE=webkit runs one browser. PART=layout|menus|account runs one part. None of them share anything, so they can run side by side.
const engines={chromium,firefox,webkit}
const part=process.env.PART??'all',names=process.env.ENGINE?.split(',')??Object.keys(engines)
const shapes=[[320,568],[360,640],[360,800],[390,844],[412,915],[430,932],[600,960],[768,1024],[844,390],[667,375],[932,430]]
const open=(browser,name,[width,height],extra={})=>browser.newContext({viewport:{width,height},hasTouch:true,...(name==='firefox'?{}:{isMobile:true}),...extra})

const measure=()=>{
  const issues=[],box=el=>el.getBoundingClientRect(),shown=el=>el.checkVisibility({visibilityProperty:true})&&box(el).width>0
  if(document.documentElement.scrollWidth>innerWidth)issues.push('sideways scroll '+document.documentElement.scrollWidth)
  const tabs=[...document.querySelectorAll('.quick :is(a,button)')].filter(shown),bar=box(document.querySelector('.quick'))
  if(tabs.length!==5)issues.push('tabs '+tabs.length)
  if(Math.abs(bar.bottom-innerHeight)>1||bar.width<innerWidth-1)issues.push('bar is off the bottom edge')
  for(const el of [...tabs,...[...document.querySelectorAll('.siteHeader :is(a,button)')].filter(shown)]){
    const b=box(el)
    if(b.height<44||b.width<44)issues.push('small target '+(el.innerText||el.ariaLabel)+' '+Math.round(b.width)+'x'+Math.round(b.height))
    if(el.scrollWidth>el.clientWidth+1||b.left<-1||b.right>innerWidth+1)issues.push('clipped '+(el.innerText||el.ariaLabel))
  }
  // iOS zooms the whole page into any field with smaller type.
  for(const el of document.querySelectorAll('main :is(input,select,textarea)'))if(shown(el)&&parseFloat(getComputedStyle(el).fontSize)<16)issues.push('field type '+el.name)
  for(const el of document.querySelectorAll('main :is(h1,h2,h3,.btn)'))if(shown(el)&&el.scrollWidth>el.clientWidth+2)issues.push('cut text '+el.innerText.slice(0,30))
  return issues
}
const reachable=()=>{
  scrollTo({top:document.body.scrollHeight,behavior:'instant'})
  const last=document.querySelector('.endFoot').getBoundingClientRect(),bar=document.querySelector('.quick').getBoundingClientRect()
  return last.bottom<=bar.top+1
}
async function layout(browser,name,site){
  const problems=[]
  await Promise.all([shapes.slice(0,4),shapes.slice(4,8),shapes.slice(8)].map(async set=>{
    for(const shape of set){
      const ctx=await open(browser,name,shape,{reducedMotion:'reduce'}),p=await ctx.newPage()
      for(const lang of ['en','hi','as'])for(const route of lang==='en'||shape[0]<=390?['','work','hire','help']:['']){
        await p.goto(site.url+'/'+route+'?lang='+lang)
        await p.evaluate(()=>document.fonts.ready)
        const found=await p.evaluate(measure)
        if(!await p.evaluate(reachable))found.push('the bar covers the end of the page')
        if(found.length)problems.push([shape.join('x'),lang,'/'+route,...found.slice(0,4)])
      }
      await ctx.close()
    }
  }))
  assert.deepEqual(problems,[])
  console.log(name,shapes.length,'screen shapes, three languages: fit, targets, bar and page end passed')
}
const top=p=>p.locator('dialog.menuSheet').evaluate(el=>el.checkVisibility({visibilityProperty:true})?Math.round(el.getBoundingClientRect().top):null)
async function menus(browser,name,site){
  for(const shape of [[390,844],[320,568],[844,390]]){
    const ctx=await open(browser,name,shape),p=await ctx.newPage(),faults=[]
    p.setDefaultTimeout(8000);p.on('pageerror',e=>faults.push(e.message))
    await p.goto(site.url+'/services?lang=en')
    const button=p.getByRole('button',{name:'Menu'}),sheet=p.locator('dialog.menuSheet'),shut=()=>p.waitForFunction(()=>!document.querySelector('dialog.menuSheet').checkVisibility({visibilityProperty:true}))
    // The browser's own list of running transitions proves the motion. Frames are sampled too, where the machine draws enough of them.
    const film=act=>p.evaluate(async act=>{
      const el=document.querySelector('dialog.menuSheet'),seen=[]
      if(act==='open')document.querySelector('.siteHeader .mobile').click();else el.close()
      const slide=el.getAnimations().find(a=>a.transitionProperty==='translate')
      const start=performance.now();let early=0
      for(;performance.now()<start+650;){await new Promise(requestAnimationFrame);if(el.checkVisibility({visibilityProperty:true}))seen.push(el.getBoundingClientRect().top);if(performance.now()<start+300)early++}
      return {seen,early,slides:slide?slide.effect.getTiming().duration:0}
    },act)
    const smooth=({seen,early,slides},rest,way)=>{
      assert.ok(slides>=300,way+' slides')
      if(early>6)assert.ok(seen.filter(y=>y>rest+4&&y<shape[1]-4).length>=3,way+' without jumping '+seen.slice(0,6))
    }
    await p.locator('dialog.menuSheet').waitFor({state:'attached'})
    const rise=await film('open')
    await p.waitForTimeout(150)
    const rest=await top(p)
    smooth(rise,rest,'opening')
    assert.ok(Math.abs(await sheet.evaluate(el=>el.getBoundingClientRect().bottom)-shape[1])<=1,'sits on the bottom edge')
    // Every link can be brought into view, and none is cut.
    for(const link of await sheet.locator('a').all()){
      await link.scrollIntoViewIfNeeded()
      const [inside,wide]=await link.evaluate(el=>{const b=el.getBoundingClientRect();return [b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth,el.scrollWidth<=el.clientWidth+1&&b.height>=44]})
      assert.ok(inside&&wide,await link.innerText())
    }
    assert.equal(await sheet.locator('a[aria-current]').innerText(),'Services')
    const y=await p.evaluate(()=>scrollY)
    await p.mouse.move(shape[0]/2,20);if(name!=='webkit')await p.mouse.wheel(0,500)
    assert.equal(await p.evaluate(()=>scrollY),y,'the page behind stays put')
    if(name==='chromium'&&shape[0]===390)await inspect(p)
    smooth(await film('close'),rest,'closing')
    await shut()
    // A short pull springs back, a long one closes, and so do the backdrop, the button and the keyboard.
    const pull=async far=>{const x=shape[0]/2-60,start=await top(p)+16;await p.mouse.move(x,start);await p.mouse.down();await p.mouse.move(x,start+far/2,{steps:4});await p.mouse.move(x,start+far,{steps:4});await p.waitForTimeout(120);await p.mouse.move(x,start+far);await p.mouse.up()}
    const show=async()=>{await button.click();await p.waitForTimeout(560)}
    await show();await pull(18);await p.waitForTimeout(500)
    assert.ok(Math.abs(await top(p)-rest)<=1,'springs back')
    await pull(shape[1]*.45);await shut()
    await show();await p.mouse.click(shape[0]/2,6);await shut()
    await show();await sheet.getByRole('button',{name:'Close'}).click();await shut()
    await show();await p.keyboard.press('Escape');await shut()
    assert.ok(await button.evaluate(el=>el===document.activeElement),'focus returns')
    await show();await sheet.getByRole('link',{name:'Hire Talent'}).click();await p.waitForURL('**/hire')
    assert.equal(await p.locator('.quick a[aria-current]').innerText(),'Hire Talent')
    await p.locator('.quick').getByText('Home').click();await p.waitForURL(site.url+'/')
    assert.deepEqual(faults,[])
    await ctx.close()
  }
  // A closed menu costs nothing: no script's font is fetched for words nobody has asked to see.
  const thrift=await open(browser,name,[360,640]),t=await thrift.newPage(),fonts=[]
  t.on('request',r=>{if(r.url().includes('/anek-'))fonts.push(r.url())})
  await t.goto(site.url+'/work?lang=en',{waitUntil:'networkidle'});await t.waitForTimeout(400)
  assert.deepEqual(fonts,[])
  await thrift.close()
  // A tap that lands before the page's code still opens the menu.
  const late=await open(browser,name,[360,640]),q=await late.newPage()
  await q.route('**/_next/static/chunks/**',async route=>{await new Promise(done=>setTimeout(done,1500));await route.continue()})
  await q.goto(site.url+'/work?lang=en',{waitUntil:'commit'})
  await q.locator('.siteHeader .mobile').click()
  assert.equal(await q.locator('dialog[open]').count(),0)
  await q.locator('dialog[open]').getByText('Hire Talent').waitFor({timeout:12000})
  await late.close()
  const wide=await browser.newPage({viewport:{width:1440,height:900}})
  await wide.goto(site.url)
  assert.equal(await wide.locator('.quick').isVisible(),false)
  await wide.close()
  console.log(name,'menu motion, reach, pull, backdrop, close, Escape and tabs passed')
}
async function account(browser,name){
  const app=await serve('identity'),db=await freshDatabase()
  try{
    const ctx=await open(browser,name,[360,740],{reducedMotion:'reduce'}),actor=await fixture(ctx,db),p=await ctx.newPage(),faults=[]
    p.setDefaultTimeout(9000);p.on('pageerror',e=>faults.push(e.message))
    await db.query('insert into identity_private.accounts(id,eligible) values ($1,true)',[actor.id])
    await p.goto(app.url+'/login')
    assert.deepEqual(await p.locator('.quick .forGuest a').allInnerTexts(),['Home','Find Work','Services','Hire Talent','Sign in'])
    await p.locator('[name=email]').fill(actor.email);await p.locator('[name=password]').fill(randomUUID())
    await p.locator('.access form .btn').click();await p.waitForURL('**/dashboard')
    // The same bar on account pages and public ones.
    const problems=[]
    for(const lang of ['hi','as','en'])for(const route of ['dashboard','work','inbox','passport','billing','services','']){
      await p.goto(app.url+'/'+route+'?lang='+lang)
      await p.locator('main h1:visible').first().waitFor();await p.locator('.bones:visible').first().waitFor({state:'hidden'})
      const found=await p.evaluate(measure)
      if(!await p.evaluate(reachable))found.push('the bar covers the end of the page')
      if(found.length)problems.push([lang,'/'+route,...found.slice(0,4)])
    }
    assert.deepEqual(problems,[])
    await p.goto(app.url+'/not-a-page')
    await p.locator('.quick').getByRole('link',{name:'Applications'}).waitFor()
    await p.goto(app.url+'/help')
    await p.locator('.quick').getByRole('button',{name:'Account'}).click()
    const sheet=p.locator('dialog.menuSheet')
    await sheet.getByRole('button',{name:'Sign out'}).waitFor()
    for(const page of ['applications','schedule','saved','inbox','passport','provider','business','notifications','billing','contact','settings'])
      assert.equal(await sheet.locator(`a[href="/${page}"]`).count(),1,page)
    await sheet.locator('a[href="/schedule"]').click();await p.waitForURL('**/schedule')
    // Signing out works from a public page too, where no account code is loaded yet.
    await p.goto(app.url+'/safety')
    await p.locator('.quick').getByRole('button',{name:'Account'}).click()
    await sheet.getByRole('button',{name:'Sign out'}).click();await p.waitForURL('**/login')
    await p.locator('.quick').getByRole('link',{name:'Sign in'}).waitFor()
    await p.goto(app.url+'/dashboard');await p.locator('[name=email]').waitFor()
    assert.deepEqual(faults,[])
    console.log(name,'account bar, menu, reach and sign-out passed')
  }finally{await app.close();await db.close()}
}
const site=part==='account'?null:await serve()
try{
  if(site){
    const app=await (await fetch(site.url+'/manifest.webmanifest')).json()
    assert.equal(app.display,'standalone')
    for(const icon of app.icons)assert.equal((await fetch(site.url+icon.src)).status,200)
    assert.match(await (await fetch(site.url)).text(),/viewport-fit=cover/)
  }
  await Promise.all(names.map(async name=>{
    const browser=await engines[name].launch({executablePath:name==='chromium'?process.env.CHROME_BIN:name==='webkit'?process.env.WEBKIT_BIN:process.env.FIREFOX_BIN})
    try{
      if(part==='all'||part==='menus')await menus(browser,name,site)
      if(part==='all'||part==='layout')await layout(browser,name,site)
      if(part==='all'||part==='account')await account(browser,name)
    }finally{await browser.close()}
  }))
}finally{await site?.close()}

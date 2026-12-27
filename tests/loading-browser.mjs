import {chromium,firefox,webkit} from 'playwright-core'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {fixture,inspect} from './browser-actors.mjs'
import {freshDatabase} from '../scripts/database.mjs'
import {serve} from './server.mjs'

// What people see between a tap and the next page, on a phone and a desktop. ENGINE=chromium runs one browser.
const engines={chromium,firefox,webkit}
const site=await serve('identity'),db=await freshDatabase()
const wait=ms=>new Promise(done=>setTimeout(done,ms))
async function exercise(name,width){
  const label=name+' '+width,browser=await engines[name].launch({executablePath:name==='chromium'?process.env.CHROME_BIN:undefined})
  try{
    const ctx=await browser.newContext({viewport:{width,height:width<600?844:900}}),errors=[]
    // The ribbon is drawn in software here and has its own tests. Leave it out so timings are about the page.
    await ctx.addInitScript(()=>{
      const real=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(kind,...rest){return kind.startsWith('webgl')?null:real.call(this,kind,...rest)}
    })
    const actor=await fixture(ctx,db)
    await db.query('insert into identity_private.accounts(id,eligible) values ($1,true)',[actor.id])
    const p=await ctx.newPage()
    p.setDefaultTimeout(9000)
    // Chromium reports a skipped cross-fade when pages change faster than it can draw them. Nothing is lost.
    p.on('pageerror',e=>{if(!e.message.includes('ViewTransition'))errors.push(e.message.slice(0,120))})
    let lag=0
    await p.route('**/rest/v1/rpc/**',async route=>{await wait(lag);await route.fallback()})
    const line=p.locator('.passage'),bones=p.locator('.bones:visible')
    const place=()=>p.locator('main h1:visible').first().evaluate(el=>[el.textContent,Math.round(el.getBoundingClientRect().top)])
    const settled=async()=>{await bones.first().waitFor({state:'hidden'});await p.evaluate(()=>document.fonts.ready)}

    // A guest gets the real title at once and an outline below it. The title stays put when the content lands.
    lag=1200
    await p.goto(site.url+'/services')
    await bones.first().waitFor()
    await p.evaluate(()=>document.fonts.ready)
    const early=await place()
    assert.equal(await p.locator('.forMember:visible').count(),0)
    assert.equal(await p.getByText('Please wait').count(),0)
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' outline fits')
    if(name==='chromium')await inspect(p)
    await settled()
    assert.deepEqual(await place(),early,label)
    lag=0

    // Hold the next page back. The tap is answered in the meantime, and an open menu gets out of the way.
    // Chromium may already hold the page from the hover, and prefetches escape this delay, so switch them off for this part.
    await p.evaluate(()=>document.querySelector('script[type=speculationrules]').remove())
    // Playwright itself waits out a held navigation, so the page notes what it showed half a second after the tap.
    await p.route('**/freelance',async route=>{await wait(1100);await route.continue()})
    await p.evaluate(()=>addEventListener('click',e=>e.target.closest('a')&&setTimeout(()=>{
      const bar=document.querySelector('.passage')
      sessionStorage.setItem('seen',JSON.stringify({state:bar.dataset.state,width:bar.getBoundingClientRect().width/innerWidth,
        menus:document.querySelectorAll('dialog[open]').length,going:document.querySelector('[data-going]')?.getAttribute('href')}))
    },500)))
    if(width<600)await p.getByRole('button',{name:'Menu'}).click()
    await p.locator(width<600?'dialog[open] a[href="/freelance"]':'.siteHeader nav.desktop a[href="/freelance"]').click()
    await p.waitForURL(site.url+'/freelance')
    const seen=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('seen')))
    assert.deepEqual([seen.state,seen.menus,seen.going],['going',0,'/freelance'],label)
    assert.ok(seen.width>.2,label+' line moves '+seen.width)
    await settled()
    assert.notEqual(await line.getAttribute('data-state'),'going')

    // Links handled without a full load finish the line, and links that lead nowhere new never start it.
    await p.locator('footer a[href="/safety"]').click()
    await p.waitForURL(site.url+'/safety')
    await p.waitForFunction(()=>!document.querySelector('.passage').dataset.state&&!document.querySelector('[data-going]'))
    await p.locator('footer a[href="/safety"]').click()
    await wait(200)
    assert.ok(!await line.getAttribute('data-state'),label+' same page')

    // Members get their menu and page title before the account arrives.
    await p.goto(site.url+'/login')
    await p.locator('[name=email]').fill(actor.email)
    await p.locator('[name=password]').fill(randomUUID())
    await p.getByRole('button',{name:'Sign in',exact:true}).click()
    await p.waitForURL(site.url+'/dashboard')
    await settled()
    lag=900
    for(const path of ['applications','settings','hire']){
      await p.goto(site.url+'/'+path)
      await bones.first().waitFor()
      const before=await place()
      assert.equal(await p.locator('.forGuest:visible').count(),0,label+' '+path)
      assert.ok(await p.locator(':is(.desk,.quick):visible a[href="/dashboard"]:visible').count(),label+' menu')
      await settled()
      assert.deepEqual(await place(),before,label+' '+path)
    }
    // A long wait explains itself.
    lag=7500
    await p.goto(site.url+'/work')
    await p.getByText('Still loading. Your connection looks slow.').first().waitFor()
    assert.deepEqual(errors,[],label)
    console.log(label,'outline, tap feedback, member frame and slow notice passed')
  }catch(e){throw Error(label+' · '+e.message.slice(0,600)+e.stack.split('\n').filter(l=>l.includes('loading-browser')).join(' '))}
  finally{await browser.close()}
}
try{
  const names=process.env.ENGINE?[process.env.ENGINE]:Object.keys(engines)
  const results=[]
  for(const n of names)results.push(...await Promise.allSettled([390,1440].map(w=>exercise(n,w))))
  const failed=results.filter(r=>r.status==='rejected')
  for(const f of failed)console.error(f.reason.message)
  assert.equal(failed.length,0)
}finally{await site.close();await db.close()}

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { inspect } from './browser-actors.mjs'
import { serve } from './server.mjs'
import { pages } from '../src/domain/routes.ts'

const server=await serve()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
try {
  const api=server.url+'/api/v1/opportunities'
  // Exclude server startup from the steady-state load samples.
  assert.equal((await fetch(api)).status,200)
  for(const n of [8,24]){
    const times=await Promise.all(Array.from({length:n},async()=>{
      const start=performance.now()
      const result=await fetch(api+'?kind=gig')
      assert.equal(result.status,200)
      assert.deepEqual((await result.json()).items,[])
      return performance.now()-start
    }))
    const p95=Math.ceil(times.sort((a,b)=>a-b)[Math.ceil(n*.95)-1])
    console.log('Q6.2 catalog',n,'clients p95',p95,'ms')
    assert.ok(p95<2000)
  }
  mkdirSync('test-results',{recursive:true})
  for(const width of [360,1440]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
    const external=[]
    const errors=[]
    page.on('request',r=>{if(!r.url().startsWith(server.url+'/'))external.push(r.resourceType())})
    page.on('pageerror',e=>errors.push(e.name))
    const links=new Set()
    for(const path of [...pages,'legal/terms','legal/fees','legal/privacy']){
      const res=await page.goto(server.url+'/'+path)
      assert.equal(res.status(),200)
      await page.locator('h1').waitFor()
      await page.evaluate(()=>document.fonts.ready)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path)
      for(const href of await page.locator('a[href]').evaluateAll(nodes=>nodes.map(n=>n.href)))links.add(href)
      if(['help','legal/fees','careers'].includes(path))await inspect(page)
      if(!path||path==='help')await page.screenshot({path:'test-results/release-'+(path||'home')+'-'+width+'.png',fullPage:true})
    }
    for(const url of links){
      assert.equal(new URL(url).origin,server.url)
      assert.equal((await fetch(url)).status,200,new URL(url).pathname)
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(external,[])
    console.log('Q6.1',width,links.size,'public link targets, reflow and same-origin requests passed')
    await page.close()
  }
}finally{await browser.close();await server.close()}

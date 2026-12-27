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
  const scene=await browser.newPage({viewport:{width:1280,height:800}})
  const faults=[]
  scene.on('console',m=>{if(m.type()==='error')faults.push(m.text())})
  await scene.goto(server.url)
  await scene.locator('.hero.loaded').waitFor()
  const earth=scene.locator('.stage canvas'),marker=scene.locator('.places>.marker.on>button')
  const position=()=>scene.locator('.places>.marker').evaluate(node=>node.style.transform)
  // Compare pixels too: labels alone would pass with a blank canvas.
  const picture=async()=>(await earth.screenshot()).toString('base64')
  assert.ok(await scene.getByRole('searchbox').isVisible())
  assert.equal(await marker.count(),0)
  // Dragging the globe during the flight turns it.
  await earth.press('Space')
  await scene.waitForTimeout(500)
  const globe=await picture(),box=await earth.boundingBox()
  await scene.mouse.move(box.x+box.width*.7,box.y+box.height*.5)
  await scene.mouse.down()
  await scene.mouse.move(box.x+box.width*.8,box.y+box.height*.5,{steps:5})
  await scene.mouse.up()
  assert.notEqual(await picture(),globe)
  await earth.press('Home')
  await earth.press('Space')
  await marker.waitFor({timeout:40000})
  await scene.locator('.ask.answered>div').first().waitFor({timeout:15000})
  await earth.press('Space')
  await scene.mouse.move(5,5)
  await scene.waitForTimeout(2500)
  const paused=await position()
  await scene.waitForTimeout(250)
  const drift=(a,b)=>Math.max(...a.match(/[\d.]+/g).map((v,i)=>Math.abs(v-b.match(/[\d.]+/g)[i])))
  assert.ok(drift(await position(),paused)<.5)
  await earth.press('ArrowLeft')
  await scene.waitForTimeout(150)
  assert.notEqual(await position(),paused)
  await earth.press('Home')
  await scene.getByRole('button',{name:'Select city'}).click()
  await scene.locator('dialog[open]').waitFor()
  await scene.keyboard.press('Escape')
  await earth.press('Space')
  await scene.evaluate(()=>scrollTo({top:innerHeight*1.45,behavior:'instant'}))
  await scene.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.daybreak')).opacity)>.9)
  // One ribbon follows the page through six kinds of work.
  const reach=async(section,part)=>{await scene.evaluate(([name,p])=>{const box=document.querySelector(name).getBoundingClientRect();scrollTo({top:scrollY+box.top+(box.height-innerHeight)*p,behavior:'instant'})},[section,part])}
  const cloth=scene.locator('.kinds .silk')
  await reach('.kinds',.05)
  await scene.locator('.kinds .kind-gig[data-on]').waitFor()
  await scene.waitForTimeout(700)
  const red=(await cloth.screenshot()).toString('base64')
  await reach('.kinds',.6)
  await scene.locator('.kinds .kind-contract[data-on]').waitFor()
  await scene.waitForTimeout(700)
  assert.notEqual((await cloth.screenshot()).toString('base64'),red)
  await reach('.answers',.75)
  await scene.locator('.slip li[data-on]').getByText(/Paid on Sunday/).waitFor()
  await scene.locator('.asked button').first().press('Enter')
  await scene.locator('.slip li[data-on]').getByText('₹900').waitFor()
  await scene.locator('.record').getByRole('button').click()
  await scene.getByText('3 confirmed shifts').waitFor()
  await reach('.close',1)
  await scene.locator('.close').getByRole('link',{name:'Hire Talent'}).waitFor()
  // The end of the page: a sunrise the pointer can move, and shooting stars.
  await scene.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
  await scene.locator('.end[data-dawn]').waitFor({timeout:30000})
  await scene.waitForTimeout(1500)
  const horizon=scene.locator('.end>canvas'),sky=async(x,y)=>{await scene.mouse.move(1280*x,800*y);await scene.waitForTimeout(1800);return (await horizon.screenshot()).toString('base64')}
  assert.notEqual(await sky(.9,.15),await sky(.6,.85))
  await scene.mouse.click(900,430)
  await scene.waitForTimeout(400)
  await reach('.kinds',.05)
  await scene.locator('.kinds li a').first().click()
  await scene.waitForURL(/kind=gig/)
  assert.deepEqual(faults,[])
  await scene.close()
  // No WebGL, or imagery that never arrives: a still of the same view, no dead controls, search intact.
  for(const failure of ['webgl','imagery']){
    const plain=await browser.newPage({viewport:{width:1280,height:800}})
    if(failure==='webgl')await plain.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...rest){return kind==='webgl2'?null:get.call(this,kind,...rest)}})
    else await plain.route('**/earth/lights-s.webp',route=>route.abort())
    await plain.goto(server.url)
    await plain.locator('.hero.plain').waitFor()
    assert.ok(await plain.getByRole('searchbox').isVisible())
    await plain.close()
  }
  console.log('Flight, pause, keyboard, drag, descent, kinds of work, five answers, record, sunrise footer and stills passed')
}finally{await browser.close();await server.close()}

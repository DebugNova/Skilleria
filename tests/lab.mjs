import {chromium} from 'playwright-core'
import {serve} from './server.mjs'
import assert from 'node:assert/strict'

const server=await serve()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
try{
  await fetch(server.url+'/api/v1/opportunities')
  await (await fetch(server.url)).text()
  for(const width of [360,1440]){
    const samples=[]
    for(let i=0;i<4;i++){
      const page=await browser.newPage({viewport:{width,height:900}})
      const cdp=await page.context().newCDPSession(page)
      if(width===360){
        await cdp.send('Network.enable')
        await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,
          downloadThroughput:500000,uploadThroughput:150000})
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:2})
      }
      await page.addInitScript(()=>{
        window.metrics={lcp:0,cls:0,event:0}
        for(const type of ['largest-contentful-paint','layout-shift','event']){
          new PerformanceObserver(list=>{
            for(const entry of list.getEntries()){
              if(type==='largest-contentful-paint')window.metrics.lcp=Math.round(entry.startTime)
              if(type==='layout-shift'&&!entry.hadRecentInput)window.metrics.cls+=entry.value
              if(type==='event'&&entry.interactionId)window.metrics.event=Math.max(entry.duration,window.metrics.event)
            }
          }).observe({type,buffered:true,durationThreshold:16})
        }
      })
      await page.goto(server.url,{waitUntil:'networkidle'})
      await page.getByRole('button',{name:'Language'}).click()
      await page.locator('dialog[open]').waitFor()
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      const m=await page.evaluate(()=>({...window.metrics,bytes:performance.getEntriesByType('resource')
        .reduce((n,r)=>n+r.transferSize,performance.getEntriesByType('navigation')[0].transferSize)}))
      assert.ok(m.lcp>0)
      samples.push(m)
      await page.close()
    }
    const p75=key=>samples.map(s=>s[key]).sort((a,b)=>a-b)[2]
    console.log(width,'p75 LCP ms',p75('lcp'),'layout shifts',p75('cls'),'max observed event ms',p75('event'),'bytes',p75('bytes'))
    if(p75('lcp')>2500||p75('cls')>.1||p75('event')>200)process.exitCode=1
  }
}finally{await browser.close();await server.close()}

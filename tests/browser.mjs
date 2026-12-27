import assert from 'node:assert/strict'
import {chromium, firefox, webkit} from 'playwright-core'
import {serve} from './server.mjs'
import {createRequire} from 'node:module'
const axePath=createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const local=await serve()
const preview=await serve('preview')
async function inspect(page){
  await page.addScriptTag({path:axePath})
  const failures=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target.join()).slice(0,4)]))
  assert.deepEqual(failures,[])
}
async function check(engine,executablePath){
  const browser=await engine.launch({executablePath})
  console.log(engine.name(),browser.version())
  try{
    const errors=[]
    const context=await browser.newContext({reducedMotion:'reduce'})
    const p=await context.newPage()
    p.setDefaultTimeout(8000)
    p.on('pageerror',e=>errors.push(e.message.slice(0,90)))
    for(const width of [320,360,390,768,1024,1440]){
      await p.setViewportSize({width,height:900})
      for(const lang of ['as','hi','en']){
        await p.goto(local.url+'/?lang='+lang)
        await p.locator('.state[role=status]').waitFor()
        assert.equal(await p.locator('html').getAttribute('lang'),lang)
        await p.evaluate(()=>document.fonts.ready)
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+lang)
        if(engine===chromium&&[320,1440].includes(width))await inspect(p)
      }
      console.log(width,'all locales fit')
      if(width!==390&&width!==1440)continue
      const city=p.getByRole('button',{name:'Select city'})
      await city.focus()
      await p.keyboard.press('Enter')
      await p.locator('dialog[open]').waitFor()
      await p.keyboard.press('Escape')
      assert.ok(await city.evaluate(el=>document.activeElement===el))
      if(width===390){
        await p.getByRole('button',{name:'Menu'}).click()
        await p.locator('dialog[open]').getByText('Hire Talent').waitFor()
        await p.keyboard.press('Escape')
      }
      await p.getByRole('searchbox').fill('Cafe & retail')
      await p.getByRole('combobox').selectOption('gs-road')
      await p.locator('form.search button').click()
      await p.waitForURL(/work\?market=/)
      await p.getByText('No matches yet').waitFor()
      assert.equal(new URL(p.url()).searchParams.get('q'),'Cafe & retail')
      await p.locator('.chips').getByText('Part-time',{exact:true}).click()
      await p.waitForURL(/kind=part-time/)
      await p.reload()
      assert.equal(await p.getByRole('searchbox').inputValue(),'Cafe & retail')
      assert.equal(await p.getByRole('combobox').inputValue(),'gs-road')
      await p.goBack()
      await p.waitForURL(url=>!url.searchParams.has('kind'))
      await p.getByRole('button',{name:'Language'}).click()
      await p.locator('dialog[open] [lang=hi]').click()
      await p.waitForURL(/lang=hi/)
      assert.equal(await p.getByRole('combobox').inputValue(),'gs-road')
      await p.locator('.topline a').click()
      await p.waitForURL(local.url+'/work')
      await p.locator('.state[role=status]').waitFor()
      assert.equal(await p.getByRole('searchbox').inputValue(),'')
      assert.equal(await p.locator('html').getAttribute('lang'),'hi')
      await p.goto(preview.url+'/work?lang=en&q=cafe')
      await p.locator('.state[role=alert]').waitFor()
      if(engine===chromium)await inspect(p)
      await Promise.all([p.waitForEvent('load'),p.getByText('Try again').click()])
      assert.equal(await p.getByRole('searchbox').inputValue(),'cafe')
      await p.goto(local.url+'/not-a-page')
      await p.getByText('Page not found').waitFor()
      await p.goto(local.url+'/?lang=en')
      if(engine===webkit)await p.locator('.skip').focus(); else await p.keyboard.press('Tab')
      assert.equal(await p.evaluate(()=>document.activeElement.className),'skip')
      await p.keyboard.press('Enter')
      await p.waitForURL(/#main/)
      if(engine===chromium){
        await context.setOffline(true)
        await p.locator('.offline').waitFor()
        await context.setOffline(false)
        await p.locator('.offline').waitFor({state:'hidden'})
      }
      console.log(width,'navigation, filters, retry, labels and 404 passed')
    }
    // Reflow equivalent to 200% browser zoom on a 1440x900 display.
    const zoom=await browser.newPage({viewport:{width:720,height:450},deviceScaleFactor:2})
    await zoom.goto(local.url)
    await zoom.locator('.state').waitFor()
    assert.ok(await zoom.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await zoom.close()
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
try{
  // Optional engine names, e.g. node tests/browser.mjs webkit
  const chosen=process.argv.slice(2)
  for(const [engine,path] of [[chromium,process.env.CHROME_BIN],[webkit,process.env.WEBKIT_BIN],[firefox,process.env.FIREFOX_BIN]])
    if(!chosen.length||chosen.includes(engine.name()))await check(engine,path)
}finally{await local.close();await preview.close()}

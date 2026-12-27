import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'
import {pages} from '../src/domain/routes.ts'
import {destinations} from '../src/domain/identity.ts'
import {readdirSync,readFileSync} from 'node:fs'
const api='/api/v1/opportunities'
for (const mode of ['local','preview','production']) test(mode+' production server', async()=>{
  const server=await serve(mode)
  try{
    const get=path=>fetch(server.url+path)
    const robots=await (await get('/robots.txt')).text()
    const sitemap=await get('/sitemap.xml')
    if(mode==='production'){
      assert.match(robots,/Sitemap: https:\/\/example.org\/sitemap.xml/)
      assert.equal(sitemap.status,200)
      const links=Array.from((await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1])
      assert.deepEqual(links,pages.map(path=>'https://example.org/'+path))
      for(const path of pages){
        const response=await get('/'+path)
        assert.equal(response.status,200)
        const source=await response.text()
        assert.ok(source.includes('property="og:url" content="https://example.org/'+path+'"'))
        assert.ok(source.includes('property="og:image" content="https://example.org/guwahati.webp"'))
        assert.doesNotMatch(source,/dev-1|sb_publishable_|Create test order|href="\/login/)
      }
      for(const path of [...destinations,'legal/fees','work?q=private','?lang=as','cases/1','bookings/1','contracts/1','orders/1','applications','schedule','saved','error']){
        const result=await get('/'+path)
        assert.equal(result.status,200,path)
        const source=await result.text()
        assert.match(source,/noindex/)
        assert.doesNotMatch(source,/property="og:|rel="canonical"|dev-1|sb_publishable_/)
      }
    }else{
      assert.match(robots,/Disallow: \//)
      assert.equal(sitemap.status,404)
    }
    assert.deepEqual(await (await get('/api/health')).json(),{status:'ok'})
    const response=await get(api)
    assert.equal(response.headers.get('cache-control'),'no-store')
    if(mode==='local'){
      assert.equal(response.status,200)
      assert.deepEqual((await response.json()).items,[])
      assert.equal((await get('/bad-route')).status,404)
      for(const path of ['/work','/services','/freelance','/careers','/hire','/help','/safety','/unavailable','/error','/legal/privacy','/login','/admin','/billing','/contact']){
        const result=await get(path)
        assert.equal(result.status,200,path)
        assert.match(await result.text(),/noindex/)
      }
    }else{
      assert.equal(response.status,503)
      assert.deepEqual(await response.json(),{code:'CATALOG_NOT_CONFIGURED'})
    }
    for (const query of ['q=x&q=y','market=hidden','kind=unknown','area=other','cursor=-1'])assert.equal((await get(api+'?'+query)).status,400)
    assert.equal((await fetch(server.url+api,{method:'POST'})).status,405)
    const root=await get('/')
    const html=await root.text()
    assert.match(root.headers.get('cache-control'),/no-store/)
    assert.match(root.headers.get('content-security-policy'),/frame-ancestors 'none'/)
    if(mode==='production')assert.match(html,/rel="canonical" href="https:\/\/example.org\/"/)
    else assert.match(html,/noindex/)
    for(const path of ['/settings','/billing','/contact','/p/sample','/work?q=test'])assert.match(await (await get(path)).text(),/noindex/)
    assert.doesNotMatch(server.logs()+html,/sbp_[a-f0-9]{20}|sb_secret_|SUPABASE_ACCESS_TOKEN|SUPABASE_SECRET_KEY|service_role/i)
  }finally{await server.close()}
})
test('maintenance rollback, process health and reopening',async()=>{
  const start=performance.now()
  const offline=await serve('maintenance')
  try{
    for(const path of ['/','/admin','/billing','/auth/callback?code=private','/sitemap.xml',api]){
      const r=await fetch(offline.url+path)
      assert.equal(r.status,503)
      assert.equal(r.headers.get('retry-after'),'300')
      assert.match(r.headers.get('cache-control'),/no-store/)
      assert.doesNotMatch(await r.text(),/private|sb_publishable_/)
    }
    assert.equal((await fetch(offline.url+'/api/health')).status,200)
    assert.doesNotMatch(offline.logs(),/code=private/)
    console.log('Maintenance verified in',Math.round(performance.now()-start),'ms')
  }finally{await offline.close()}
  const restored=await serve()
  try{
    assert.equal((await fetch(restored.url+api)).status,200)
    console.log('Catalog available after restart in',Math.round(performance.now()-start),'ms total')
  }finally{await restored.close()}
})
test('bundles omit private configuration',()=>{
  for(const file of readdirSync('.next/static',{recursive:true}).filter(f=>f.endsWith('.js'))){
    // Supabase JS checks the bare secret prefix in its key classifier.
    const bundle=readFileSync('.next/static/'+file,'utf8').replaceAll('.startsWith("sb_secret_")','')
    assert.ok(!/sbp_[a-f0-9]{20}|sb_secret_|SUPABASE_ACCESS_TOKEN|SUPABASE_SECRET_KEY|service_role/i.test(bundle),file)
  }
})

test('Supabase HTTP adapter, projection and upstream failure',async()=>{
  const server=await serve('transport')
  try{
    const query='?area=dispur&kind=gig&q=synthetic'
    const data=await fetch(server.url+api+query)
    assert.equal(data.status,200)
    const {items}=await data.json()
    assert.equal(items[0].title,'Synthetic <b>server</b>')
    assert.equal('private' in items[0],false)
    const html=await (await fetch(server.url+'/work'+query)).text()
    assert.match(html,/Synthetic &lt;b&gt;server&lt;\/b&gt;/)
    assert.doesNotMatch(html,/PRIVATE_TEST_UPSTREAM_DETAIL/)
    const failed=await fetch(server.url+api+'?q=outage')
    assert.equal(failed.status,503)
    assert.deepEqual(await failed.json(),{code:'UNAVAILABLE'})
    const retry=await (await fetch(server.url+'/work?q=outage')).text()
    assert.match(retry,/Try again/)
    assert.doesNotMatch(retry+server.logs(),/PRIVATE_TEST_UPSTREAM_DETAIL/)
  }finally{await server.close()}
})

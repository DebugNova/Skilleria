import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'
import {readdirSync,readFileSync} from 'node:fs'
const api='/api/v1/opportunities'
for (const mode of ['local','preview','production']) test(mode+' production server', async()=>{
  const server=await serve(mode)
  try{
    const get=path=>fetch(server.url+path)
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

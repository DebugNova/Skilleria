// Isolated Supabase transport for production-server integration tests only.
const original=globalThis.fetch
globalThis.fetch=async(input,options)=>{
  const url=new URL(input instanceof Request?input.url:input)
  if(url.host!=='catalog-test.supabase.co')return original(input,options)
  if(url.pathname!=='/rest/v1/rpc/search_catalog')throw Error('Unexpected catalog path')
  if(options.method!=='POST')throw Error('Unexpected request method')
  const args=JSON.parse(options.body)
  if(args.q==='outage')return Response.json({message:'PRIVATE_TEST_UPSTREAM_DETAIL'},{status:503})
  if(args.q!=='synthetic'||args.area!=='dispur'||args.kind!=='gig')throw Error('Unexpected search parameters')
  return Response.json({available:true,areas:['dispur'],items:[{
    id:1,locality:'dispur',category:'gig',title:'Synthetic <b>server</b>',hours:'4–9 pm IST',
    pay_paise:70000,unit:'shift',verified_business:false,posted_at:'2026-12-26T09:00:00Z',private:'PRIVATE_TEST_UPSTREAM_DETAIL'
  }]})
}

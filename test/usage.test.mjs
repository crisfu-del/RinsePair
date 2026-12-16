import {openDb} from '../scripts/memory-db.mjs'
import worker from '../dist/server/index.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {test} from 'node:test'
test('consent, first-party input, deduplication, erasure and expiry', async t=>{
  const {DB,raw}=openDb()
  // All requests call the local Worker function. No network requests.
  const origin=JSON.parse(fs.readFileSync(new URL('../src/web/public.json',import.meta.url))).origin
  const eventHeaders={origin,'Content-Type':'application/json','X-RinsePair':'v1','Sec-Fetch-Site':'same-origin'}
  const go=(s,opts={},db=DB)=>worker.fetch(new Request(origin+s,opts),{DB:db})
  const send=(obj,h={},path='/api/count')=>go(path,{method:'POST',headers:{...eventHeaders,...h},body:typeof obj==='string'?obj:JSON.stringify(obj)})
  const csv=async()=>((await (await go('/impact.csv')).text()).trim().split('\n')[1]).split(',').slice(3).map(Number)
  const empty=[0,0,0,0,0,0]
  const collected=[]
  function ok(name){collected.push(name);t.diagnostic(name)}
  const enroll=async()=>{
   const r=await send({action:'enable'});assert.equal(r.status,200)
   const obj=await r.json();assert.match(obj.token,/^[0-9a-f]{64}$/)
   return obj.token
  }
  const assertEvent=async(token,action,cleanup=false,status=200)=>{
   const x=await send({token,action,...(action==='photo'||action==='export'?{cleanup}:{})})
   assert.equal(x.status,status)
  }
  assert.deepEqual(await csv(),empty)
  for(const path of ['/','/impact','/impact/','/impact?lang=zh','/impact.csv','/index.html','/manifest.webmanifest']){
   const r=await go(path)
   assert.equal(r.status,200);assert(!r.headers.has('set-cookie'))
   if(path.startsWith('/impact'))assert(r.headers.get('cache-control').includes('no-store'))
  }
  assert.equal((await go('/api/count')).status,405)
  assert.equal((await go('/impact.csv',{},undefined)).status,200)
  assert.equal((await go('/impact.csv',{},null)).status,503)
  assert.equal((await go('/impact',{},null)).status,503)
  assert.equal((await go('/',{},null)).status,200)
  ok('page views never count, no storage requirement, outage never returns a false zero')
  for(const [data,h,status,url] of [
   [{action:'enable'},{origin:'https://example.org'},403],
   [{action:'enable'},{'sec-fetch-site':'cross-site'},403],
   [{action:'enable'},{'x-rinsepair':'v2'},403],
   [{action:'enable'},{},403,'/api/count?ignore'],
   [{action:'enable'},{'content-type':'text/plain'},400],
   [{action:'enable',test:true},{},400],['{"action":"enable"'+', "x":"'+('1'.repeat(512))+'"}',{},400],
   ['x',{},400],[[],{},400],[{action:'demo',token:'fake'},{},400],[{action:'open'},{},400]
  ])assert.equal((await send(data,h,url)).status,status)
  assert.equal(raw.prepare('SELECT count(*) AS n FROM participation').get().n,0)
  ok('rejects cross-site actions and unexpected input')
  const a=await enroll(),b=await enroll()
  assert.notEqual(a,b);assert.deepEqual(await csv(),empty)
  const row=raw.prepare('SELECT * FROM participation LIMIT 1').get()
  assert(!JSON.stringify(row).includes(a));assert(!JSON.stringify(row).includes(b))
  assert.deepEqual(Object.keys(row).sort(),['cleanup','demo','digest','exported','first_photo','joined','reused'])
  ok('enrollment alone is zero with no plaintext browser codes in the store')
  await assertEvent(a,'demo');assert.deepEqual(await csv(),[1,0,1,0,0,0])
  await Promise.all(Array.from({length:8},()=>assertEvent(a,'demo')))
  await assertEvent(a,'photo',true);await assertEvent(a,'photo',false);await assertEvent(a,'export',false)
  await assertEvent(a,'export',true)
  assert.deepEqual(await csv(),[1,1,1,1,0,1])
  ok('repeat clicks, mixed modes, demo overlap and concurrent writes deduplicate')
  await assertEvent(b,'photo');assert.deepEqual(await csv(),[2,2,1,1,0,1])
  const now=Date
  try{
   let offset=1
   globalThis.Date=class extends now{constructor(...args){super(...(args.length?args:[now.now()+offset*86400000]))}static now(){return now.now()+offset*86400000}}
   await assertEvent(a,'demo');assert.deepEqual(await csv(),[2,2,1,1,0,1])
   await assertEvent(b,'photo',true);await assertEvent(b,'export')
   assert.deepEqual(await csv(),[2,2,1,2,1,2])
   ok('new browser adds one, second UTC day needs own-photo use')
   await assertEvent(a,'erase');await assertEvent(a,'erase')
   await assertEvent(a,'photo',true,410)
   assert.deepEqual(await csv(),[1,1,0,1,1,1])
   for(const url of ['/impact.csv','/impact?lang=zh','/impact?lang=en']){
    const rendered=await (await go(url)).text()
    assert(![a,b,row.digest,'token','digest','first_photo','<script>'].some(v=>rendered.includes(v)))
   }
   ok('erasure is idempotent, stale writes fail, aggregate exposes no identifiers')
   offset=365
   assert.deepEqual(await csv(),empty)
   await assertEvent(b,'photo',false,410)
   const c=await enroll();assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM participation').get().n,1)
   await assertEvent(c,'erase');assert.deepEqual(await csv(),empty)
   ok('expiry excludes old records and the next enrollment clears them')
  }finally{globalThis.Date=now;raw.close()}
  assert.equal(collected.length,7)
})

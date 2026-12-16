import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import worker from '../dist/server/index.js'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const gate=Function('both',read('src/app/review.js')+';return {readyToSend,needsReview}')(r=>!!(r?.a&&r.b))
const {packJob,unpackJob}=Function(read('src/app/backup.js')+';return {packJob,unpackJob}')()
const photo=key=>({url:'fixture-'+key})
const pair={a:photo('before'),b:photo('after'),reviewed:true}

test('a report needs complete, manually reviewed pairs in a consistent order',()=>{
  assert(gate.readyToSend(pair))
  for(const change of [{a:null},{b:null},{reviewed:false},{reviewed:1},{clash:2},
                       {a:pair.b},{b:photo('before')},{mid:photo('after')}]){
    assert(!gate.readyToSend({...pair,...change}))
    assert(gate.needsReview([pair,{...pair,...change}],{sample:false}))
  }
  assert(!gate.needsReview([pair],{sample:false}))
  assert(!gate.needsReview([{...pair,reviewed:false}],{sample:true}))
})

test('brand backup round-trips without the previous job or an undeclared contact',async()=>{
  const brand={biz:'Volunteer team',date:'1970-01-01',template:true,other:'omit this'}
  const file=packJob(brand,[],true)
  const saved=await unpackJob(file)
  assert.equal(saved.job.biz,brand.biz)
  assert.equal(saved.job.template,true)
  assert.equal(saved.job.contact,'')
  assert.equal(saved.rows.length,0)
  assert(!Object.hasOwn(saved.job,'other'))
  assert.throws(()=>packJob({...brand,title:'Left over from a job'},[],true))
  assert.throws(()=>packJob({...brand,date:'2026-02-30'},[],true))
  await assert.rejects(unpackJob(file.slice(0,file.size-1)))
  await assert.rejects(unpackJob(new Blob([file,'trailing bytes'])))
  const changed=new Uint8Array(await file.arrayBuffer())
  changed[changed.length-2]^=1
  await assert.rejects(unpackJob(new Blob([changed])))
})

test('both standalone copies disable network and contain zero consent instrumentation',()=>{
  for(const name of ['RinsePair.html','RinsePair-zh.html']){
    const html=read('dist/'+name)
    assert(html.includes("connect-src 'none'"))
    assert(!/rp-count-|\/api\/count|localStorage|sessionStorage|\bfetch\(|sendBeacon/.test(html))
    const body=html.split('<script>')[1].split('</script>')[0]
    assert(html.includes(createHash('sha256').update(body).digest('base64')))
  }
})

test('the downloadable report engine remains unchanged after removing hosted hooks',()=>{
  const hosted=read('dist/hosted/index.html')
  const first=html=>html.split('<script>')[1].split('</script>')[0]
  assert.equal(first(hosted).replace(/\/\*rp:start\*\/[^\r\n]*?\/\*rp:end\*\//g,''),first(read('dist/RinsePair.html')))
  assert.equal((hosted.match(/\bfetch\('/g)||[]).length,1)
  assert(hosted.includes("fetch('/api/count'"))
  assert(hosted.includes("credentials:'omit'"))
  assert(hosted.includes("referrerPolicy:'no-referrer'"))
})

test('the web app and its install assets load even when metrics storage is unavailable',async()=>{
  const request=path=>worker.fetch(new Request('https://example.org'+path),{})
  const page=await request('/')
  assert.equal(page.status,200)
  assert.equal(await page.text(),read('dist/hosted/index.html'))
  assert.equal(page.headers.get('set-cookie'),null)
  const manifest=await (await request('/manifest.webmanifest')).json()
  assert.equal(manifest.name,'RinsePair')
  for(const image of [...manifest.icons,...manifest.screenshots]){
    const response=await request(image.src)
    assert.equal(response.status,200)
    assert.equal(response.headers.get('content-type'),'image/png')
    const b=Buffer.from(await response.arrayBuffer())
    assert.equal(b.readUInt32BE(16)+'x'+b.readUInt32BE(20),image.sizes)
  }
  assert.equal((await request('/impact')).status,503)
})

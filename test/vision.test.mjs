import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collection} from './fixtures.mjs'
const core=readFileSync(new URL('../src/app/core.js',import.meta.url),'utf8')
const {match,distance,descriptor,reviewPair}=new Function(core+';return {match,distance,descriptor,reviewPair}')()
test('synthetic images, partial sets, duplicates, low detail, near ties and manual edits',()=>{
const photo=({i,px})=>({name:'untrusted name',testId:i,sig:descriptor(px)})
const d=collection(24,30,'light'),a=d.a.map(photo),b=d.b.map(photo)
const paired=match(a,b)
assert.equal(paired.length,30);assert(paired.every(r=>r.a.testId===r.b.testId))
assert.deepEqual(match([],[]),[])
assert(match(a,[]).every((r,i)=>r.a===a[i]&&!r.b&&r.review==='missing'))
assert(match([],b).every((r,i)=>r.b===b[i]&&!r.a&&r.review==='missing'))
assert.equal(match(a.slice(2),b).filter(r=>!r.a).length,2)
assert(match(a.slice(2),b).filter(r=>!r.a).every(r=>r.b.testId<2))
assert.equal(match(a,b.slice(1)).find(x=>!x.b).a.testId,b[0].testId)
assert.equal(match(a.slice(0,1),[])[0].review,'missing')
assert.equal(match(a,[photo(d.a[0])])[0].review,'duplicate')
assert.equal(reviewPair({a:a[0],b:photo(d.a[0])}),'duplicate')
assert.equal(match([a[0],a[0]],[b[0],b[1]]).every(r=>r.review==='duplicate'),true)
assert.equal(match([a[0],a[1]],[b[0],b[0]]).every(r=>r.review==='duplicate'),true)
assert.equal(match(a,a.slice().reverse()).every(r=>r.a===r.b&&r.review==='duplicate'),true)
const solid=val=>photo({i:1,px:new Uint8ClampedArray(24*24*4).fill(val)})
assert.equal(reviewPair({a:solid(81),b:solid(92)}),'flat')
assert.throws(()=>descriptor(new Uint8Array(24*24)))
assert.equal(distance(a[0].sig,a[0].sig),0)
assert(Number.isFinite(distance(a[0].sig,a[1].sig)))
assert.equal(reviewPair(paired[0],paired),'')
const extra=d.b.find(q=>q.i===0).px.slice()
extra[23]++;extra[44]+=3
assert.equal(reviewPair(paired[0],[...paired,{a:null,b:photo({i:32,px:extra})}]),'similar')
const before=paired[0].b
paired[0].b=paired[1].b
paired[1].b=before
assert(['different','similar'].includes(reviewPair(paired[0],paired)))
for(let n=0;n<20;n++){
 const pairs=match(a.slice(0,n),b.slice(0,20-n))
 assert.equal(pairs.length,Math.max(n,20-n))
 assert.equal(new Set(pairs.map(r=>r.a).filter(Boolean)).size,n)
 assert.equal(new Set(pairs.map(r=>r.b).filter(Boolean)).size,20-n)
 assert(pairs.every(r=>r.review===reviewPair(r,pairs)))
}
})

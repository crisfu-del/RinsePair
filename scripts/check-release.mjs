import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=new URL('../',import.meta.url)
const original=JSON.parse(fs.readFileSync(new URL('test/sites-v6.json',root)))
for(const [name,expected] of Object.entries(original)){
 const actual=createHash('sha256').update(fs.readFileSync(new URL('dist/'+name,root))).digest('hex')
 assert.equal(actual,expected,'Release fingerprint mismatch for '+name)
 console.log('Verified',name,actual.slice(0,12))
}

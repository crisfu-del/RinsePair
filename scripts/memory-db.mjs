import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
export function openDb(){
 const raw=new DatabaseSync(':memory:')
 const dir=new URL('../drizzle/',import.meta.url)
 for(const name of fs.readdirSync(dir).filter(fn=>fn.endsWith(".sql")).sort())raw.exec(fs.readFileSync(new URL(name,dir),"utf8"))
 function prep(sql, params=[]){
  if(sql.includes(';'))throw Error('one statement only')
  const s=raw.prepare(sql)
  return {bind:(...args)=>prep(sql,args),run(){const {changes}=s.run(...params);return {success:true,meta:{changes}}},first(){return s.get(...params)||null}}
 }
 const DB={prepare:prep,batch(queries){raw.exec('BEGIN');try{const results=queries.map(q=>q.run());raw.exec('COMMIT');return results}catch(e){raw.exec('ROLLBACK');throw e}}}
 return {DB,raw}
}

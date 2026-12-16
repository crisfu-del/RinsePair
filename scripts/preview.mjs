import http from 'node:http'
import {openDb} from './memory-db.mjs'
import worker from '../dist/server/index.js'
const {DB,raw}=openDb()
let origin=''
const server=http.createServer(async(req,res)=>{
 try{
  if('http://'+req.headers.host!==origin){res.writeHead(400);res.end();return}
  const params={method:req.method,headers:req.headers}
  if(!['GET','HEAD'].includes(req.method)){params.body=req;params.duplex='half'}
  const r=await worker.fetch(new Request(origin+req.url,params),{DB})
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
})
server.listen(0,'127.0.0.1',()=>{origin='http://127.0.0.1:'+server.address().port;console.log('Local preview',origin+'/', '\nVolunteer mode',origin+'/#cleanup','\nUsage totals',origin+'/impact','\nThe local test database resets on exit.')})
process.on('SIGINT',()=>{raw.close();server.close();process.exit(0)})

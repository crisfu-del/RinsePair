// RinsePair. All website assets are constants appended by the offline build.
// The app itself has no dependency on storage, sign-in, or an analytics vendor.
const DAY = 86400000
const DURATION = 365
const headers = {
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  'Cross-Origin-Resource-Policy':'same-origin',
  'X-Frame-Options':'DENY'
}
const privateHeaders = {...headers,'Cache-Control':'no-store, private','X-Robots-Tag':'noindex, nofollow, noarchive'}
function simple(value, status=200, extra={}) {
  return new Response(value,{status,headers:{...privateHeaders,'Content-Type':'text/plain; charset=utf-8',...extra}})
}
function reply(value,status=200) {
  return simple(JSON.stringify(value),status,{'Content-Type':'application/json; charset=utf-8'})
}
const hex = bytes=>Array.from(bytes,c=>c.toString(16).padStart(2,'0')).join('')
async function lookupKey(secret) {
  const data=new TextEncoder().encode('rinsepair/consent/v1/'+secret)
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
}
const validToken = x=>typeof x==='string' && /^[0-9a-f]{64}$/.test(x)
const ownOrigin = o=>o===PUBLIC_ORIGIN || /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(o)
async function jsonOnly(request) {
  const mime=request.headers.get('content-type')||''
  if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(mime))return null
  const size=request.headers.get('content-length')
  if(size!==null&&(!/^\d{1,3}$/.test(size)||Number(size)>160))return null
  if(request.headers.has('content-encoding')||!request.body)return null
  const reader=request.body.getReader()
  let n=0, bytes=new Uint8Array(160)
  try {
    for(;;){
      const part=await reader.read()
      if(part.done)break
      if(!part.value||part.value.length>160-n){await reader.cancel();return null}
      bytes.set(part.value,n);n+=part.value.length
    }
    const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n)))
    if(!data||typeof data!=='object'||Array.isArray(data))return null
    return data
  } catch {return null}
}
async function count(request,url,db,day) {
  if(request.method!=='POST')return simple('Method not allowed',405,{Allow:'POST'})
  const origin=request.headers.get('origin'),site=request.headers.get('sec-fetch-site')
  if(url.search||!ownOrigin(url.origin)||origin!==url.origin||
     (site!==null&&site!=='same-origin')||request.headers.get('x-rinsepair')!=='v1')return reply({ok:false},403)
  const b=await jsonOnly(request)
  const fields=b?Object.keys(b).sort().join(','):''
  const invalid=()=>reply({ok:false},400)
  if(!b)return invalid()
  // Only an explicit opt-in creates a random, 256-bit write/delete capability.
  // A new row has no qualifying activity. It never increases a public count.
  if(b.action==='enable'&&fields==='action'){
    const token=hex(crypto.getRandomValues(new Uint8Array(32)))
    const digest=await lookupKey(token)
    await db.batch([
      db.prepare('DELETE FROM participation WHERE digest IN (SELECT digest FROM participation WHERE joined<=? LIMIT 256)').bind(day-DURATION),
      db.prepare('INSERT INTO participation (digest,joined) VALUES (?,?)').bind(digest,day)
    ])
    return reply({ok:true,token,until:(day+DURATION)*DAY})
  }
  if(!validToken(b.token))return invalid()
  const key=await lookupKey(b.token)
  if(b.action==='erase'&&fields==='action,token'){
    await db.prepare('DELETE FROM participation WHERE digest=?').bind(key).run()
    return reply({ok:true})
  }
  let q
  if(b.action==='demo'&&fields==='action,token'){
    q=db.prepare('UPDATE participation SET demo=1 WHERE digest=? AND joined>?').bind(key,day-DURATION)
  }else if((b.action==='photo'||b.action==='export')&&fields==='action,cleanup,token'&&typeof b.cleanup==='boolean'){
    q=db.prepare('UPDATE participation SET reused=CASE WHEN first_photo<? THEN 1 ELSE reused END, first_photo=COALESCE(first_photo,?), exported=MAX(exported,?), cleanup=MAX(cleanup,?) WHERE digest=? AND joined>?').bind(day,day,b.action==='export'?1:0,b.cleanup?1:0,key,day-DURATION)
  }else return invalid()
  // Only UPDATE is allowed for usage activity. An erased key cannot resurrect its record.
  const result=await q.run()
  if(!result?.success||!result.meta?.changes)return reply({ok:false},410)
  return reply({ok:true})
}
async function totals(db,day) {
  const row=await db.prepare('SELECT COUNT(*) AS active, COUNT(first_photo) AS own, COALESCE(SUM(demo),0) AS demo, COALESCE(SUM(exported),0) AS reports, COALESCE(SUM(reused),0) AS repeat, COALESCE(SUM(cleanup),0) AS cleanup FROM participation WHERE joined>? AND (demo=1 OR first_photo IS NOT NULL)').bind(day-DURATION).first()
  const names=['active','own','demo','reports','repeat','cleanup']
  if(!row||names.some(k=>!Number.isSafeInteger(row[k])||row[k]<0||row[k]>row.active)||
     row.own+row.demo<row.active||Math.max(row.reports,row.repeat,row.cleanup)>row.own)throw Error('Unavailable')
  return Object.fromEntries(names.map(k=>[k,row[k]]))
}
async function dashboard(request,url,db,day,iso) {
  const key=url.searchParams.get('lang')
  const zh=key==='zh'||(key!=='en'&&/^zh/i.test(request.headers.get('accept-language')||''))
  let report
  try { report=await totals(db,day) }
  catch {
    return simple(zh?'统计暂时不可用，请稍后刷新。当前人数未知。':'Usage totals are unavailable. Please try again later.',503)
  }
  const head=request.method==='HEAD'
  const since=START_DATE
  if(url.pathname==='/impact.csv'){
    const fields=['snapshot_utc','tracking_since_utc','max_enrollment_days','opt_in_active_browsers','own_photo_browsers','demo_browsers','report_export_browsers','multi_day_own_photo_browsers','cleanup_own_photo_browsers']
    const values=[iso,since,DURATION,report.active,report.own,report.demo,report.reports,report.repeat,report.cleanup]
    return simple(head?null:fields.join(',')+'\r\n'+values.join(',')+'\r\n',200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="RinsePair-usage-'+iso.slice(0,10)+'.csv"'})
  }
  return simple(head?null:renderDashboard(report,iso,since,zh),200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
}
function binary(str) {
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(str)
  const data=atob(str),out=new Uint8Array(data.length)
  for(let i=0;i<data.length;i++)out[i]=data.charCodeAt(i)
  return out
}
export default {
  async fetch(request,env){
    const url=new URL(request.url),p=url.pathname,now=new Date()
    const day=Math.floor(now.valueOf()/DAY)
    try{
      if(p==='/api/count')return await count(request,url,env.DB,day)
      if(!['GET','HEAD'].includes(request.method))return simple('Method not allowed',405,{Allow:'GET, HEAD'})
      if(p==='/impact'||p==='/impact/'||p==='/impact.csv')return await dashboard(request,url,env.DB,day,now.toISOString())
      const file=p==='/'?'/index.html':p==='/favicon.ico'?'/icon-192.png':p
      if(!Object.hasOwn(ASSETS,file))return simple('Not found',404)
      const [type,body]=ASSETS[file]
      const isHTML=file==='/index.html'
      return new Response(request.method==='HEAD'?null:isHTML?body:binary(body),{headers:{
        ...headers,'Content-Type':type,
        'Cache-Control':isHTML?'no-store':'public,max-age=3600',
        ...(isHTML?{'Content-Security-Policy':CSP+"; frame-ancestors 'none'"}:{})
      }})
    } catch {return simple('Service unavailable',503)}
  }
}

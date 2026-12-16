import assert from 'node:assert/strict'

// Add event hooks only to the hosted variant. The hosted copy must be able
// to remove every hook and reproduce the network-disabled file exactly.
export function addUsageControls(base,core,entry,read,cspHash){
  const once=(s,match,repl)=>{
   assert(s.includes(match)&&s.indexOf(match)===s.lastIndexOf(match),'missing or duplicate marker '+match.slice(0,65))
   return s.replace(match,()=>repl)
  }

  const mark=(k,guard='')=>'/*rp:start*/;'+(guard?'if('+guard+')':'')+"document.dispatchEvent(new Event('rp-count-"+k+"'))"+";/*rp:end*/"
  let main=core
  function after(line,e){
   const a=main.split('\n').filter(x=>x.includes(line))
   assert.equal(a.length,1,line)
   main=once(main,a[0],a[0]+e)
  }
  // Keep the working code intact. Trigger events only on successful, completed paths.
  after('overview=false;paint();window.scrollTo(0,0)',mark('demo','job.demo&&!archivedDemo'))
  after('await tick();regroup(k,added)',mark('photo','!job.demo&&added.length'))
  after('startStudio();working(\'\');toast(preset?',mark('photo','!preset&&!job.demo&&rows.length'))
  after('summary.textContent=(blob.size/1048576)',mark('export','!report.demo&&!report.sample&&!archivedDemo'))
  const single="row[slot]=p;row.manual=true;row.reviewed=false;mode='grid';refresh();working('')"
  main=once(main,single,single+mark('photo'))
  const strip=/\/\*rp:start\*\/[^\r\n]*?\/\*rp:end\*\//g
  assert.equal(main.replace(strip,''),core)
  const initLine=entry.split('\n').find(x=>x.includes('const main=[...document.scripts]'))
  const hosted=initLine.replace('const main=','const hosted=').replace(String(core.length),String(main.length))
  const enhanced=once(entry,initLine,hosted+'\n const main=hosted&&{textContent:hosted.textContent.replace('+String(strip)+", '')}")
  const companion=read('src/usage/consent.js').trim(), css=read('src/usage/consent.css')
  for(const v of [main,enhanced,companion]){new Function(v);assert(!v.includes('</script>'))}
  let page=once(once(base,core,main),entry,enhanced)
  page=once(once(page,cspHash(core),cspHash(main)),cspHash(entry),cspHash(enhanced)+' '+cspHash(companion))
  page=once(page,"connect-src 'none'","connect-src 'self'")
  page=once(page,'</style>',css+'\n</style>')
  page=once(page,'</body>','<script>'+companion+'</script>\n</body>')
  const csp=page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1]
  assert(csp.includes("default-src 'none'")&&csp.includes("form-action 'none'"))
  for(const x of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) assert(csp.includes(cspHash(x[1])))
  assert.equal((page.match(/\bfetch\(/g)||[]).length,1)
  assert(page.includes("fetch('/api/count'"))
  return {page,csp}
}

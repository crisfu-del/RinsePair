// Rebuild the standalone HTML, shareable client, and single-file Worker with
// Node built-ins. Work from the checked-in modules, never a live Web response.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {dirname, resolve} from 'node:path'
import assert from 'node:assert/strict'
import {addUsageControls} from './embed-usage.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const bytes=name=>fs.readFileSync(resolve(root,name))
const text=name=>bytes(name).toString('utf8')
const hash=(v,encoding='hex')=>createHash('sha256').update(v).digest(encoding)
const cspHash=str=>"'sha256-"+hash(str,'base64')+"'"
const config=JSON.parse(text('src/web/public.json'))
const {origin,feedback,started}=config
const manifest=text('src/web/manifest.webmanifest')
const images=['icon-180.png','icon-192.png','icon-512.png','demo.png','mobile.png']
function save(name,data){
  const dest=resolve(root,'dist',name)
  fs.mkdirSync(dirname(dest),{recursive:true})
  fs.writeFileSync(dest,data)
}

function standalone(english){
  const files=['core','regroup','report','backup','review','mask','resolve','ui']
  const body=files.map(name=>text('src/app/'+name+'.js')).join('\n;\n')+'\n'
  const main="'use strict';\n"+body.replace('__SAMPLE__',()=>bytes('assets/sample.jpg').toString('base64'))
    .replace('__EN__',String(english)).replace('__OVERVIEW__',String(english))
  const wordmark=text('assets/wordmark.svg').replace('width="624" height="144"','width="151" height="35"')
  const page=text('src/app/frame.html')
    .replace('/*BASE*/',()=>text('src/app/base.css'))
    .replace('/*CSS*/',()=>text('src/app/theme.css'))
    .replace('/*CODE*/',()=>main)
    .replace('__HASH__',hash(main,'base64'))
    .replace('<!--MARK-->RinsePair',()=>wordmark)
    .replace('__ICON__',bytes('assets/tab-icon.svg').toString('base64'))
  assert(page.includes("connect-src 'none'"))
  assert(!/\b(fetch|sendBeacon|XMLHttpRequest|WebSocket|localStorage)\b/.test(page))
  assert(!page.includes('__SAMPLE__'))
  new Function(main)
  return {page,main}
}

// Build the landing page around the offline client. It can still regenerate
// the standalone file without a network request, including under hosted CSP.
function landing({page,main}){
  const [first,last]=page.split(main)
  const encoded=x=>Buffer.from(x).toString('base64')
  const entry=text('src/web/entry.js').trim()
    .replace('__URL__',origin).replace('__FEEDBACK__',feedback)
    .replace('__QR_DATA__',bytes('assets/home-qr.png').toString('base64'))
    .replace('__CLEANUP_QR__',bytes('assets/cleanup-qr.png').toString('base64'))
    .replace('__CORE_CHARS__',String(main.length))
    .replace('__OFFLINE_START__',encoded(first)).replace('__OFFLINE_END__',encoded(last))
    .replace('__ORIGINAL_HASH__',hash(page))
  const title='RinsePair · Before and after photo reports for cleaning crews'
  const description=JSON.parse(manifest).description
  const structured=JSON.stringify({'@context':'https://schema.org','@type':'WebApplication',
    name:'RinsePair',url:origin+'/',description,operatingSystem:'Web browser',
    applicationCategory:'BusinessApplication',inLanguage:['en','zh-CN'],
    image:origin+'/demo.png',isAccessibleForFree:true})
  const html=page.replace(/<meta name="robots"[^>]*>/,()=>text('src/web/meta.html').trimEnd())
    .replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+description+'">')
    .replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title>')
    .replace('img-src data: blob:;',"img-src 'self' data: blob:; manifest-src 'self';")
    .replace('script-src '+cspHash(main),'script-src '+[main,entry,structured].map(cspHash).join(' '))
    .replace('</style>',()=>text('src/web/entry.css')+'\n</style>')
    .replace('</head>',()=>'<script type="application/ld+json">'+structured+'</script>\n</head>')
    .replace('</body>',()=>'<script>'+entry+'</script>\n</body>')
  return {html,entry}
}

const en=standalone(true), zh=standalone(false)
const landingPage=landing(en)
const {page,csp}=addUsageControls(landingPage.html,en.main,landingPage.entry,text,cspHash)
const assets={'/manifest.webmanifest':['application/manifest+json; charset=utf-8',Buffer.from(manifest).toString('base64')]}
for(const name of images)assets['/'+name]=['image/png',bytes('assets/'+name).toString('base64')]
assets['/index.html']=['text/html; charset=utf-8',page]
const worker=text('src/usage/server.mjs')+'\n'+text('src/usage/impact.mjs')+'\n'+
  'const PUBLIC_ORIGIN='+JSON.stringify(origin)+'\nconst START_DATE='+JSON.stringify(started)+'\n'+
  'const IMPACT_CSS='+JSON.stringify(text('src/usage/impact.css'))+'\nconst CSP='+JSON.stringify(csp)+'\nconst ASSETS='+JSON.stringify(assets)+'\n'
assert(!/[\w.+-]+@[\w-]+\.\w+|sendBeacon|XMLHttpRequest|WebSocket/i.test(worker))
save('RinsePair.html',en.page)
save('RinsePair-zh.html',zh.page)
save('hosted/index.html',page)
save('server/index.js',worker)
console.log('Built two offline apps, the hosted page and the Worker in dist/.')

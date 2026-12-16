(()=>{
'use strict'
// Receives three fixed flags, after completed operations only. No photo, free
// text, file handle, filename, customer data, or report enters this script.
const KEY='rinsepair.consent.v1'
const cleanup=location.hash==='#cleanup'
const el=id=>document.getElementById(id)
const zh=()=>document.documentElement.lang.startsWith('zh')
const t=(cn,en)=>zh()?cn:en
const state=()=>{
 try{
  const v=JSON.parse(localStorage.getItem(KEY)||'null')
  if(!v||typeof v.token!=='string'||!/^[a-f0-9]{64}$/.test(v.token)||!Number.isSafeInteger(v.until))return null
  if(v.until<=Date.now()){localStorage.removeItem(KEY);return null}
  return v
 }catch{return null}
}
let paused=false, processing=false, message='', reason='', invoker=null
const sent=new Set()
const info=document.createElement('dialog')
info.id='countInfo'
info.setAttribute('aria-labelledby','countTitle')
info.innerHTML='<div class="ciHeader"><h2 id="countTitle"></h2><button id="ciClose" type="button">×</button></div><p id="ciIntro"></p><p id="ciFields"></p><p id="ciControl"></p><a id="ciReport" href="/impact" target="_blank" rel="noopener noreferrer"></a><p role="status" id="ciStatus"></p><div class="ciChoices"><button id="ciCancel" type="button"></button><button id="ciChoose" type="button" class="primary"></button></div>'
document.body.append(info)
function setting(){
 const v=state()
 return !v?'off':v.paused||paused?'paused':'on'
}
function caption(){
 const s=setting()
 return s==='on'?t('使用统计已开启','Usage counting on'):s==='paused'?t('统计已停 · 重试删除','Counting paused · retry removal'):t('自愿参加使用统计','Count my usage')
}
function draw(){
 const s=setting()
 document.querySelectorAll('.rpCountOpen').forEach(btn=>{
  const label=btn.dataset.reason==='export'&&s==='off'?t('自愿计入本次导出','Count this export'):caption()
  if(btn.textContent!==label)btn.textContent=label
  btn.dataset.status=s
 })
 const active=s==='on',pending=s==='paused',include=reason==='export'
 el('countTitle').textContent=active?t('管理使用统计','Manage usage counting'):pending?t('统计已暂停','Counting paused'):t('参加使用统计？','Count your usage?')
 el('ciClose').setAttribute('aria-label',t('关闭','Close'))
 el('ciIntro').textContent=t('这是一个免费项目。统计完全自愿，关闭也能使用所有功能。公开页面只显示各项合计，帮助了解实际使用情况。','This free project uses optional counts to measure its reach. All features work with counting off. Only totals are public.')
 el('ciFields').textContent=t('开启后，浏览器保存一个随机编号。本站通过编号摘要去重，记录开启日、首次使用自己照片的日期，以及是否体验示例、使用清洁活动版处理自己的照片、导出或跨日复用。统计不含照片、文件名、姓名、工单或地址。','If you opt in, this browser saves a random code. We store its hash, enrollment day, first own-photo day and flags for demo, own-photo cleanup, export and use on another day. No photos, filenames, names, job details or addresses are included in the counts.')
 el('ciControl').textContent=t('参与期最长 365 天。可随时在此停止并删除当前浏览器的记录。清空浏览器数据会失去删除凭证。托管平台可能保留常规连接日志。','Participation lasts up to 365 days. Stop and erase this browser’s record here before clearing site data, which removes your deletion key. The host may keep normal connection logs.')
 el('ciReport').textContent=t('查看汇总和计算方法 ↗','View totals and method ↗')
 el('ciReport').href=zh()?'/impact?lang=zh':'/impact?lang=en'
 el('ciStatus').textContent=message||(s==='off'?(include?t('将计入刚才这份导出和此后的操作。','Includes this export and future actions.'):t('只计入开启后的操作。','Only future actions count.')):pending?t('已停发数据。请联网后重试删除。','Data sharing is paused. Reconnect to finish removal.'):t('当前浏览器已参加。','This browser is participating.'))
 el('ciCancel').textContent=active||pending?t('返回','Back'):t('暂不开启','Keep off')
 el('ciChoose').textContent=processing?t('处理中…','Working…'):active?t('停止并删除记录','Stop and erase'):pending?t('重试删除','Retry removal'):include?t('同意并计入导出','Opt in and count export'):t('同意开启','Opt in')
 el('ciChoose').disabled=processing
}
function show(btn){
 invoker=btn;reason=btn.dataset.reason;message=''
 draw()
 if(!info.open)info.showModal()
 info.scrollTop=0
 el('ciCancel').focus({preventScroll:true})
}
function dismiss(){info.close();if(invoker?.isConnected)invoker.focus({preventScroll:true})}
el('ciClose').onclick=el('ciCancel').onclick=dismiss
async function post(payload) {
 const abort=new AbortController(), timer=setTimeout(()=>abort.abort(),11000)
 try{
  const r=await fetch('/api/count',{method:'POST',body:JSON.stringify(payload),mode:'cors',credentials:'omit',headers:{'content-type':'application/json','x-rinsepair':'v1'},referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:abort.signal,keepalive:true})
  if(r.status===410)return {expired:true}
  if(!r.ok)throw Error()
  const result=await r.json()
  if(result?.ok!==true)throw Error()
  return result
 }finally{clearTimeout(timer)}
}
function clear(token){
 try{if(state()?.token===token)localStorage.removeItem(KEY)}catch{}
 sent.clear()
}
async function note(action){
 const v=state()
 if(!v||v.paused||paused)return false
 const bucket=v.token+'|'+action+'|'+Math.floor(Date.now()/86400000)
 if(sent.has(bucket))return true
 sent.add(bucket)
 try{
  const out=await post(action==='demo'?{action,token:v.token}:{action,token:v.token,cleanup})
  if(out.expired){clear(v.token);draw();return false}
  return true
 }catch{sent.delete(bucket);return false}
}
async function change(previous,include){
 if(previous!==setting())return
 const v=state()
 if(v){
  paused=true
  try{localStorage.setItem(KEY,JSON.stringify({...v,paused:true}))}catch{}
  draw()
  await post({action:'erase',token:v.token})
  clear(v.token)
  paused=false
  message=t('已停止统计，并删除了这份浏览器记录。','Counting stopped. This record has been erased.')
 }else{
  const existing=localStorage.getItem(KEY)
  if(existing!==null)localStorage.removeItem(KEY)
  const value=await post({action:'enable'})
  if(!value||typeof value.token!=='string'||!/^[0-9a-f]{64}$/.test(value.token)||!Number.isSafeInteger(value.until))throw Error()
  try{
   if(!state())localStorage.setItem(KEY,JSON.stringify({token:value.token,until:value.until}))
   if(state()?.token!==value.token)throw Error()
  }catch{
   await post({action:'erase',token:value.token}).catch(()=>{})
   throw Error()
  }
  paused=false
  const counted=include&&await note('export')
  if(include&&!counted){message=t('已开启。本次导出未能计入，文件仍可正常使用。','Counting is on. This export was not recorded. Your file is unaffected.');return}
  dismiss()
 }
}
el('ciChoose').onclick=async()=>{
 if(processing)return
 const previous=setting(), include=reason==='export'
 processing=true;message='';draw()
 try{
  if(navigator.locks?.request)await navigator.locks.request(KEY,()=>change(previous,include))
  else await change(previous,include)
 }catch{
  message=previous==='off'?t('未能开启。请检查网络和浏览器存储权限。应用可继续使用。','Could not opt in. Check your connection and browser storage. The app is still available.'):t('统计已暂停。联网后请重试删除，暂时不要清除站点数据。','Counting paused. Reconnect and retry removal before clearing site data.')
 }finally{processing=false;draw()}
}
for(const action of ['photo','demo','export']){
 document.addEventListener('rp-count-'+action,()=>{
  if(action==='export')place(el('dialog').querySelector('#summary'),'export')
  note(action).catch(()=>{})
 })
}
function place(parent,where){
 if(!parent||parent.querySelector('.rpCountOpen'))return
 const b=document.createElement('button')
 b.type='button';b.className='rpCountOpen';b.dataset.reason=where
 b.setAttribute('aria-haspopup','dialog')
 b.textContent=where==='export'&&setting()==='off'?t('自愿计入本次导出','Count this export'):caption()
 b.dataset.status=setting()
 b.onclick=()=>show(b)
 parent.append(b)
}
function mainUI(){
 place(document.querySelector('#welcome .hero article'),'home')
 place(document.querySelector('#studio footer'),'studio')
}
function dialogUI(){
 const dlg=el('dialog')
 if(dlg.querySelector('form#details input[name=biz]')&&dlg.querySelector('#saveChanges'))place(dlg.querySelector('#details'),'form')
 if(dlg.querySelector('#got')&&/隐私说明|处理|Processed on this device/.test(dlg.querySelector('.helper h3')?.textContent||'')){
  const first=dlg.querySelector('.helper p')
  if(first&&!first.dataset.countNote){
   first.dataset.countNote='yes'
   first.textContent=t('照片配对、压缩和报告生成均在本机完成。自愿参加使用统计时，只向本站发送随机编号和操作类别，不传图片、姓名或表单信息。没有第三方分析脚本或广告。托管平台可能记录连接信息。','Photos and reports are processed on this device. Optional counts send a random code and usage flags to this site. Photos, names and job details stay here. No ads or third-party analytics. The host may log connections.')
   place(first,'privacy')
  }
 }
}
new MutationObserver(mainUI).observe(el('welcome'),{childList:true})
new MutationObserver(dialogUI).observe(el('dialog'),{childList:true,subtree:true})
new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){paused=false;sent.clear();draw()}})
addEventListener('pageshow',draw)
mainUI();draw()
})()

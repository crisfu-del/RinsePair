(()=>{
'use strict'
const page=document.getElementById('welcome')
const cleanup=location.hash==='#cleanup'
const brandURL='__URL__/'+(cleanup?'#cleanup':'')
const feedback='__FEEDBACK__'
const codeURL='data:image/png;base64,'+(cleanup?'__CLEANUP_QR__':'__QR_DATA__')
let firstView=true
// Reconstruct the signed-off, standalone copy using the unchanged report engine.
// Hosted HTML can contain additional platform scripts, including when downloaded.
const offlineCopy=(async()=>{
 const main=[...document.scripts].find(el=>el.textContent.length===__CORE_CHARS__&&el.textContent.startsWith("'use strict';"))
 if(!main||!globalThis.crypto?.subtle)return null
 const bytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0))
 const file=new Blob([bytes('__OFFLINE_START__'),main.textContent,bytes('__OFFLINE_END__')],{type:'text/html;charset=UTF-8'})
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
 return hash==='__ORIGINAL_HASH__'?URL.createObjectURL(file):null
})().catch(()=>null)
const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
const symbols={
  share:'M8.5 10.5l7-4m-7 7l7 4M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0m12-7a3 3 0 1 1-6 0 3 3 0 0 1 6 0m0 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  close:'M6 6l12 12M6 18 18 6',
  install:'M5 16v4h14v-4M12 15V3m-5 7 5 5 5-5',
  copy:'M9 9h11v12H9zM15 6V3H4v12h2',
  save:'M6 3h8l5 5v13H5V3h1M14 3v6h5M9 14h6m-6 3h4'
}
const glyph=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>'
let offer=null
function update(){
 const b=document.getElementById('installRinse')
 if(!b)return
 const cn=document.documentElement.lang.startsWith('zh')
 b.hidden=installed()
 b.innerHTML=glyph('install')+(offer?(cn?'安装 RinsePair':'Install RinsePair'):(cn?'安装说明':'How to install'))
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();offer=event;update()})
window.addEventListener('appinstalled',()=>{offer=null;const b=document.getElementById('installRinse');if(b)b.hidden=true;const h=document.getElementById('installNotes');if(h)h.hidden=true})
// Only two fixed public routes are shareable. Never copy page parameters or job data.
function shareApp(msg,opener){
 if(document.getElementById('publicShare'))return
 const panel=document.createElement('dialog')
 panel.id='publicShare'
 panel.setAttribute('aria-labelledby','shareHeading')
 panel.setAttribute('aria-describedby','shareHint')
 panel.innerHTML='<div class="shareHead"><h2 id="shareHeading">'+msg('分享 RinsePair','Share RinsePair')+'</h2><button type="button" id="closeShare" aria-label="'+msg('关闭','Close')+'">'+glyph('close')+'</button></div>'+
  '<p id="shareHint">'+msg('扫码即可免费使用，无需注册。分享的只有首页链接，不含照片或工单。','Scan to open the free app. The link contains no job details or photos.')+'</p>'+
  '<img id="homeQR" alt="'+msg('RinsePair 首页二维码','QR code for the RinsePair home page')+'" width="205" height="205" src="'+codeURL+'">'+
  '<p id="cleanLink" dir="ltr">'+brandURL+'</p>'+
  '<div class="sendChoices"><button type="button" id="copyPublic">'+glyph('copy')+msg('复制链接','Copy link')+'</button><button type="button" class="primary" id="sendPublic">'+glyph('share')+msg('系统分享','Share link')+'</button></div>'+
  '<p role="status" id="shareResult" aria-live="polite"></p>'
 document.body.append(panel)
 const node=s=>panel.querySelector('#'+s)
 if(cleanup){
  node('homeQR').style.width='188px'
  node('shareHint').textContent=msg('扫码打开志愿清洁版。仅分享活动工具，不包含现场照片或报告。','Scan to open the cleanup tool. Only the public link is shared. Your photos and report stay private.')
 }
 const close=()=>{if(panel.open&&typeof panel.close==='function')panel.close();panel.remove();opener.focus({preventScroll:true})}
 panel.addEventListener('close',()=>{panel.remove()},{once:true})
 node('closeShare').onclick=close
 panel.addEventListener('click',e=>{
  if(e.target!==panel)return
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 })
 const status=node('shareResult')
 node('copyPublic').onclick=async()=>{
  try{await navigator.clipboard.writeText(brandURL);status.textContent=msg('已复制首页链接。','Home page link copied.')}
  catch{
   const range=document.createRange()
   range.selectNodeContents(node('cleanLink'))
   const selection=window.getSelection()
   selection?.removeAllRanges();selection?.addRange(range)
   status.textContent=msg('请长按或选中上方链接复制。','Select the address above and copy it.')
  }
 }
 const data={title:'RinsePair',url:brandURL}
 const native=node('sendPublic')
 let supported=typeof navigator.share==='function'
 try{if(supported&&navigator.canShare)supported=navigator.canShare(data)}catch{supported=false}
 if(!supported){native.remove();node('copyPublic').classList.add('primary')}
 else native.onclick=async()=>{
  status.textContent=''
  try{await navigator.share(data)}
  catch(err){if(err?.name!=='AbortError')status.textContent=msg('此浏览器无法打开分享菜单，请复制链接。','Sharing is unavailable here. Copy the link instead.')}
 }
 if(typeof panel.showModal==='function')panel.showModal()
 else{panel.setAttribute('open','');node('closeShare').focus()}
}
function welcomeMode(msg,eyebrow){
 const other=document.createElement('a')
 other.id='switchMode'
 other.href=cleanup?'/':'/#cleanup'
 other.target='_blank'
 other.rel='noopener noreferrer'
 other.textContent=cleanup?msg('清洗团队版','For cleaning crews'):msg('校园与社区清洁版','For volunteer cleanups')
 page.querySelector('footer').insertBefore(other,page.querySelector('#webPrivacy'))
 if(!cleanup)return
 document.title=msg('RinsePair · 志愿清洁活动记录','RinsePair · Volunteer cleanup reports')
 eyebrow.textContent=msg('校园与社区清洁','Volunteer cleanups')
 page.querySelector('.hero h1').innerHTML=msg('拍同一个地方，<br><em>记录清理成果。</em>','Same spot.<br><em>See the change.</em>')
 page.querySelector('.hero article p').textContent=msg('活动前后在同一位置各拍一张。按区域核对照片，给社团或社区留下一份清晰的 PDF。','Take the same view before and after your cleanup. Match each spot and make a photo report for your club or community.')
 page.querySelector('#create').textContent=msg('记录一次活动','Start a cleanup')
 const steps=[
  [msg('选一个固定参照物','Choose a landmark'),msg('用长椅、路口或花坛定位，从同一角度拍两次。避开人脸、车牌和门牌。','Use a bench, path or flower bed as a reference. Match the angle and keep faces, license plates and addresses out of view.')],
  [msg('按地点核对','Check each spot'),msg('分两批添加清理前后的照片，每批最多 30 张。逐组核对地点和顺序，缺少的画面留空。','Add up to 30 photos per batch. Verify the place and order of each pair. Leave missing views unmatched.')],
  [msg('把成果交给团队','Share the result'),msg('给区域起简短的名称，写下做了什么。检查隐私后，导出整场活动的 PDF 或单个地点的 JPG。','Label each area and note what changed. Review for privacy, then export a PDF for the team or a JPG for one spot.')]
 ]
 page.querySelectorAll('.rules article').forEach((el,i)=>{
  const title=el.querySelector('h2')
  title.replaceChildren(title.querySelector('svg'),steps[i][0])
  el.querySelector('p').textContent=steps[i][1]
 })
 const faq=page.querySelector('.faq details')
 const guide=document.createElement('details')
 guide.innerHTML='<summary>'+msg('活动报告怎样保护隐私？','How can our club protect privacy?')+'</summary><p>'+msg('只拍获准记录的场地，尽量不拍人。活动名称和团队名称可以用简称，不写个人姓名、学校地址或电话。报告请先交负责人核对，征得许可后再对外分享。','Photograph only areas you have permission to document. Use short group names and general locations. Leave out personal details. Ask the organizer before posting a report publicly.')+'</p>'
 faq.after(guide)
}
if(cleanup){
 const newButton=document.getElementById('new')
 const eventLabels=new Map([['新建工单','新建活动'],['New job','New event'],['返回工单','返回活动']])
 function eventLabel(){
  const label=newButton?.lastChild
  if(label?.nodeType===Node.TEXT_NODE&&eventLabels.has(label.textContent))label.textContent=eventLabels.get(label.textContent)
 }
 if(newButton){new MutationObserver(eventLabel).observe(newButton,{childList:true});eventLabel()}
 // Adjust only the volunteer form labels. Never overwrite a saved job or attach a name.
 const dlg=document.getElementById('dialog')
 const customize=()=>{
  const form=dlg.querySelector('#details')
  if(!form||form.dataset.cleanup||!form.elements.namedItem('biz'))return
  form.dataset.cleanup='1'
  const zh=document.documentElement.lang.startsWith('zh')
  const msg=(z,e)=>zh?z:e
  const fresh=['New job','新建工单'].includes(dlg.querySelector('h2')?.textContent)
  const names={title:msg('活动名称','Cleanup name'),biz:msg('团队名称','Team name'),contact:msg('公开联系信息（选填）','Public contact (optional)'),date:msg('活动日期','Cleanup date')}
  for(const [key,label] of Object.entries(names)){
   const input=form.elements.namedItem(key)
   const first=input?.closest('label')?.firstChild
   if(first?.nodeType===Node.TEXT_NODE)first.textContent=label
  }
  if(!fresh){dlg.querySelector('h2').textContent=msg('活动与团队','Cleanup and team');return}
  dlg.querySelector('h2').textContent=msg('记录清洁活动','New cleanup')
  form.querySelector('#saveChanges').textContent=msg('开始记录','Create report')
  const setBlank=(key,value)=>{const el=form.elements.namedItem(key);if(el&&!el.value)el.value=value}
  setBlank('title',msg('社区清洁活动','Community cleanup'))
  setBlank('biz',msg('志愿者团队','Volunteer team'))
  const help=document.createElement('p')
  help.className='helper'
  help.textContent=msg('这些内容会显示在报告里。可用团队简称，无需填写个人信息。','These details appear on your report. A group name is enough. Leave personal details out.')
  form.prepend(help)
 }
 if(dlg)new MutationObserver(customize).observe(dlg,{childList:true,subtree:true})
}
function attach(){
 if(page.querySelector('#takeaway'))return
 const faq=page.querySelector('.faq')
 if(!faq)return
 if(firstView){
  firstView=false
  if(/^zh(?:-|$)/i.test(navigator.language||'')&&!document.documentElement.lang.startsWith('zh')){
   document.getElementById('lang').click()
   return
  }
 }
 const cn=document.documentElement.lang.startsWith('zh')
 const msg=(zh,en)=>cn?zh:en
 const eyebrow=page.querySelector('.hero .eyebrow')
 welcomeMode(msg,eyebrow)
 const openShare=document.createElement('button')
 openShare.type='button'
 openShare.id='shareRinse'
 openShare.setAttribute('aria-haspopup','dialog')
 openShare.innerHTML=glyph('share')+'<span>'+msg('分享应用','Share app')+'</span>'
 eyebrow.append(openShare)
 const note=page.querySelector('.hero .footnote')
 if(note?.lastChild?.nodeType===Node.TEXT_NODE)note.lastChild.textContent=msg('免费使用 · 本机处理 · AI 演示图','Free · Photos stay on device · AI demo images')
 const cost=faq.querySelector('#pricing p')
 if(cost)cost.textContent=msg('免费使用，无需注册。导出 PDF 和 JPG 也免费。','RinsePair is free, including PDF and JPG exports. No account is needed.')
 openShare.onclick=()=>shareApp(msg,openShare)
 const board=document.createElement('section')
 board.id='takeaway'
 board.setAttribute('aria-labelledby','takeTitle')
 board.innerHTML='<div class="quick"><img src="/icon-192.png" alt="" width="52" height="52"><div class="quickText"><h2 id="takeTitle">'+msg('为下一份工单做好准备','Ready for the next job')+'</h2><p>'+msg('安装网页应用，或在电脑上保存一份离线版。','Install the web app or download an offline copy for your computer.')+'</p></div><div class="choices"><button class="primary" id="installRinse" type="button" aria-controls="installNotes" aria-expanded="false"></button><a id="getOffline" tabindex="0" role="link" download="RinsePair.html">'+glyph('save')+msg('离线版','Offline copy')+'</a><button type="button" id="copyRinse">'+glyph('copy')+msg('复制链接','Copy link')+'</button></div></div><div id="installNotes" hidden><p>'+msg('<strong>iPhone</strong>　在 Safari 浏览器中打开首页，点“分享”，再选“添加到主屏幕”。如果显示“作为网页 App 打开”，将它打开，再点“添加”。','<strong>iPhone</strong> &nbsp; Open this page in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.')+'</p><p>'+msg('<strong>安卓或电脑</strong>　在浏览器菜单里选择“安装应用”或“添加到主屏幕”。找不到该项时也可以直接在网页上使用。','<strong>Android or desktop</strong> &nbsp; Choose Install app or Add to Home Screen in your browser menu. You can also use RinsePair directly in your browser.')+'</p><p>'+msg('<strong>离线使用</strong>　安装的网页应用启动时可能需要网络。要在无网络时使用，请先下载离线版，在电脑浏览器中打开 RinsePair.html。工单需单独保存。','<strong>Working without a connection</strong> &nbsp; The installed app may need internet to open. For offline use, download RinsePair.html and open it in a desktop browser. Save your jobs separately.')+'</p></div><p role="status" id="copyResult" aria-live="polite"></p>'
 faq.before(board)
 if(cleanup)board.querySelector('#takeTitle').textContent=msg('下一次活动也能用','Keep it for your next cleanup')
 const faqs=faq.lastElementChild
 const q=document.createElement('details')
 q.innerHTML='<summary>'+msg('如何反馈使用体验？','Where can I share feedback?')+'</summary><p>'+msg('你会在下一份工单继续用它吗？欢迎说说原因。TechTools 的留言会公开显示，请勿留下客户信息、照片、地址或联系方式。','Would you use RinsePair on your next job? Tell us what worked or what got in the way. Comments on TechTools are public. Leave out names, addresses, job photos and contact details.')+'</p><a id="feedbackLink" href="'+feedback+'" target="_blank" rel="noopener noreferrer external">'+msg('前往 TechTools 公开留言','Give public feedback on TechTools')+'</a>'
 faqs.append(q)
 const b=board.querySelector('#installRinse'), notes=board.querySelector('#installNotes')
 b.onclick=async()=>{
  if(offer){
   const pending=offer;offer=null;update()
   try{await pending.prompt();const decision=await pending.userChoice
    if(decision?.outcome==='accepted')b.hidden=true
    return
   }catch{}
  }
  notes.hidden=!notes.hidden
  b.setAttribute('aria-expanded',String(!notes.hidden))
 }
 update()
 const result=board.querySelector('#copyResult')
 const download=board.querySelector('#getOffline')
 download.setAttribute('aria-disabled','true')
 download.onclick=event=>{
  if(!download.hasAttribute('href')){
   event.preventDefault()
   result.textContent=msg('离线版尚未通过校验，请重新打开页面。','The offline copy could not be verified. Open the page again to retry.')
  }
 }
 offlineCopy.then(url=>{
  if(url){download.href=url;download.removeAttribute('aria-disabled')}
  else download.textContent=msg('离线版暂不可用','Offline copy unavailable')
 })
 board.querySelector('#copyRinse').onclick=async()=>{
   try{await navigator.clipboard.writeText(brandURL);result.textContent=msg('已复制公开首页链接，未包含工单内容。','Public link copied. No job details are included.')}
   catch{result.textContent=msg('请手动复制这个首页链接 ','Copy the public link here ')+brandURL}
 }
}
new MutationObserver(attach).observe(page,{childList:true})
attach()
})()

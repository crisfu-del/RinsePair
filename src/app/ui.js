const $=id=>document.getElementById(id),d=$('dialog'),file=$('files')
const paths={plus:'M12 5v14M5 12h14',lock:'M6 10h12a2 2 0 0 1 2 2v8H4v-8a2 2 0 0 1 2-2M8 10V7a4 4 0 1 1 8 0v3M12 14v2',edit:'m15 5 4 4m-15 11 5-1L21 7l-4-4L5 15z',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l5-5 4 4 5-6 4 5M8 7h.1v.1H8z',add:'M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7M3 17l5-5 4 4 3-4 5 5M18 2v7m-3.5-3.5h7M8 8v.1',pair:'M9 4H3v16h6zM21 4h-6v16h6z',slide:'M12 3v18M8 9l-3 3 3 3m8-6 3 3-3 3',move:'M9 6l-6 6 6 6M15 6l6 6-6 6',swap:'M3 7h17l-4-4M21 17H4l4 4',flip:'M6 7H3V4m0 3a9 9 0 1 1-.1 10',ok:'M5 12l4 4L19 6',x:'M6 6l12 12M6 18 18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7'}
const icon=(key,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
let en=__EN__,rows=[],job={},at=0,mode='slider',side='a',timer,busy=false,dirty=false
const t=(zh,eng)=>en?eng:zh
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const before=()=>t('清洗前','Before'),after=()=>t('清洗后','After'),both=r=>!!(r?.a&&r.b)
const place=(i)=>rows[i].name||t('区域 ','Area ')+String(i+1).padStart(2,'0')
function toast(msg,stay=false){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=!msg;if(!stay)timer=setTimeout(()=>$('toast').hidden=true,4200)}
function working(x){busy=!!x;document.body.classList.toggle('busy',busy);$('studio').inert=busy;$('welcome').inert=busy;document.querySelector('header').inert=busy;toast(x,busy)}
function openBox(title,html){draftChanged=false;d.className='';d.innerHTML='<div class="row"><h2>'+title+'</h2><button id="close" aria-label="'+t('关闭','Close')+'" class="plain push">'+icon('x')+'</button></div>'+html;$('close').onclick=()=>{if(canDismiss())d.close()};if(!d.open)d.showModal();d.scrollTop=0}

Object.assign(paths,{
 folder:'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V6ZM3 10h18',
 save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3m-9 18v-8h10v8',
 page:'M5 3h10l5 5v13H5zM14 3v6h6M9 13h7m-7 4h5',
 review:'M9 5H5v14h14v-5M9 12l3 3 9-10',
 help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.2',
 mail:'M3 5h18v14H3zM3 5l9 8 9-8',
 play:'M9 7l8 5-8 5zM22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0',
 undo:'M4 9h10c9 0 9 11 0 11h-4M9 4l-5 5 5 5',
 share:'M8 8H4v13h16V8h-4M12 14V2M7 7l5-5 5 5'
})
const demoSheet='data:image/jpeg;base64,__SAMPLE__'
const tick=()=>new Promise(r=>setTimeout(r,20))
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const fieldMask=/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u
const short=(a,b)=>'<span class="desktop">'+a+'</span><span class="mobile">'+b+'</span>'
const set=(id,value)=>$(id).innerHTML=value
const stages=()=>({a:before(),mid:t('施工中','During'),b:after()})
const title=(id,caption)=>{$(id).title=caption;$(id).setAttribute('aria-label',caption)}
const hook=(id,fn)=>{const el=$(id);if(el)el.onclick=fn}
const hidden=(id,flag)=>$(id).hidden=flag
let overview=__OVERVIEW__,showCase=0,examples=[],undoState=null,photoSlot='',previewVersion=0
let draftChanged=false
function canDismiss(){return !draftChanged||confirm(t('放弃还没有保存的表单内容？','Discard changes to this form?'))}
d.addEventListener('cancel',e=>{if(!canDismiss())e.preventDefault()})
function goToPhoto(){
 const s=$('scene')
 if(window.matchMedia?.('(max-width:850px)').matches&&s.getBoundingClientRect().top<0)s.scrollIntoView({block:'start'})
}
function canResume(){return !!(dirty||archivedDemo||!job.demo&&(job.title||job.biz||job.logo||job.contact||rows.length))}
function demoWords(index){
 return index===0?{name:t('车库前车道','Driveway'),note:t('路面清洗与冲洗','Surface wash and rinse')}:{name:t('花园台阶','Garden steps'),note:t('清除台阶表面的青苔和污垢','Moss and surface dirt removed')}
}
function loadExample(){
 archivedDemo=false;rows=examples.map((p,i)=>({...p,...demoWords(i)}))
 job={biz:'Blue Oak Exterior Care',title:t('橡树巷庭院清洗','Oakwood Residence'),date:'2026-12-15',demo:true,accent:'#2056db',compact:false}
 at=0;dirty=false;undoState=null;mode='slider'
}
function replaceOK(){return !dirty||confirm(t('替换当前工单？建议先保存备份。','Replace your current job? Save a backup first to keep your work.'))}
function reset(){
 rows=[];at=0;dirty=false;undoState=null;mode='slider';archivedDemo=false
 job={title:'',biz:'',date:today(),demo:false,accent:'#2056db',compact:false}
}
function startStudio(){
 overview=false;paint();window.scrollTo(0,0)
}
function demo(){
 if(!examples.length)return
 if(!replaceOK())return
 loadExample();startStudio()
}
function remember(){
 undoState={rows:rows.map(p=>({...p})),job:{...job},at,dirty,mode,archivedDemo,language:en}
}
function undo(){
 if(!undoState)return
 ;({rows,job,at,dirty,mode,archivedDemo}=undoState)
 if(undoState.language!==en&&!job.demo)dirty=true
 undoState=null;paint()
}
function recalc(){
 for(const r of rows)if(both(r))delete r.separated
 linkRepeated(rows)
 for(const p of rows){p.review=draftReview(p,rows);if(!both(p)||identical(p))p.reviewed=false}
}
function refresh(){
 if(d.open)d.close()
 at=Math.max(0,Math.min(rows.length-1,at));dirty=true;recalc();paint()
}
function explain(type){
 const privacy=type==='privacy'
 const copy=privacy?
 t('<h3>在设备内完成处理</h3><p>配对、压缩和生成报告都由本机浏览器完成。本应用没有上传接口，也没有加入广告或第三方分析脚本。在线版的托管平台可能记录页面访问。</p><h3>分享前请检查</h3><p>导出文件会包含画面、商家信息和填写的文字。请检查车牌、门牌、人脸和联系方式。可在“调整配对”中手动遮挡隐私。应用后，原文件和已导出的内容不会自动更改。导出图片是缩小的副本，请保留原件。</p><h3>备份仅供自己使用</h3><p>.rinsepair 文件未加密。完整工单含项目照片、文字和本地图片校验信息。品牌模板另存商家资料，不含工单照片。请只打开自己的文件，勿公开发送。关闭或刷新页面会清空未保存的工作。</p>',
 '<h3>Processed on this device</h3><p>Photos are matched and reports are generated in this browser. This app has no upload endpoint, ads or third-party analytics. The hosting service may log visits to the online version.</p><h3>Before sharing</h3><p>Exports include the visible images and the details you enter. Check faces, house numbers, license plates and contact details. Use Adjust pair to manually cover private details. Originals and earlier exports are unchanged. Keep the originals. Exported photos are resized copies.</p><h3>Keep backups private</h3><p>A .rinsepair job includes photos, details and local image checksums. Brand files save business details without job photos. Neither file is encrypted. Only open your own backups. Closing or reloading this tab clears unsaved work.</p>'):
 t('<ol><li>创建工单，可填入商家名、标志和日期。按清洗前、清洗后两批导入，顺序可以不同。</li><li>照片配对依据画面，光线和角度变化会导致错误。点“调整配对”交换后图、替换照片、补充施工中照片或更改顺序。找不到对应的后图时，选“找不到对应照片？”分开两张图。用“遮挡隐私”盖住不宜展示的内容。</li><li>点区域名旁的铅笔填写楼栋、区域和备注。真实工单须点“核对照片”，逐组确认后才可下载 PDF，单组 JPG 只需核对当前组。</li><li>点“保存工单”下载完整备份。在这里也能另存品牌模板。用“打开”载入备份或用模板新建空白工单。请勿将 .rinsepair 文件发给客户。</li></ol>',
 '<ol><li>Start a job with your business name, logo and service date. Add the before and after batches separately, in any order.</li><li>Verify the matches. Similar views and large angle changes can cause errors. Use Adjust pair to swap, replace, reorder or add a progress photo. Use No matching photo? to separate mismatched shots. Choose Cover private details for manual redaction.</li><li>Use the pencil by the area name to label a building, surface or room. Use Review pair to confirm each location and sequence before downloading. JPGs need only the current pair reviewed.</li><li>Use Save job for an editable backup or a reusable brand. Open a job to resume it, or a brand to start a blank job. Keep .rinsepair files private.</li></ol>')
 openBox(privacy?t('照片与隐私','Photos & privacy'):t('使用方法','How to use RinsePair'),'<div class="helper">'+copy+'</div><button id="got" class="wide mt">'+t('知道了','Got it')+'</button>')
 hook('got',()=>d.close())
}
function splitText(value){
 return before()+' '+value+'% · '+after()+' '+(100-value)+'%'
}
function changeSlider(el,box){
 box.style.setProperty('--pct',el.value+'%')
 el.setAttribute('aria-valuetext',splitText(el.value))
}
function comparison(r,id='slide'){
 return '<img alt="'+after()+'" src="'+r.b.url+'"><img class="front" alt="'+before()+'" src="'+r.a.url+'"><div class="line"><div class="knob">'+icon('move',24)+'</div></div><span class="stamp">'+before()+'</span><span class="stamp end">'+after()+'</span><input aria-label="'+t('滑动对比','Slide to compare')+'" id="'+id+'" aria-valuetext="'+splitText(50)+'" type="range" min="0" max="100" value="50">'
}
function overviewPage(){
 const demoPhotos=examples[showCase]
 const hero=demoPhotos?'<figure><div id="showcase" class="scene">'+comparison(demoPhotos,'range')+'</div><figcaption>'+examples.map((p,i)=>'<button class="plain ex '+(i===showCase?'active':'')+'" data-idx="'+i+'" aria-pressed="'+(i===showCase)+'"><img src="'+p.b.thumb+'" alt="">'+demoWords(i).name+'</button>').join('')+'<small class="push">'+t('AI 演示图','AI demo images')+'</small></figcaption></figure>':''
 const cards=[
 ['pair',t('分两批导入','Add two batches'),t('把相册里的清洗前、清洗后照片分开导入。每批最多 30 张，顺序不必一致。','Select up to 30 before photos and 30 after photos from your camera roll. The order can be different.')],
 ['review',t('找出需要核对的照片','Review the matches'),t('查看相近画面和缺图提醒。交换配错的图片，按需加上施工中的照片。','See similar views and missing shots. Correct any mismatch, name the area and add an optional progress photo.')],
 ['page',t('给客户一份清晰的报告','Share the result'),t('加上商家标志和备注，导出完整 PDF 或单组 JPG。照片在浏览器里处理。','Add your logo and notes. Save a PDF for the property manager or a single JPG to text the homeowner.')]]
 const questions=[
 [t('需要付费吗？','How much does it cost?'),t('目前的测试版免费，无需信用卡。没有自动续费。','The current beta is free. No card or subscription is required.')],
 [t('如何保存工单？','Can I pick up a job later?'),t('点击“保存工单”下载可编辑的 .rinsepair 文件。下次点击“打开”即可继续。关闭页面会清空未保存的工单。','Save a private .rinsepair file and use Open to continue later. This tab does not retain unsaved work after closing or refreshing.')],
 [t('配对会出错吗？','Can a match be wrong?'),t('会。遮挡、角度差异和相似的路面可能导致错误。导出前请逐组确认。','Yes. Occlusion, viewpoint changes and similar surfaces can cause mismatches. Always check each pair before sending.')],
 [t('客户会看到什么？','What will the client see?'),t('客户收到的是你选择发送的 PDF 或 JPG，包括画面和你填写的文字。照片不会上传到我们的服务器。请保管好未加密的工单备份。','A PDF or JPG you choose to share, with the pictures and text you include. The app processes photos on your device. Keep unencrypted job backups private.')]]
 set('welcome','<div class="hero"><article><div class="eyebrow">'+t('为户外清洗团队设计','For exterior cleaning crews')+'</div><h1>'+t('一单清洗，<br><em>一份对比报告。</em>','Your job photos.<br><em>One clear report.</em>')+'</h1><p>'+t('用已拍好的照片自动配对清洗前后效果。核对每个区域，再把带有商家标志的 PDF 交给客户。','Match before and after photos you’ve already taken. Check each area, then give your client a branded PDF.')+'</p><div class="actionRow"><button class="primary" id="create">'+t('开始新工单','Start a report')+'</button>'+(demoPhotos?'<button id="sample">'+icon('play',19)+t('体验示例','Try the demo')+'</button>':'')+'</div><div class="footnote">'+icon('lock',16)+t('免费试用 · 本机处理 · 演示图由 AI 生成','Free beta · On-device processing · AI demo photos')+'</div></article>'+hero+'</div><section class="rules">'+cards.map(([ico,h,p])=>'<article><h2>'+icon(ico,21)+h+'</h2><p>'+p+'</p></article>').join('')+'</section><section class="faq"><div><h2>'+t('开始之前','Before you start')+'</h2><button class="mt" id="seeReport">'+icon('page')+t('查看样张','View sample report')+'</button></div><div>'+questions.map(([h,p],i)=>'<details '+(i===0?'id="pricing" open':'')+'><summary>'+h+'</summary><p>'+p+'</p></details>').join('')+'</div></section><footer><span>RinsePair · '+t('测试版','Beta')+'</span><button class="plain" id="webPrivacy">'+t('隐私说明','Privacy')+'</button></footer>')
 if(demoPhotos)$('range').oninput=e=>changeSlider(e.target,$('showcase'))
 document.querySelectorAll('.ex').forEach(b=>b.onclick=()=>{showCase=+b.dataset.idx;overviewPage()})
 hook('create',()=>editor('new'));hook('sample',demo);hook('webPrivacy',()=>explain('privacy'))
 hidden('seeReport',!demoPhotos)
 hook('seeReport',()=>preview(true,true))
}
function basic(){
 document.documentElement.lang=en?'en':'zh-CN'
 document.title='RinsePair · '+t('清洗前后对比','Before & after reports')
 document.body.classList.toggle('landing',overview)
 hidden('studio',overview);hidden('welcome',!overview)
 set('privacy',icon('lock',16)+t('本机处理','On-device processing'))
 $('lang').textContent=en?'中文':'EN'
 set('open',icon('folder',17)+t('打开','Open'))
 set('new',overview&&canResume()?t('返回工单','Resume'):icon('plus')+t('新建工单','New job'))
 title('open',t('打开 .rinsepair 工单','Open .rinsepair file'))
 title('home',overview?t('进入工单','Open workspace'):t('查看产品介绍','View overview'))
}
function hint(r){
 if(!both(r))return t('缺少','Missing ')+(r.a?after():before())
 if(identical(r))return t('需要更换重复照片','Replace duplicate')
 if(r.clash)return t('另一组前后相反','Conflicting order')
 if(!r.reviewed&&r.shared?.length)return t('照片在多组中使用','Reused across pairs')
 if(r.reviewed)return t('已核对','Reviewed')
 return ({framing:t('构图有偏移，检查边缘','Check shifted view'),duplicate:t('照片可能重复','Possible duplicate'),flat:t('可区分细节少','Few distinctive details'),similar:t('有相近候选','Similar views'),different:t('差异较大，需核对','Check differences')})[r.review]||t('待核对','Check pair')
}
function paint(){
 basic()
 if(overview){overviewPage();return}
 const r=rows[at],ready=both(r),ok=rows.length&&rows.every(both)
 $('title').textContent=job.title||t('未命名工单','Untitled job')
 set('edit',icon('edit'));title('edit',job.demo?t('创建自己的工单','Create your job'):t('编辑工单与商家标志','Edit job and branding'))
 set('meta',(job.demo?'<span class="badge">'+t('AI 演示工单','AI demo')+'</span>':'')+'<span>'+esc(job.biz||t('未设置商家','Business not set'))+'</span> · <span>'+esc(job.date)+'</span>')
 set('backup',icon('save')+short(t('保存工单','Save job'),t('保存工单','Save job')))
 set('jpg',icon('image')+short(t('单组 JPG','Pair JPG'),t('单组 JPG','JPG')))
 set('pdf',icon('page')+short(t('预览与导出 PDF','Preview PDF'),t('预览 PDF','Preview PDF')))
 $('backup').disabled=!rows.length&&!dirty&&!brandPreset(false)
 $('jpg').disabled=!ready;$('pdf').disabled=!ok
 const missing=rows.filter(p=>!both(p)).length
 const near=$('batchNotice')
 near.hidden=!missing
 if(missing){
   const instructions=rows.some(r=>r.separated)?t('手动拆开的照片请在“调整配对”里补图或合并。','Use Adjust pair to fill or join separated shots.'):t('缺图位置只是推测，请检查其他组有无串图。','The gap is a guess. Check other pairs for misplaced photos.')
   near.innerHTML='<span>'+t('有 '+missing+' 组缺图。',missing+(missing===1?' incomplete pair. ':' incomplete pairs. '))+instructions+'</span><button class="mini" id="findMissing">'+t('查看缺图','Find missing')+'</button>'
   hook('findMissing',()=>{
     let i=rows.findIndex((r,n)=>n>at&&!both(r))
     if(i<0)i=rows.findIndex(r=>!both(r))
     if(i>=0){at=i;mode='grid';paint();goToPhoto()}
   })
 }else near.innerHTML=''
 title('pdf',ok?t('预览与导出 PDF','Preview and export PDF'):missing?t('有缺图组，请先补图','Complete missing pairs first'):t('先添加清洗前后照片','Add before and after photos first'))
 $('batch').textContent=t('批量导入','Add photos')
 $('demo').textContent=t('查看示例','Load demo')
 hidden('demo',job.demo||!examples.length)
 for(const k of ['a','b'])set(k,icon('add')+stages()[k]+(job.demo?'':' · '+rows.filter(r=>r[k]).length))
 $('tip').textContent=job.demo?t('选择自己的照片会替换演示工单。清洗前和清洗后分别导入。','Adding your photos replaces this demo. Import each batch separately.'):t('前后各限 30 张。照片顺序由导入侧决定，请勿将前后两批放反。','Up to 30 per side. You choose which batch is before and which is after.')
 $('pairs').textContent=t('已核对','Reviewed')
 $('count').textContent=rows.filter(readyToSend).length+' / '+rows.length
 set('rematch',icon('flip',15)+t('重新配对','Rematch'));$('rematch').disabled=!canRematch(rows)
 title('rematch',t('只重配未核对、未手调、无标注和无施工照的组。','Rematch unlocked pairs only. Edited, separated or labeled pairs are kept.'))
 set('lock',icon('lock',15)+t('工单仅在此页面中，离开前请保存。','Jobs stay in this tab. Save before leaving.'))
 set('help',icon('help',16)+t('使用帮助与隐私','Help & privacy'))
 set('items',rows.map((p,i)=>'<button aria-pressed="'+(i===at)+'" class="item '+(i===at?'active':'')+'" data-i="'+i+'"><span class="thumbs">'+[p.a,p.b].map(q=>q?'<img alt="" src="'+q.thumb+'">':'<span>–</span>').join('')+'</span><span class="grow truncate">'+esc(place(i))+'<small class="'+(p.reviewed?'done':p.review?'warn':'')+'">'+hint(p)+'</small></span>'+(p.reviewed?'<span class="done">'+icon('ok',18)+'</span>':p.mid?'<span class="muted">×3</span>':'')+'</button>').join('')||'<p class="helper">'+t('暂时没有照片','No photos yet')+'</p>')
 document.querySelectorAll('.item').forEach(b=>b.onclick=()=>{at=+b.dataset.i;paint();goToPhoto()})
 const active=document.querySelector('.item.active')
 if(active){const box=$('items');const y=active.getBoundingClientRect().top-box.getBoundingClientRect().top;if(y<0||y+active.offsetHeight>box.clientHeight)box.scrollTop+=y-5}
 set('adjust',r&&!ok?'<p class="helper warn mt">'+t('缺图的组需要补图或移除，才能导出整份报告。','Complete or remove incomplete pairs before exporting the PDF.')+'</p>':'')
 const s=$('scene'),bar=$('viewbar'),under=$('below')
 hidden('viewbar',!r);if(!r)bar.innerHTML=''
 if(!r){
   s.innerHTML='<div class="empty">'+icon('image',40)+'<h2>'+t('先选清洗前的照片','Start with your before photos')+'</h2><button id="start" class="primary">'+icon('plus')+t('选择照片','Choose photos')+'</button><p class="helper">JPG · PNG · WebP</p></div>'
   hook('start',()=>$('a').click());set('audit','');under.innerHTML=undoState?'<button id="undo">'+icon('undo')+t('撤销','Undo')+'</button>':'';hook('undo',undo);return
 }
 const split=mode==='slider'&&ready
 s.style.setProperty('--pct','50%')
 const slots=r.mid?['a','mid','b']:['a','b']
 s.innerHTML=split?comparison(r):'<div class="pairView">'+slots.map(k=>'<div class="cell">'+(r[k]?'<img alt="'+stages()[k]+'" src="'+r[k].url+'">':t('待导入','Missing'))+'<span class="stamp '+(k==='b'?'end':'')+'">'+stages()[k]+'</span></div>').join('')+'</div>'
 if(split)$('slide').oninput=e=>changeSlider(e.target,s)
 bar.innerHTML='<div class="grow"><div class="row"><h2 class="truncate">'+esc(place(at))+'</h2><button class="plain" id="area" aria-label="'+t('编辑区域和备注','Edit area and note')+'">'+icon('edit',16)+'</button></div><p class="muted truncate">'+esc(r.note||t('可填写楼栋或工作内容','Add a building or work note'))+'</p></div><div class="switch"><button id="sw" '+(!ready?'disabled':'')+' class="'+(split?'on':'')+'">'+icon('slide',16)+t('滑动','Slide')+'</button><button id="grid" class="'+(!split?'on':'')+'">'+icon('pair',16)+(r.mid?t('三张','All 3'):t('并排','Side by side'))+'</button></div>'
 hook('sw',()=>{mode='slider';paint()});hook('grid',()=>{mode='grid';paint()});hook('area',()=>editor('area'))
 set('audit','<span class="'+(r.reviewed?'done':r.review||r.shared?.length?'warn':'muted')+'">'+(r.reviewed?icon('ok',16)+' '+hint(r):r.review||r.shared?.length?hint(r):t('请核对位置与先后顺序','Check location and order'))+'</span><button id="change">'+t('调整配对','Adjust pair')+'</button>'+(ready?'<button id="review" class="'+(r.reviewed?'done':'tint')+'">'+(r.reviewed?t('撤销核对','Uncheck'):t('核对照片','Review pair'))+'</button>':''))
 hook('change',adjust)
 hook('review',inspectPair)
 under.innerHTML=(undoState?'<button id="undo" class="plain">'+icon('undo',16)+t('撤销','Undo')+'</button>':'<span class="helper">'+(split?t('拖动中线对比清洗效果','Drag the handle to compare.'):t('对照每个施工阶段','Compare each stage.'))+'</span>')+'<button class="push" id="prev">'+t('上一组','Previous')+'</button><span class="muted">'+(at+1)+' / '+rows.length+'</span><button id="next">'+t('下一组','Next')+'</button>'
 hook('undo',undo)
 for(let m of [-1,1]){let b=$(m<0?'prev':'next');b.disabled=!rows[at+m];b.onclick=()=>{at+=m;paint()}}
}


function editor(type){
 if(type==='job'&&job.demo)type='new'
 const fresh=type==='new',area=type==='area'
 const temp=area?rows[at]:fresh?{date:today(),biz:'',contact:'',accent:'#2056db',logo:''}:job
 const keys=area?[['name',t('楼栋或区域名称','Building or area'),36],['note',t('工作备注','Work note'),58]]:[['title',t('工单标题','Job title'),40],['biz',t('商家名称','Business name'),40],['contact',t('报告上的联系方式（选填）','Contact on report (optional)'),48]]
 const form=keys.map(([k,label,n])=>'<label>'+label+'<input type="text" name="'+k+'" data-limit="'+n+'" value="'+esc(temp[k])+'" autocomplete="off"></label>').join('')
 const brand=area?'':'<div class="splitForm"><label>'+t('服务日期','Service date')+'<input type="date" name="date" required min="0001-01-01" max="9999-12-31" value="'+esc(temp.date)+'"></label><label>'+t('品牌色','Accent')+'<input type="color" name="accent" value="'+esc(temp.accent||'#2056db')+'"></label></div><label>'+t('商家标志（选填）','Logo (optional)')+'<input type="file" id="logo" accept="image/jpeg,image/png,image/webp"></label>'+'<div class="two mt" id="logoBox" hidden><img id="logoPreview" class="logoPreview" alt="'+t('当前标志','Selected logo')+'" hidden><label style="margin:0"><input id="nologo" type="checkbox">'+t('移除标志','Remove logo')+'</label></div><p class="helper" id="logoHint" role="status"></p><p class="helper warn" id="renameHint" hidden>'+t('商家名已更改，已取消沿用原标志或联系方式。请核对后再保存。','Business name changed. Previous branding or contact details have been cleared. Check before saving.')+'</p>'
 const editingTip=!fresh&&!area&&rows.length?'<p class="helper">'+t('编辑会保留本单照片。另一次施工请选择“新建工单”。','Editing keeps the current photos. For a different visit, choose New job.')+'</p>':''
 openBox(fresh?t('新建工单','New job'):area?t('编辑区域','Edit area'):t('工单与品牌','Job & branding'),'<form id="details">'+editingTip+form+brand+'<p id="err" class="helper warn" role="alert"></p><div class="actions row"><button class="primary" id="saveChanges">'+(fresh?t('创建工单','Create job'):t('保存','Save'))+'</button></div></form>')
 const limits=new Map(keys.map(([k,label,n])=>[k,{label,n}]))
 const exceeds=(k,value)=>{
   const spec=limits.get(k)
   if(!spec)return ''
   if(/[\ud800-\udfff]/u.test(value))return t('文字含不完整的字符，请重新输入。','Incomplete character. Enter the text again.')
   if(value.length<=spec.n)return ''
   return t(spec.label+'过长，请缩短到 '+spec.n+' 个字符以内，保留楼栋编号。部分符号会占两格。',spec.label+' is too long. Shorten to '+spec.n+' characters and keep the building number. Some symbols count twice.')
 }
 $('details').oninput=e=>{
   draftChanged=true
   const el=e.target
   if(limits.has(el.name)){
     const message=exceeds(el.name,el.value.trim().normalize('NFC'))
     el.setAttribute('aria-invalid',String(!!message))
     $('err').textContent=message
   }
 }
 $('details').onchange=()=>{draftChanged=true}
 let brandChoice=null
 if(!area){
   const form=$('details'),input=$('logo'),remove=$('nologo'),pic=$('logoPreview')
   const selectedFiles=new WeakSet()
   const previous={logo:job.logo||'',logoKey:job.logoKey||'',logoSource:job.logoSource||'',biz:job.biz||'',contact:job.contact||'',accent:job.accent||'#2056db'}
   const field=k=>form.elements?.namedItem(k)
   const current=()=>form.isConnected&&d.open
   const unusable=t('请换用清晰的标志。避免纯白白底、过淡或极细长的图片。','Choose a clear logo. Avoid faint, nearly white or very narrow images.')
   const covered=t('这张图在当前工单中已被遮挡，请使用其他标志。','This photo was covered in this job. Choose another logo.')
   let choice={logo:temp.logo||'',logoKey:temp.logoKey||'',logoSource:temp.logoSource||'',original:!fresh,removed:false},held=null
   const show=()=>{
     if(!current())return
     hidden('logoBox',!choice.logo&&!choice.problem&&!choice.pending)
     if(choice.logo){pic.src=choice.logo;pic.hidden=false}else{pic.removeAttribute?.('src');pic.hidden=true}
     remove.checked=!!choice.removed
     pic.style.opacity=remove.checked?'.3':'1'
     $('logoHint').textContent=choice.pending?t('正在读取标志…','Reading logo…'):choice.problem&&!choice.removed?choice.problem:''
     $('err').textContent=choice.problem&&!choice.removed?choice.problem:''
   }
   function choose(file){
     input.value=''
     if(!file)return
     selectedFiles.add(file)
     const option=choice={removed:false,original:false,fromLast:choice.original||choice.fromLast}
     option.pending=(async()=>{
       try{
         const p=await readPhoto(file,520,true)
         if(!fresh&&(job.covered?.includes(p.key)||p.originKey&&job.coveredSources?.includes(p.originKey))){option.problem=covered;return}
         option.logo=p.url;option.logoKey=p.key;option.logoSource=p.originKey
       }catch{option.problem=unusable}
       finally{option.pending=null;if(current()&&option===choice)show()}
     })()
     show()
   }
   input.onchange=()=>{draftChanged=true;choose(input.files[0])}
   remove.onchange=()=>{choice.removed=remove.checked;choice.removedOnRename=false;show()}
   const watchName=()=>{
     if(!(choice.original||choice.fromLast)||!field('biz'))return
     const changed=field('biz').value.trim()!==previous.biz
     if(changed){
       if(choice.original&&choice.logo&&!choice.removed){choice.removed=true;choice.removedOnRename=true}
       if(previous.contact&&field('contact').value===previous.contact){
         field('contact').value='';choice.contactOnRename=previous.contact
       }
     }else{
       if(choice.removedOnRename)choice.removed=false
       if(choice.contactOnRename&&!field('contact').value)field('contact').value=choice.contactOnRename
       choice.removedOnRename=false;choice.contactOnRename=''
     }
     hidden('renameHint',!changed||!choice.removedOnRename&&!choice.contactOnRename)
     show()
   }
   if(field('biz'))field('biz').oninput=watchName
   if(fresh&&!job.demo&&(job.biz||job.logo||job.contact)){
     const keep=document.createElement('label')
     keep.innerHTML='<input id="reuse" type="checkbox">'+t('沿用上一单品牌与联系方式','Reuse previous brand and contact')
     form.prepend(keep)
     $('reuse').onchange=e=>{
       const on=e.target.checked
       const keys=['biz','contact','accent']
       if(on){
         held={fields:Object.fromEntries(keys.map(k=>[k,field(k).value])),choice}
         choice={...previous,original:true,removed:false}
       }else if(held)choice=held.choice
       for(const k of keys)field(k).value=(on?previous:held?.fields||temp)[k]||''
       input.value='';hidden('renameHint',true);show()
     }
   }
   show()
   brandChoice=async target=>{
     // A browser may autofill or assign files without first dispatching change.
     if(input.files[0]&&!selectedFiles.has(input.files[0]))choose(input.files[0])
     const chosen=choice
     if(chosen.pending)await chosen.pending
     if(chosen!==choice||!current())return false
     if(chosen.problem&&!remove.checked){$('err').textContent=chosen.problem;return false}
     target.logo=remove.checked?'':chosen.logo||''
     target.logoKey=target.logo?chosen.logoKey||'':''
     target.logoSource=target.logo?chosen.logoSource||'':''
     return true
   }
 }
 $('details').onsubmit=async e=>{
   e.preventDefault()
   const target=e.target,details=Object.fromEntries(new FormData(target))
   for(let k in details){
     details[k]=details[k].trim().normalize('NFC')
     const problem=exceeds(k,details[k])
     if(problem){
       const field=target.elements?.namedItem(k)
       field?.setAttribute('aria-invalid','true');field?.focus()
       $('err').textContent=problem
       return
     }
     if(fieldMask.test(details[k])){$('err').textContent=t('请去掉尖括号或不可见控制字符。','Remove angle brackets or control characters.');return}
   }
   if(fresh&&!replaceOK())return
   if(!area){
     const btn=$('saveChanges')
     btn.disabled=true;target.inert=true
     try{if(!await brandChoice(details))return}
     finally{target.inert=false;btn.disabled=false}
     if(!target.isConnected||!d.open)return
   }
   const changingVisit=!fresh&&!area&&rows.length&&details.date!==job.date&&(details.biz!==(job.biz||'')||details.title!==(job.title||''))
   if(changingVisit&&!confirm(t('服务日期和工单信息都变了。继续会保留原有照片，并需重新核对。确定是同一次施工吗？','The date and job details changed. Keep the original photos and review them again for this same visit?')))return
   if(fresh)reset();else remember()
   if(changingVisit)for(const row of rows)row.reviewed=false
   Object.assign(area?rows[at]:job,details)
   if(!area&&!job.logoKey)delete job.logoKey
   if(!area&&!job.logoSource)delete job.logoSource
   if(area)rows[at].reviewed=false
   draftChanged=false;d.close();dirty=true
   if(fresh)startStudio();else paint()
 }
}
function adjust(){
 const r=rows[at]
 const slots=['a','mid','b']
 openBox(t('调整配对','Adjust pair'),'<p class="helper">'+(job.demo?t('示例仅供体验配对。新建工单后可导入自己的照片。','Start a new job to use your own photos.'):t('点图片替换或补充。手动调整的完整组不会自动重配。','Tap to add or replace. Manual pairs stay together.'))+'</p><div class="photoEdit">'+slots.map(k=>'<button data-slot="'+k+'">'+(r[k]?'<img alt="" src="'+r[k].thumb+'">':'<span class="placeholder">'+icon('plus',24)+'</span>')+stages()[k]+'</button>').join('')+'</div><div class="choices"><button id="reverse">'+t('对调前后','Reverse pair')+'</button>'+(r.mid?'<button id="rmMid">'+t('移除施工照','Remove during')+'</button>':'')+'<button id="moveUp" '+(!at?'disabled':'')+'>'+t('本组上移','Move up')+'</button><button id="moveDown" '+(at===rows.length-1?'disabled':'')+'>'+t('本组下移','Move down')+'</button></div>'+(!job.demo||archivedDemo?'<button class="maskAccess" id="protect">'+icon('lock',16)+t('遮挡隐私','Cover private details')+'</button>'+(!job.demo&&rows.length>1&&rows.every(both)?'<button class="wide mt" id="flipAll">'+t('全部对调前后','Reverse all pairs')+'</button>':''):'')+separationOptions(r)+(rows.length>1?'<h3 class="mt">'+t('与另一组交换后图','Swap after photos')+'</h3><p class="helper">'+t('选择另一组来交换。区域名与施工照不变。','Select another area. Labels and progress photos stay in place.')+'</p><div class="choice mt">'+rows.map((x,i)=>'<button class="pick" data-i="'+i+'" '+(i===at||!x.b&&!r.b||!x.a&&!r.b||!r.a&&!x.b?'disabled':'')+'>'+(x.b?'<img alt="" src="'+x.b.thumb+'">':'—')+'<small class="truncate">'+esc(place(i))+'</small></button>').join('')+'</div>':'')+'<button class="wide danger mt" id="del">'+t('移除本组','Remove this pair')+'</button>')
 d.querySelectorAll('[data-slot]').forEach(b=>{
   b.disabled=!!job.demo
   b.onclick=()=>{if(job.demo)return;photoSlot=b.dataset.slot;$('single').value='';$('single').click()}
 })
 hook('splitPair',splitPair)
 d.querySelectorAll('[data-join]').forEach(b=>b.onclick=()=>joinPair(+b.dataset.join))
 d.querySelectorAll('.pick[data-i]').forEach(b=>b.onclick=()=>{
   const s=rows[+b.dataset.i]
   remember();[s.b,r.b]=[r.b,s.b];r.reviewed=false;s.reviewed=false;s.manual=r.manual=true;refresh()
 })
 hook('reverse',()=>{remember();[r.a,r.b]=[r.b,r.a];r.reviewed=false;r.manual=true;refresh()})
 hook('protect',()=>chooseMask())
 hook('flipAll',()=>reverseAll())
 hook('rmMid',()=>{remember();delete r.mid;r.reviewed=false;r.manual=true;refresh()})
 const move=step=>{remember();rows.splice(at,1);at+=step;rows.splice(at,0,r);refresh()}
 hook('moveUp',()=>move(-1));hook('moveDown',()=>move(1))
 hook('del',()=>{if(confirm(t('移除本组？不会删除原图。','Remove this pair from the job? Original photos are kept.'))){remember();rows.splice(at,1);refresh()}})
}
// Call before creating the object URL. Keep the decoded size check in readPhoto.
async function preflightSize(file) {
  const view = new DataView(await file.slice(0, 512 * 1024).arrayBuffer())
  const n = view.byteLength
  const u8 = p => view.getUint8(p)
  const u16 = (p, le = false) => view.getUint16(p, le)
  const u24le = p => u16(p, true) + 65536 * u8(p + 2)
  const tag = p => String.fromCharCode(u8(p), u8(p+1), u8(p+2), u8(p+3))
  function check(width, height) {
    if (!width || !height || width * height > 66000000) throw Error('dimensions')
  }

  if (n >= 24 && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a &&
      view.getUint32(8) === 13 && tag(12) === 'IHDR') {
    return check(view.getUint32(16), view.getUint32(20))
  }
  if (n >= 20 && tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    const kind = tag(12), length = view.getUint32(16, true)
    if (kind === 'VP8X' && n >= 30 && length >= 10)
      return check(1 + u24le(24), 1 + u24le(27))
    if (kind === 'VP8L' && n >= 25 && length >= 5 && u8(20) === 0x2f && !(u8(24) & 0xe0)) {
      const bits = view.getUint32(21, true)
      return check(1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff))
    }
    if (kind === 'VP8 ' && n >= 30 && length >= 10 && !(u8(20) & 1) && u24le(23) === 0x2a019d)
      return check(u16(26, true) & 0x3fff, u16(28, true) & 0x3fff)
    return
  }

  // HEIC/HEIF and other containers are left to the browser.
  if (n < 2 || u16(0) !== 0xffd8) return
  let p = 2
  while (p < n && u8(p) === 0xff) {
    while (p < n && u8(p) === 0xff) p++
    if (p >= n) return
    const marker = u8(p++)
    if (marker === 0xda || marker === 0xd9 || marker === 0) return
    if (marker === 1 || (marker >= 0xd0 && marker <= 0xd7)) continue
    if (p + 2 > n) return
    const length = u16(p)
    if (length < 2) return
    // Walk segments so EXIF thumbnails cannot stand in for the main image.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 11 || p + 7 > n) return
      const width = u16(p+5), height = u16(p+3)
      // JPEG permits a deferred line count (DNL) after the first scan.
      if (width && !height) return
      return check(width, height)
    }
    p += length
  }
}

// Source file digests stay inside editable jobs. The canvas check is used
// as well, including on browsers that do not expose SubtleCrypto locally.
async function sourceStamp(file){
 try{
   if(!globalThis.crypto?.subtle?.digest)return ''
   const digest=await globalThis.crypto.subtle.digest('SHA-256',await file.arrayBuffer())
   return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 }catch{return ''}
}


async function readPhoto(f,max=1600,logo=false){
 if(!f||f.size>40*1024*1024||!(/\.(jpg|jpeg|png|webp|heic|heif)$/i.test(f.name)||/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type)))throw Error('image')
 const prefix=new Uint8Array(await f.slice(0,16).arrayBuffer())
 const tag=String.fromCharCode(...prefix)
 if(!(prefix[0]===255&&prefix[1]===216||tag.startsWith('\x89PNG\r\n')||tag.startsWith('RIFF')&&tag.slice(8,12)==='WEBP'||tag.slice(4,8)==='ftyp'))throw Error('format')
 await preflightSize(f)
 const originKey=await sourceStamp(f)
 if(!logo&&!job.demo&&originKey&&job.coveredSources?.includes(originKey))throw Error('covered')
 const url=URL.createObjectURL(f)
 try{
   const im=await getImg(url)
   if(!im.width||!im.height||im.width*im.height>66000000)throw Error('dimensions')
   if(logo){
     const c=logoCanvas(im,max,true)
     try{return {url:c.toDataURL('image/jpeg',.95),key:photoKey(makePhoto(im,'')),originKey}}
     finally{c.width=c.height=1}
   }
   const p=makePhoto(im,'',max)
   if(originKey)p.originKey=originKey
   if(!job.demo&&job.covered?.length&&job.covered.includes(photoKey(p)))throw Error('covered')
   return p
 }finally{URL.revokeObjectURL(url)}
}
// Keep intentionally separated photos outside the matching pool, even on the next import.
// A plain labeled gap can accept a batch shot without borrowing an existing complete pair.
function fixedGroup(r){
 return !!(r.reviewed||r.manual||r.mid||r.name||r.note||r.separated)
}
function canRematch(data){
 const free=data.filter(r=>!fixedGroup(r))
 return free.length>=2&&free.some(r=>r.a)&&free.some(r=>r.b)
}
// When a batch is incomplete, a uniformly difficult scene can lose its true
// match to an unrelated shot. Compare the ambiguous options relative to the
// other shots available to that same photo. Preserve clear pairs and edits.
function refineMissing(rows){
 if(!rows.some(r=>!both(r)))return rows
 const free=rows.filter(r=>!fixedGroup(r))
 const A=free.filter(r=>r.a).map(r=>r.a.sig),B=free.filter(r=>r.b).map(r=>r.b.sig)
 if(A.length===B.length||Math.min(A.length,B.length)<2)return rows
 const beforeLonger=A.length>B.length
 const weak=free.filter(r=>!both(r)||distance(r.a.sig,r.b.sig)>.60)
 if(!weak.some(both)||!weak.some(r=>!both(r)))return rows
 const peers=beforeLonger?B:A
 const scores=new Map()
 function measure(a,b){
   const focus=beforeLonger?a:b,other=beforeLonger?b:a
   if(!scores.has(focus)){
     const list=peers.map(y=>(rpEvidence(focus,y).fit+rpEvidence(y,focus).fit)/2)
     const avg=list.reduce((s,v)=>s+v,0)/list.length
     scores.set(focus,new Map(peers.map((y,i)=>[y,list[i]/Math.max(.001,avg)])))
   }
   return scores.get(focus).get(other)
 }
 const out=regroupRows(weak,undefined,[],measure)
 const selected=new Set(weak)
 let i=0
 return rows.map(r=>selected.has(r)?out[i++]:r)
}


function arrangeDraft(data,side,extra=[]){
 const filling=extra.length>0
 const gaps=filling&&data.some(r=>!both(r)&&fixedGroup(r)&&!r.separated)
 const pinned=data.map(r=>filling?!!(r.separated||gaps&&both(r)):fixedGroup(r))
 if(!pinned.some(Boolean))return refineMissing(regroupRows(data,side,extra))
 const occupied=new Set(),pool=[]
 for(let i=0;i<data.length;i++){
   const r=data[i]
   for(const p of [r.a,r.mid,r.b])if(p){
     if(occupied.has(p))throw Object.assign(Error('Reused photo'),{code:'REUSED'})
     occupied.add(p)
   }
   if(!pinned[i])pool.push(r)
 }
 if(extra.some(p=>occupied.has(p)))throw Object.assign(Error('Reused photo'),{code:'REUSED'})
 const fitted=refineMissing(regroupRows(pool,side,extra))
 let j=0
 const result=data.map((r,i)=>pinned[i]?{...r}:fitted[j++]).filter(Boolean).concat(fitted.slice(j))
 if(result.length>30)throw Object.assign(Error('Full job'),{code:'LIMIT'})
 return result
}

function regroup(k,extra=[]){
 const replacing=!!(job.demo&&extra.length)
 const next=arrangeDraft(replacing?[]:rows,k,extra)
 remember()
 if(replacing){
   const previous=undoState
   reset()
   undoState=previous
 }
 rows=next
 at=Math.max(0,rows.findIndex(p=>!p.reviewed))
 refresh();goToPhoto()
}
async function take(list,k){
 const files=Array.from(list)
 if(!files.length||busy)return
 if(files.length+(job.demo?0:rows.filter(r=>r[k]).length)>30)return toast(t('每侧最多 30 张，请分成多个工单。','Limit of 30 per side. Split this job.'))
 if(job.demo&&!replaceOK())return
 const added=[];let fail=0,blocked=0,oversize=0
 try{
   working(t('正在读取照片…','Reading photos…'))
   for(const f of files){
     try{added.push(await readPhoto(f))}catch(e){fail++;if(e.message==='covered')blocked++;if(e.message==='dimensions')oversize++}
     toast(t('已读取 ','Read ')+(added.length+fail)+' / '+files.length,true)
   }
   if(added.length){
     toast(t('正在本机配对…','Matching on device…'),true);await tick();regroup(k,added)
   }
 }catch(e){working('');if(e.code==='LIMIT')return toast(t('本单已满 30 组。请在“调整配对”里合并缺图组，或另建工单。','All 30 slots are full. Join incomplete pairs in Adjust pair or start another job.'));toast(t('本次导入未完成，请检查照片或分批重试。','Import failed. Please check your files and try a smaller batch.'));return}
 working('')
 if(blocked)toast(t('有 '+blocked+' 张原片已在本单中遮挡，未再次导入。共跳过 '+fail+' 张。',blocked+' covered originals blocked in this job. '+fail+' files skipped.'))
 else if(oversize)toast(t('共跳过 '+fail+' 张，含 '+oversize+' 张尺寸异常或超过 6600 万像素的图片。请先缩小副本。',fail+' skipped, including '+oversize+' with invalid dimensions or over 66 MP. Try smaller copies.'))
 else if(fail)toast(t(fail+' 张未能读取，请使用 40 MB 以内的 JPG 或 PNG。',fail+' skipped. Try JPEG or PNG under 40 MB.'))
 else if(rows.some(both))toast(t('已暂定配对。请逐组核对位置与顺序。','Suggested matches only. Check location and order.'))
}
function saveAs(blob,name){
 if(!(blob instanceof Blob)||!blob.size)throw Error('No data')
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 try{a.href=url;a.download=name;document.body.append(a);a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}
 catch(e){URL.revokeObjectURL(url);throw e}
 finally{a.remove()}
}
let serial=0
function exportTag(){
 if(globalThis.crypto?.getRandomValues){
   return Array.from(globalThis.crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(16).padStart(8,'0')).join('')
 }
 // No dependency on cryptography for filenames. This branch is for simple viewers.
 return Date.now().toString(16).padStart(12,'0')+(++serial%65536).toString(16).padStart(4,'0')
}
function downloadName(report,kind){
 const date=report.date||today()
 return 'RinsePair-'+date+'-'+kind+'-'+exportTag()
}
// Brand files are built from an explicit allowlist, never by removing fields
// from a job. The placeholder date is replaced by the local day on opening.
function brandPreset(withContact){
 if(job.demo||!(job.biz||job.logo))return null
 return {
   title:'',biz:job.biz||'',contact:withContact?job.contact||'':'',
   accent:job.accent,date:'1970-01-01',demo:false,compact:false,
   logo:job.logo||'',logoKey:job.logoKey||'',logoSource:job.logoSource||'',template:true
 }
}
function presetForm(){
 if(!brandPreset(false))return ''
 const note=t('仅含商家名、标志和品牌色。下次用“打开”新建空白工单，请核对日期。请检查标志内容并私下保管模板。','Includes only your business name, logo and accent color. Use Open to start an empty job. Check the logo and service date. Keep this unencrypted file private.')
 return '<details class="preset"><summary>'+t('另存品牌模板','Save a reusable brand')+'</summary><div class="previewBrand">'+(job.logo?'<img alt="'+t('商家标志','Business logo')+'" src="'+job.logo+'">':'')+'<strong>'+esc(job.biz||t('仅标志','Logo only'))+'</strong><span aria-hidden="true" style="background:'+job.accent+'"></span></div><p class="helper">'+note+'</p>'+(job.contact?'<label><input type="checkbox" id="presetContact">'+t('也保存联系方式','Include contact')+' · '+esc(job.contact)+'</label>':'')+'<button class="wide" id="brandSave">'+t('下载品牌模板','Download brand file')+'</button></details>'
}


async function archiveSave(){
 if(busy)return
 openBox(t('保存可编辑的工单','Save an editable job'),'<p class="helper">'+t('完整工单含照片、填写的资料和本地图片校验信息。文件未加密，请私下保管。给客户请发 PDF 或 JPG。','This unencrypted backup includes job photos, details and image checksums. Keep it private. Send a PDF or JPG to clients instead.')+'</p><div class="actions row"><button class="primary" id="localSave">'+t('保存 .rinsepair','Save .rinsepair')+'</button></div>'+presetForm())
 hook('brandSave',()=>{
   const preset=brandPreset(!!$('presetContact')?.checked)
   if(!preset)return
   try{
     saveAs(packJob(preset,[],en),'RinsePair-Brand-'+exportTag()+'.rinsepair')
     d.close();toast(t('请检查模板下载。当前工单尚未因此保存。','Check your download. The brand file does not save this job.'))
   }catch{toast(t('未能保存品牌模板。','Could not save this brand.'))}
 })
 hook('localSave',async()=>{
   d.close();working(t('正在打包…','Preparing backup…'));await tick()
   try{
     const data=packJob(job,rows,en)
     saveAs(data,downloadName(job,'Job')+'.rinsepair')
     working('');toast(t('请确认备份已保存，再关闭页面。','Confirm the file was saved before closing.'))
   }catch(e){
     working('');toast(e.code==='LIMIT'?t('工单过大，请拆分工单。','Backup too large. Split the job.'):t('无法保存，请检查输入的文字和图片。','Could not save. Check text and photos.'))
   }
 })
}
async function loadSaved(f){
 if(!f||busy||!replaceOK())return
 working(t('正在读取工单…','Opening job…'))
 try{
   const data=await unpackJob(f)
   if(data.rows.some(p=>!p.a&&!p.b))throw Error()
   for(const p of data.rows){
     if(data.job.covered?.length&&[p.a,p.mid,p.b].some(q=>q&&data.job.covered.includes(photoKey(q))))throw Error('Unexpected original')
     p.review=draftReview(p,data.rows)
     if(!both(p)||identical(p)||data.job.demo)p.reviewed=false
   }
   linkRepeated(data.rows)
   const preset=data.job.template===true
   if(preset){delete data.job.template;data.job.date=today()}
   rows=data.rows;job=data.job;archivedDemo=job.demo;en=data.en
   at=0;mode='slider';dirty=false;undoState=null
   startStudio();working('');toast(preset?t('已载入品牌。工单为空，日期已设为今天，请核对。','Brand loaded. This job is empty. Check today’s date.'):t('已打开工单','Job opened'))
 }catch{
   working('');toast(t('未能打开该备份，原工单已保留。','Could not open this backup. Your job was kept.'))
 }
}


async function preview(pdf,showDemo=false){
 if(busy)return
 const previewId=++previewVersion
 const report=showDemo?{demo:true,biz:'Blue Oak Exterior Care',title:t('橡树巷庭院清洗','Oakwood Residence'),date:'2026-12-15'}:{...job,index:at}
 report.sample=!!(showDemo||job.demo&&!archivedDemo&&!dirty)
 const data=showDemo?examples.map((p,i)=>({...p,...demoWords(i)})):pdf?rows:[{...rows[at],name:place(at)}]
 if(!data.length||!data.every(both))return
 let page=0,ticket=0,readyFile=null,drawing=false
 const pages=pdf?Math.ceil(data.length/2):1
 const count=data.filter(r=>!readyToSend(r)).length
 openBox(pdf?t('预览报告','Report preview'):t('预览单组图片','Pair preview'),(!report.sample&&count?'<div class="warning mt">'+t('还有 '+count+' 组待核对。逐组确认地点和先后顺序后可下载。',count+' pending. Verify each location and sequence before downloading.')+'</div>':'')+'<img id="rendered" class="pagepreview" alt="'+t('文件预览','File preview')+'"><div class="pages" '+(pages===1?'hidden':'')+'><button id="back">'+t('上一页','Previous')+'</button><span id="pageNo"></span><button id="forward">'+t('下一页','Next')+'</button></div>'+(pdf?'<label><input type="checkbox" id="compact" '+(report.compact?'checked':'')+'>'+t('邮件精简版（降低分辨率）','Smaller file for email (lower resolution)')+'</label>':'')+'<p class="helper" id="summary"></p><div class="actions row"><button id="send" hidden>'+icon('share')+t('系统分享','Share')+'</button><button class="primary" id="saveFile" disabled></button></div>')
 d.className='report'
 const summary=$('summary'),button=$('saveFile'),share=$('send'),img=$('rendered')
 const valid=()=>previewVersion===previewId&&d.open&&button.isConnected
 const resetButton=()=>{
   button.textContent=needsReview(data,report)?t('去核对照片','Review photos'):pdf?t('下载 PDF','Download PDF'):t('下载 JPG','Download JPG')
   readyFile=null;share.hidden=true;share.onclick=null
 }
 const draw=async()=>{
   const n=++ticket
   button.disabled=true;resetButton();img.removeAttribute?.('src')
   $('pageNo').textContent=(page+1)+' / '+pages
   $('back').disabled=page===0;$('forward').disabled=page===pages-1
   summary.textContent=t('正在生成预览…','Building preview…')
   if(drawing)return
   drawing=true
   let c
   try{
     c=await renderSheet({...report,pages},data.slice(page*2,page*2+2),page,en,!pdf,()=>valid()&&n===ticket)
     if(valid()&&n===ticket){
       img.src=c.toDataURL('image/jpeg',.88)
       summary.textContent=t('核对标志和联系方式，检查门牌、人脸、车牌和反光。','Check the logo and contact details, faces, plates, house numbers and reflections.')
       button.disabled=false
     }
   }catch{if(valid()&&n===ticket)summary.textContent=t('预览失败，请调整照片大小后重试。','Preview failed. Try smaller photos.')}
   finally{
     if(c)c.width=c.height=1
     drawing=false
     if(valid()&&n!==ticket)await draw()
   }
 }
 hook('back',()=>{page--;draw()});hook('forward',()=>{page++;draw()})
 if(pdf)$('compact').onchange=e=>{
   report.compact=e.target.checked
   if(!showDemo){
     if(!job.demo&&job.compact!==report.compact){remember();dirty=true}
     job.compact=report.compact;paint()
   }
   draw()
 }
 button.onclick=async()=>{
   if(needsReview(data,report)){
     const i=pdf?rows.findIndex(p=>!readyToSend(p)):at
     if(i>=0){jumpToReview(i);inspectPair()}
     return
   }
   share.hidden=true;share.onclick=null
   button.disabled=true;button.textContent=t('生成中…','Preparing…')
   $('back').disabled=$('forward').disabled=true
   if(pdf)$('compact').disabled=true
   try{
     const blob=readyFile??(pdf?await makePDF(report,data,en,valid):await (async()=>{
       const c=await renderSheet(report,data,0,en,true,valid)
       try{return await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.92))}
       finally{c.width=c.height=1}
     })())
     if(!valid())return
     if(!blob?.size||needsReview(data,report))throw Error()
     const kind=pdf?(report.compact?'Small':'Report'):'Pair-'+String(report.index+1).padStart(2,'0')
     const fname=downloadName(report,kind)+(pdf?'.pdf':'.jpg')
     readyFile=blob
     saveAs(blob,fname)
     button.textContent=t('再次下载','Download again')
     summary.textContent=(blob.size/1048576).toFixed(2)+' MB · '+t('请确认报告已下载。若要继续编辑，请另点“保存工单”。','Check your downloads. To edit later, also choose Save job.')
     try{if(typeof File==='function'&&navigator.canShare&&navigator.share){
       const f=new File([blob],fname,{type:blob.type})
       if(navigator.canShare({files:[f]})){
         const version=ticket
         share.hidden=false;share.onclick=async()=>{
           if(!valid()||version!==ticket||readyFile!==blob)return
           try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError'&&valid()&&version===ticket&&readyFile===blob)summary.textContent=t('分享失败，可以使用已下载的文件。','Sharing unavailable. Use the downloaded file.')}}
       }
     }}catch{share.hidden=true}
   }catch{
     if(valid()){resetButton();summary.textContent=t('导出失败，请尝试精简版或减少组数。','Export failed. Try a smaller file or fewer pairs.')}
   }finally{
     if(valid()){
       $('back').disabled=page===0;$('forward').disabled=page===pages-1
       if(pdf)$('compact').disabled=false
       button.disabled=false
     }
   }
 }
 await draw()
}
hook('lang',()=>{
 en=!en
 if(job.demo&&!dirty&&!archivedDemo){
   const selected=at,style=mode,useCompact=job.compact
   loadExample();at=selected;mode=style;job.compact=useCompact
 }else if(!job.demo&&canResume())dirty=true
 paint()
})
hook('home',()=>{if(overview)startStudio();else{overview=true;paint();window.scrollTo(0,0)}})
hook('privacy',()=>explain('privacy'))
hook('help',()=>{explain('help');const b=document.createElement('button');b.className='plain wide';b.textContent=t('查看隐私说明','View privacy details');b.onclick=()=>explain('privacy');d.append(b)})
hook('new',()=>{if(overview&&canResume())startStudio();else editor('new')})
hook('edit',()=>editor('job'));hook('demo',demo)
hook('pdf',()=>preview(true));hook('jpg',()=>preview(false))
hook('backup',archiveSave)
hook('open',()=>{$('archive').value='';$('archive').click()})
$('archive').onchange=()=>{const input=$('archive'),f=input.files[0];input.value='';return loadSaved(f)}
$('single').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 const row=rows[at],slot=photoSlot
 if(!row||job.demo||!['a','b','mid'].includes(slot))return
 d.close();working(t('正在读取照片…','Reading photo…'))
 try{const p=await readPhoto(f);remember();row[slot]=p;row.manual=true;row.reviewed=false;mode='grid';refresh();working('')}
 catch(e){working('');toast(e.message==='covered'?t('已阻止重新导入本单中遮挡过的原片。','This original was already covered in this job.'):t('读取失败，请选择 JPG 或 PNG。','Could not read photo. Try JPG or PNG.'))}
}
hook('rematch',async()=>{
 if(!confirm(t('只重配未核对、未手调且无备注的照片。继续吗？','Rematch unreviewed photos? Labeled or manually edited pairs will stay together.')))return
 working(t('正在配对…','Matching…'));await tick()
 try{regroup();working('')}catch{working('');toast(t('无法重配，请检查各组照片。','Could not rematch. Check the photos.'))}
})
for(const k of ['a','b']){
 const target=$(k)
 target.onclick=()=>{side=k;file.value='';file.click()}
 target.ondragover=e=>{e.preventDefault();target.classList.add('hover')}
 target.ondragleave=()=>target.classList.remove('hover')
 target.ondrop=e=>{e.preventDefault();target.classList.remove('hover');take(e.dataTransfer.files,k)}
}
file.onchange=()=>{const files=Array.from(file.files);file.value='';return take(files,side)}
window.addEventListener('beforeunload',e=>{if(dirty||draftChanged){e.preventDefault();e.returnValue=''}})
window.addEventListener('drop',e=>e.preventDefault())
window.addEventListener('dragover',e=>e.preventDefault())
d.addEventListener('close',()=>{if(!d.open){draftChanged=false;d.innerHTML='';d.className=''}})
let archivedDemo=false
async function init(){
 working(t('正在加载…','Loading…'))
 try{examples=await samples(demoSheet);loadExample()}
 catch{reset()}
 finally{working('');paint()}
}
init()

// Draw only on a new canvas. Exports never receive a separate, removable overlay.
function maskPhoto(slot){
 const active=rows[at], photo=active?.[slot]
 if(!photo||job.demo&&!archivedDemo)return
 let key
 try{key=photoKey(photo)}catch{return toast(t('无法读取照片，请重新选择。','Unable to read this image.'))}
 const pending=[],all=[],linked=[photo]
 for(const row of rows)for(const k of ['a','mid','b'])if(row[k])pending.push([row,k,row[k]])
 // A source file may have different canvas JPEG bytes in another browser.
 // Include every job copy connected by exact JPEG bytes or a source digest.
 for(let j=0;j<linked.length&&pending.length;j++){
   for(let i=pending.length-1;i>=0;i--){
     const p=pending[i][2]
     if(p===linked[j]||equalPhotoData(p,linked[j])){
       all.push(pending.splice(i,1)[0]);linked.push(p)
     }
   }
 }
 const removesLogo=!!(job.logo&&linked.some(p=>photoKey(p)===job.logoKey||p.originKey&&p.originKey===job.logoSource))
 let targets=all.length>1?t('工单中有 '+all.length+' 份相同图片，将一起处理。',all.length+' identical copies in this job will be covered together.'):''
 if(removesLogo)targets+=' '+t('同一张图也被用作商家标志，应用后将同时移除此标志。','This image is also the business logo. Applying the cover will remove that logo.')
 openBox(t('遮挡隐私','Cover private details')+' · '+stages()[slot],'<p class="helper">'+t('拖出实心方框，或依次点两个对角。请多留边缘，检查倒影和其他照片。','Drag a solid box or tap two opposite corners. Leave a margin. Check reflections and other photos.')+'</p><div class="maskSurface"><div id="maskStage" tabindex="0" role="group" aria-label="'+t('方向键移动，回车选点，退格撤销','Arrow keys move. Enter marks a corner. Backspace undoes a box.')+'"><img id="maskImage" draggable="false" alt="'+stages()[slot]+'" src="'+photo.url+'"><div id="maskMarks"></div></div></div><div class="row maskTools"><span id="maskCount" role="status"></span><button id="maskUndo" class="plain push">'+t('撤回一处','Undo box')+'</button></div><p class="helper">'+targets+' '+t('应用后无法撤销。请另查标志、裁剪或重新压缩的副本。原图和此前导出不变。','Permanent on job copies. Check the logo, crops and re-encoded photos separately. Originals and earlier exports stay unchanged.')+'</p><div class="actions row"><button id="maskCancel">'+t('取消','Cancel')+'</button><button class="primary" id="maskApply" disabled>'+t('应用遮挡','Apply cover')+'</button></div>')
 d.className='reviewer masking'
 const stage=$('maskStage'),img=$('maskImage'),marks=$('maskMarks'),apply=$('maskApply'),cancel=$('maskCancel'),back=$('maskUndo'),msg=$('maskCount')
 const fit=()=>{if(img.naturalWidth&&img.naturalHeight)stage.style.setProperty('--shape',String(img.naturalWidth/img.naturalHeight))}
 img.onload=fit;fit()
 const boxes=[]
 let start,drag,cursor,anchor,armed=false,saving=false
 const clamp=v=>Math.min(1,Math.max(0,v))
 const point=e=>{
   const r=img.getBoundingClientRect()
   if(!(r.width>0&&r.height>0))return
   return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}
 }
 const box=(a,b)=>({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(b.x-a.x),h:Math.abs(b.y-a.y)})
 const pct=n=>(n*100).toFixed(5)+'%'
 const mark=q=>'<i style="left:'+pct(q.x)+';top:'+pct(q.y)+';width:'+pct(q.w)+';height:'+pct(q.h)+'"></i>'
 const dot=q=>q?'<b style="left:'+pct(q.x)+';top:'+pct(q.y)+'"></b>':''
 function draw(){
   const pending=start&&drag?mark(box(start,drag)):''
   marks.innerHTML=boxes.map(mark).join('')+pending+dot(start)+dot(cursor)
   back.disabled=saving||(!start&&!boxes.length)
   apply.disabled=saving||!!start||!boxes.length
   msg.textContent=start?t('再选另一个角','Mark opposite corner'):t('已遮挡 '+boxes.length+' 处','Boxes · '+boxes.length)
   draftChanged=!!(boxes.length||start)
 }
 function finish(q){
   const b=box(start,q)
   if(b.w>=.002&&b.h>=.002){boxes.push(b);start=undefined}
   else if(!armed)start=q
   drag=undefined;anchor=undefined;draw()
 }
 function cancelPointer(){
   if(!anchor)return
   if(!armed)start=undefined
   anchor=drag=undefined;draw()
 }
 stage.onpointerdown=e=>{
   if(saving||anchor||e.button!==0||e.isPrimary===false)return
   const q=point(e);if(!q)return
   e.preventDefault();stage.setPointerCapture?.(e.pointerId)
   armed=!!start;cursor=undefined;anchor=e.pointerId+1;start=start||q;drag=q;draw()
 }
 stage.onpointermove=e=>{if(anchor===e.pointerId+1){drag=point(e);draw()}}
 stage.onpointerup=e=>{
   if(anchor!==e.pointerId+1)return
   const q=point(e);if(!q)return cancelPointer()
   finish(q)
 }
 stage.onpointercancel=stage.onlostpointercapture=cancelPointer
 back.onclick=()=>{if(start)start=undefined;else boxes.pop();anchor=drag=undefined;draw()}
 stage.onkeydown=e=>{
   if(saving||anchor)return
   const step=e.shiftKey ? .08 : .01
   const diff={ArrowRight:[step,0],ArrowLeft:[-step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key]
   if(diff){
     const from=cursor||{x:.5,y:.5}
     cursor={x:clamp(from.x+diff[0]),y:clamp(from.y+diff[1])}
     if(start)drag=cursor
     draw()
   }else if(e.key==='Enter'||e.key===' '){
     cursor=cursor||{x:.5,y:.5}
     if(start)finish(cursor);else{start=cursor;draw()}
   }else if(e.key==='Backspace')back.click()
   else return
   e.preventDefault()
 }
 cancel.onclick=()=>{if(canDismiss())adjust()}
 apply.onclick=async()=>{
   if(!boxes.length||start||saving)return
   saving=true;apply.disabled=back.disabled=cancel.disabled=true
   msg.textContent=t('正在处理…','Applying…')
   let c
   try{
     const im=await getImg(photo.url)
     if(!apply.isConnected||!d.open||rows[at]!==active||job.demo&&!archivedDemo||all.some(([row,k,p])=>row[k]!==p))return
     const w=im.width,h=im.height
     c=canvas(w,h)
     const g=c.getContext('2d');g.drawImage(im,0,0);g.fillStyle='#0b1626'
     for(const b of boxes){
       const x=Math.floor(b.x*w)-3,y=Math.floor(b.y*h)-3
       g.fillRect(x,y,Math.ceil((b.x+b.w)*w)+3-x,Math.ceil((b.y+b.h)*h)+3-y)
     }
     const out=makePhoto(c,'')
     const outKey=photoKey(out)
     if(outKey===key||job.covered?.includes(outKey)){
       saving=false;cancel.disabled=false;draw()
       msg.textContent=t('该区域已被遮挡，未更改工单。','Already covered. No changes to this job.')
       return
     }
     const keys=new Set(job.covered||[])
     const sources=new Set(job.coveredSources||[])
     for(const p of linked){
       keys.add(photoKey(p))
       if(p.originKey)sources.add(p.originKey)
     }
     if(keys.has(outKey)){
       saving=false;cancel.disabled=false;draw()
       msg.textContent=t('遮挡未改变副本，请扩大范围。','Cover did not change a copy. Use a larger area.')
       return
     }
     if(keys.size>240||sources.size>240){saving=false;cancel.disabled=false;draw();msg.textContent=t('遮挡记录已满，请拆分工单。','Cover history full. Split this job.');return}
     if(removesLogo){job.logo='';delete job.logoKey;delete job.logoSource}
     if(sources.size)job.coveredSources=Array.from(sources)
     job.covered=Array.from(keys)
     for(const [row,k] of all){row[k]={...out};row.reviewed=false;row.manual=true}
     undoState=null;draftChanged=false;mode='grid';refresh()
     toast(t('已遮挡。请逐张检查，并重新核对。','Covered. Check every photo and review the pair again.'))
   }catch{
     saving=false;cancel.disabled=false;draw();msg.textContent=t('处理失败，请重试。','Could not apply. Try again.')
   }finally{if(c)c.width=c.height=1}
 }
 draw()
 stage.focus?.({preventScroll:true})
}
function chooseMask(){
 if(job.demo&&!archivedDemo)return
 const r=rows[at]
 openBox(t('选择需要遮挡的照片','Choose a photo to cover'),'<p class="helper">'+t('手动遮住门牌、人脸、车牌等。工具不会自动查找这些内容。','Cover faces, addresses or plates manually. There is no automatic detection.')+'</p><div class="photoEdit">'+['a','mid','b'].filter(k=>r[k]).map(k=>'<button data-mask="'+k+'"><img alt="" src="'+r[k].thumb+'">'+stages()[k]+'</button>').join('')+'</div><button class="wide mt" id="backEdit">'+t('返回调整','Back to adjustments')+'</button>')
 d.querySelectorAll('[data-mask]').forEach(b=>b.onclick=()=>maskPhoto(b.dataset.mask))
 hook('backEdit',adjust)
}
function reverseAll(){
 if(job.demo||rows.length<2||!rows.every(both))return
 if(!confirm(t('对调全部 '+rows.length+' 组的清洗前后？施工中照片和区域名不变，全部需要重新核对。','Reverse all '+rows.length+' pairs? Labels and progress photos stay in place. Review all pairs again.')))return
 remember()
 for(const row of rows){[row.a,row.b]=[row.b,row.a];row.reviewed=false;row.manual=true}
 at=0;mode='grid';refresh();goToPhoto()
}

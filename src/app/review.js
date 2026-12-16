// Comparing the same imported pixels cannot document a change.
// Signatures are only used to flag risk, never to verify an order or a place.
function identical(row){
 if(!row)return false
 const files=[row.a,row.mid,row.b].filter(Boolean)
 return files.some((p,i)=>files.slice(i+1).some(q=>p===q||p.url&&p.url===q.url||typeof equalPhotoData==='function'&&equalPhotoData(p,q)))
}
function readyToSend(row){
 return both(row)&&!row.clash&&row.reviewed===true&&!identical(row)
}
function needsReview(data,report){
 return !report.sample&&data.some(r=>!readyToSend(r))
}
function jumpToReview(index){
 at=index
 if(d.open)d.close()
 paint();goToPhoto()
}
function inspectPair(){
 const r=rows[at]
 if(!both(r))return
 if(r.reviewed){
   remember();r.reviewed=false;dirty=true;paint();return
 }
 const slots=r.mid?['a','mid','b']:['a','b']
 const same=identical(r)
 const gaps=rows.some(p=>!both(p))
 const flagged=!!r.review||!!r.shared?.length||gaps
 const note=same?t('同一张图片出现在多个阶段。请替换重复的照片。','The same photo appears in more than one stage. Replace the duplicate.'):
   r.clash?t('与第 '+r.clash+' 组使用相同的两张图，先后顺序相反。请先调整或移除重复组。','Pair '+r.clash+' uses these two photos in reverse. Fix or remove the conflicting pair first.'):
   flagged?t('系统无法确认两张图是否对应。检查门牌、固定参照物、画面边缘和先后顺序。缺图时请先拆开。','The pairing is uncertain. Check the edges, address, fixed landmarks and order. Separate the shots if a match is missing.'):
   t('请看门牌、固定参照物和照片边缘，核对地点与先后顺序。','Compare addresses, fixed landmarks and image edges. Verify the location and order.')
 const tiles=slots.map(k=>'<figure><button class="zoomShot" data-zoom="'+k+'" aria-label="'+t('查看大图','Enlarge')+' · '+stages()[k]+'"><img alt="'+stages()[k]+'" src="'+r[k].url+'"></button><figcaption>'+stages()[k]+'</figcaption></figure>').join('')
 openBox(t('核对照片','Check photos'),'<p class="reviewTitle">'+esc(place(at))+'</p><div class="reviewPhotos">'+tiles+'</div><p class="helper">'+t('点击照片放大查看','Select a photo to zoom in')+'</p>'+repeatNote(r)+'<p class="'+(same||flagged?'warning':'helper')+'">'+(flagged&&!same?hint(r)+' · ':'')+note+(gaps?t(' 这单有缺图，请确认照片没有被配到其他区域。',' This job has gaps. Check that neither shot belongs to another area.'):'')+(r.mid?t(' 请单独检查施工中照片，系统不判断它的位置。',' Check the progress photo separately. Its location is not verified automatically.'):'')+'</p><div class="actions row"><button id="fix">'+t('调整配对','Adjust pair')+'</button>'+(same||r.clash?'':'<button class="primary" id="verified">'+t('确认同一地点、顺序正确','Confirm location and order')+'</button>')+'</div>')
 d.className='reviewer'
 d.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>enlargeStage(b.dataset.zoom))
 hook('fix',adjust)
 hook('verified',()=>{
   if(rows[at]!==r||r.clash||identical(r)||!both(r))return
   remember();r.reviewed=true;dirty=true;d.close()
   let next=rows.findIndex((p,i)=>i>at&&!readyToSend(p))
   if(next<0)next=rows.findIndex(p=>!readyToSend(p))
   if(next>=0)at=next
   paint();goToPhoto()
   if(next<0)toast(t('已全部核对，导出前请检查品牌和隐私。','All pairs reviewed. Check branding and privacy before export.'))
 })
}


// An otherwise plausible pair can lose its only identifying landmark at the edge.
// Surface camera shifts on the draft, including those that may be harmless.
function draftReview(row,all){
 const base=reviewPair(row,all)
 if(base)return base
 const shifted=fit=>Math.max(Math.abs(fit.t[0]),Math.abs(fit.t[1]))>=2.4
 const a=row.a.sig,b=row.b.sig
 return shifted(rpEvidence(a,b))||shifted(rpEvidence(b,a))?'framing':base
}

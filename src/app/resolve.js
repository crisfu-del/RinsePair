// Comparisons remain suggestions. Show exact cross-row reuse separately from similarity.
function linkRepeated(data){
 const locations=new Map()
 for(let i=0;i<data.length;i++){
   const r=data[i]
   delete r.clash;delete r.shared
   for(const k of ['a','mid','b'])if(r[k]){
     const ids=[photoKey(r[k]),r[k].originKey].filter(Boolean),slot={i,k,photo:r[k]}
     const seen=new Set(ids.flatMap(id=>locations.get(id)||[]))
     for(const earlier of seen){
       if(earlier.i===i||!equalPhotoData(slot.photo,earlier.photo))continue
       const other=data[earlier.i]
       ;(r.shared??=[]).push({k,other:earlier.i,stage:earlier.k})
       ;(other.shared??=[]).push({k:earlier.k,other:i,stage:k})
       if(k==='a'&&earlier.k==='b'&&r.b&&other.a&&equalPhotoData(r.b,other.a)&&!identical(r)&&!identical(other)){
         r.clash=earlier.i+1;other.clash=i+1
         r.manual=true;other.manual=true
         r.reviewed=false;other.reviewed=false
       }
     }
     for(const id of ids){
       if(!locations.has(id))locations.set(id,[])
       locations.get(id).push(slot)
     }
   }
 }
}
function repeatNote(r){
 if(!r.shared?.length)return ''
 const shown=r.shared.slice(0,3)
 return '<div class="warning"><strong>'+t('其他组也在用相同的照片','Photo used in other pairs')+'</strong>'+
   shown.map(x=>'<div>'+stages()[x.k]+' ↔ '+String(x.other+1).padStart(2,'0')+' · '+esc(place(x.other))+' · '+stages()[x.stage]+'</div>').join('')+
   (shown.length<r.shared.length?'<div>'+t('另有 '+(r.shared.length-shown.length)+' 处重复。',(r.shared.length-shown.length)+' more repeats.')+'</div>':'')+'</div>'
}
function enlargeStage(k){
 const r=rows[at]
 if(!r?.[k])return
 const caption=esc(place(at))+' · '+stages()[k]
 openBox(caption,'<button class="wide" id="returnReview">'+t('返回核对','Back to review')+'</button><div class="detailImage" tabindex="0"><img id="detailImage" src="'+r[k].url+'" alt="'+stages()[k]+'"></div><div class="detailTools"><label>'+t('放大','Zoom')+' <input id="magnify" aria-label="'+t('缩放照片','Zoom photo')+'" type="range" min="100" max="400" step="10" value="100"></label><span id="zoomValue">100%</span></div>')
 d.className='reviewer'
 d.scrollTop=0
 $('returnReview').focus?.({preventScroll:true})
 const slider=$('magnify')
 slider.oninput=()=>{$('detailImage').style.width=slider.value+'%';$('zoomValue').textContent=slider.value+'%'}
 hook('returnReview',()=>{if(rows[at]===r)inspectPair()})
}
function splitPair(){
 const r=rows[at]
 if(!both(r)||rows.length>=30||job.demo)return
 const next={b:r.b,manual:true,reviewed:false,separated:true}
 remember()
 delete r.b;r.manual=true;r.reviewed=false;r.separated=true
 rows.splice(at+1,0,next);mode='grid';refresh()
 toast(t('两组已独立保留。请在“调整配对”中单独补图或合并。','Kept separate. Use Adjust pair to fill each gap or join the two shots.'))
}
function complementary(p,q){
 return !!(p&&q&&!both(p)&&!both(q)&&(p.a&&q.b||p.b&&q.a))
}
function safeJoin(p,q){
 return complementary(p,q)&&!['name','note','mid'].some(k=>p[k]&&q[k]&&p[k]!==q[k])
}
function joinPair(i){
 const r=rows[at],other=rows[i]
 if(job.demo||!safeJoin(r,other))return
 remember()
 for(const key of ['a','b','name','note','mid'])if(!r[key]&&other[key])r[key]=other[key]
 r.manual=true;r.reviewed=false
 rows.splice(i,1);at=rows.indexOf(r);mode='grid';refresh()
 toast(t('已合并，请核对地点和顺序。','Joined. Check the location and order.'))
}
function separationOptions(r){
 if(job.demo)return ''
 if(both(r)){
   if(rows.length>=30)return '<p class="helper mt">'+t('本单已满 30 组。如有错配，请交换或替换照片。','All 30 slots are full. Swap or replace a mismatched image.')+'</p>'
   return '<details class="separate"><summary>'+t('找不到对应照片？','No matching photo?')+'</summary><p class="helper">'+t('拆开后不参与批量配对，可在“调整配对”中分别补图。区域名、备注和施工中照片保留在清洗前这一组。','Separated shots stay out of automatic matching. Use Adjust pair to fill each gap. The area label, note and progress shot stay with the before photo.')+'</p><button class="wide" id="splitPair">'+t('拆成两个缺图组','Separate into two incomplete pairs')+'</button></details>'
 }
 if(!rows.some(p=>complementary(r,p)))return ''
 const other=r.a?'b':'a'
 const conflict=rows.some(p=>complementary(r,p)&&!safeJoin(r,p))
 return '<h3 class="mt">'+t('合并缺图组','Join incomplete pairs')+'</h3><p class="helper">'+t('选择同一处的另一张照片，合并后需核对。','Choose the other shot of this area. Review the joined pair.')+(conflict?t('灰色选项有冲突。请先处理两组不同的名称、备注或施工照。',' Disabled options have conflicting labels, notes or progress shots. Reconcile these first.'):'')+'</p><div class="choice mt">'+rows.map((p,i)=>complementary(r,p)?'<button class="pick" data-join="'+i+'" '+(safeJoin(r,p)?'':'disabled')+'><img alt="'+stages()[other]+'" src="'+p[other].thumb+'"><small class="truncate">'+esc(place(i))+'</small></button>':'').join('')+'</div>'
}

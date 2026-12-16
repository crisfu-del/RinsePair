// Offline US Letter reports. Every image is contained in its frame, never cropped.
// Flatten logo transparency once, before the JPEG-only backup path discards it.
// Keep brand pixels intact. White, navy and grey cover dark, light and mixed marks.
function logoCanvas(img,max=520,strict=false){
 if(strict&&.7*Math.min(224/img.width,90/img.height)*Math.min(img.width,img.height)<1)throw Error('Logo too narrow')
 const k=Math.min(1,max/Math.max(img.width,img.height))
 const w=Math.max(1,Math.round(img.width*k)),h=Math.max(1,Math.round(img.height*k))
 const c=canvas(w,h),g=c.getContext('2d')
 g.imageSmoothingQuality='high';g.drawImage(img,0,0,w,h)
 const p=g.getImageData(0,0,w,h).data
 const linear=Array.from({length:256},(_,v)=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4)
 const colors=['#fff','#122238','#777'],bg=[1,.016,linear[119]],loss=[0,0,0]
 let visible=false,transparent=false,peak=0,onPaper=0
 for(let i=0;i<p.length;i+=4){
   const a=p[i+3]/255
   if(a<1)transparent=true
   peak=Math.max(peak,a)
   if(a<.04)continue
   visible=true
   const l=.2126*linear[p[i]]+.7152*linear[p[i+1]]+.0722*linear[p[i+2]]
   if(1.05/(l+.05)>1.15)onPaper++
   for(let j=0;j<3;j++){
     const ratio=(Math.max(l,bg[j])+.05)/(Math.min(l,bg[j])+.05)
     loss[j]+=a*Math.max(0,4.5-ratio)**2
   }
 }
 if(!visible||strict&&(peak<.20||!transparent&&onPaper<Math.max(1,w*h*.0003)))throw Error('Empty logo')
 if(transparent){
   g.globalCompositeOperation='destination-over'
   g.fillStyle=colors[loss.indexOf(Math.min(...loss))]
   g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'
 }
 return c
}

async function renderSheet(job,pairs,page,en,card=false,valid=()=>true){
 const t=(zh,eng)=>en?eng:zh
 if(!pairs.length||pairs.length>(card?1:2)) throw Error('Invalid sheet size')
 const W=1700,H=card?1240:2200,k=(!card&&job.compact) ? .7 : 1
 const c=canvas(Math.round(W*k),Math.round(H*k)),g=c.getContext('2d')
 try{
 g.scale(k,k)
 g.imageSmoothingEnabled=true
 g.imageSmoothingQuality='high'
 const ink='#122238',gray='#425674',line='#D4DEE8',paper='#FFFFFF',soft='#F1F5F9'
 const accent=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(job.accent)?job.accent:'#2056DB'
 // A light brand colour still needs a dark, accessible counterpart on white.
 const rgb=accent.length===4?[...accent.slice(1)].map(s=>parseInt(s+s,16)):accent.slice(1).match(/../g).map(s=>parseInt(s,16))
 const luminance=cols=>cols.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<11?v/3294.6:((v/255+.055)/1.055)**2.4),0)
 let fg=rgb
 while(luminance(fg)>.18) fg=fg.map(v=>Math.floor(v*.88))
 const active='rgb('+fg.join(',')+')'
 const L=80,R=W-L,span=R-L
 const font=(size,weight=400)=>{g.font=weight+' '+size+'px '+(en?'"Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB"':'"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial')+', "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'}
 const width=s=>g.measureText(s).width
 function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function label(s,x,y,size,color=ink,weight=700,max=span,align='left'){
   s=String(s??'').trim()
   if(!s) return
   font(size,weight)
   if(width(s)>max) font(Math.max(27,Math.floor(size*max/width(s))),weight)
   g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y,max)
 }
 // Keep words together while allowing long addresses, CJK and individual long
 // tokens to wrap. The fallback rescales complete lines rather than clipping.
 function noteLines(text){
   const s=String(text??'').trim().replace(/\s+/gu,' ')
   if(!s) return []
   font(36)
   // Keep graphemes intact. Bind opening marks to the next token and
   // closing punctuation to the previous one, including at CJK line breaks.
   const segmenter=typeof Intl==='object'&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
   const split=value=>segmenter?Array.from(segmenter.segment(value),p=>p.segment):value.match(/.\p{M}*(?:\u200d.\p{M}*)*/gu)||[]
   const tokens=[],result=[]
   const word=/[A-Za-z0-9@._%'+\/-]/
   for(const ch of split(s)){
     const prev=tokens[tokens.length-1]
     if(prev&&((word.test(prev.slice(-1))&&word.test(ch))||/^[，。！？：；、）】》」』”’…,!?;:)]/u.test(ch)||/[（【《「『“‘(]$/u.test(prev)))tokens[tokens.length-1]+=ch
     else tokens.push(ch)
   }
   let line=''
   for(const token of tokens){
     if(line&&width(line+token)>span){result.push(line.trim());line=''}
     if(width(token)>span){
       for(const ch of split(token)){
         if(width(line+ch)>span){result.push(line);line=''}
         line+=ch
       }
     }else if(line||token!==' ') line+=token
   }
   if(line.trim()) result.push(line.trim())
   if(result.length>3){
     const points=split(s),n=Math.ceil(points.length/3)
     return [0,1,2].map(i=>points.slice(i*n,i*n+n).join(''))
   }
   return result
 }
 function picture(im,x,y,w,h){
   const factor=Math.min(w/im.width,h/im.height)
   const dw=im.width*factor,dh=im.height*factor
   g.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh)
 }
 const photo=async url=>{
   if(typeof url!=='string'||!/^data:image\/(?:jpe?g|png|webp);base64,/i.test(url))throw Error('Expected local image')
   const im=await getImg(url)
   if(!valid())throw Error("Obsolete render")
   if(!im.width||!im.height)throw Error('Empty image')
   return im
 }
 box(0,0,W,H,paper);box(0,0,W,18,accent)
 let bizX=L
 if(job.logo){
   const original=await photo(job.logo)
   const logo=/^data:image\/jpe?g;/i.test(job.logo)?original:logoCanvas(original)
   const logoW=Math.min(224,Math.ceil(90*logo.width/logo.height))
   picture(logo,L,52,logoW,90);bizX+=logoW+24
 }else{
   box(L,70,15,54,accent);box(L+24,70,15,54,active);bizX+=64
 }
 label(job.biz||t('外墙与庭院清洗','Exterior cleaning'),bizX,112,44,active,700,R-bizX-340)
 if(job.date){
   label(t('服务日期','SERVICE DATE'),R,83,26,gray,700,320,'right')
   label(job.date,R,132,40,ink,600,320,'right')
 }
 label(job.title||t('清洗完工记录','Cleaning summary'),L,236,72,ink,700)
 label(t('完工照片报告','Service photo report'),L,303,37,gray,500,710)
 if(job.demo){
   const text=t('AI 生成示例  ·  非实际施工','AI DEMO  /  Illustrative photos only')
   font(31,700)
   const pad=22,w=Math.min(790,Math.ceil(width(text))+pad*2)
   box(R-w,257,w,61,'#FFF1D5')
   label(text,R-pad,299,31,'#844305',700,w-2*pad,'right')
 }
 const top=348,foot=H-(card?116:148),block=(foot-top)/pairs.length
 box(L,top,span,3,line)
 for(let i=0;i<pairs.length;i++){
   const row=pairs[i],y=top+block*i
   const index=(card?(job.index||0):page*2+i)+1
   const note=noteLines(row.note)
   const stages=[[row.a,t('清洗前','BEFORE')]]
   if(row.mid!=null) stages.push([row.mid,t('施工中','DURING')])
   stages.push([row.b,t('清洗后','AFTER')])
   const ims=[]
   for(const [p] of stages)ims.push(await photo(p?.url))
   const count=stages.length
   const titleY=y+(card?69:83)
   label(String(index).padStart(2,'0'),L,titleY,41,active,700,86)
   label(row.name||t('区域 ','Area ')+String(index).padStart(2,'0'),L+88,titleY,49,ink,700,span-88)
   for(const [j,text] of note.entries()) label(text,L,titleY+57+j*46,36,gray,400)
   const imageTop=titleY+36+46*note.length
   const imageBottom=y+block-(card?34:45)
   const h=imageBottom-imageTop,gap=22
   // A single landscape pair fills a sheet vertically, while tall photos stay side by side.
   const stack=!card&&pairs.length===1&&ims.filter(im=>im.width>im.height).length>count/2
   const stage=(j,x,baseline,max)=>{
     const on=j===count-1
     box(x,baseline-24,8,26,on?accent:'#92A4B8')
     label(stages[j][1],x+22,baseline,31,on?active:gray,700,max-22)
   }
   const frame=(j,x,y,w,h)=>{
      box(x,y,w,h,soft);picture(ims[j],x,y,w,h)
   }
   if(stack){
     const ph=(h-(count-1)*gap)/count
     if(count===2){
       for(let j=0;j<count;j++){
         const py=imageTop+j*(ph+gap)
         stage(j,L,py+35,204)
         frame(j,L+208,py,span-208,ph)
       }
     }else{
       const cw=(span-gap)/2,cap=64,up=(h-2*cap-gap)/3
       for(let j=0;j<2;j++){
         frame(j,L+j*(cw+gap),imageTop,cw,up)
         stage(j,L+j*(cw+gap),imageTop+up+43,cw)
       }
       frame(2,L,imageTop+up+cap+gap,span,2*up)
       stage(2,L,imageBottom-21,span)
     }
   }else{
     const pw=(span-gap*(count-1))/count
     const ph=h-61
     for(let j=0;j<count;j++){
       const x=L+j*(pw+gap)
       frame(j,x,imageTop,pw,ph)
       stage(j,x,imageBottom-9,pw)
     }
   }
   box(L,y+block,span,3,line)
 }
 const footer=job.contact||job.biz||t('完工影像记录','Service documentation')
 label(footer,L,foot+(card?73:88),33,gray,500,span-285)
 label(card?'RinsePair':t('第 '+(page+1)+' / '+(job.pages||1)+' 页',(page+1)+'  /  '+(job.pages||1)),R,foot+(card?73:88),32,active,700,270,'right')
 return c
 }catch(e){c.width=c.height=1;throw e}
}

// Byte offsets, lengths and embedded image dimensions are derived after encoding.
// Stream the JPEG blobs directly into the file to keep large mobile jobs efficient.
async function makePDF(job,rows,en,valid=()=>true){
 if(!rows.length)throw Error('Empty job')
 const pieces=[],offsets=[0],encoder=new TextEncoder()
 let len=0
 function add(v){
   const bytes=typeof v==='string'?encoder.encode(v):v
   pieces.push(bytes);len+=bytes.size??bytes.length
 }
 function obj(id,body,bytes){
   offsets[id]=len;add(id+' 0 obj\n<< '+body+(bytes?' /Length '+(bytes.size??bytes.length):'')+' >>\n')
   if(bytes){add('stream\n');add(bytes);add('\nendstream\n')}
   add('endobj\n')
 }
 add('%PDF-1.4\n%âãÏÓ\n')
 const pages=Math.ceil(rows.length/2)
 obj(1,'/Type /Catalog /Pages 2 0 R')
 obj(2,'/Type /Pages /Count '+pages+' /Kids ['+Array.from({length:pages},(_,i)=>(3+i*3)+' 0 R').join(' ')+']')
 for(let i=0;i<pages;i++){
   if(!valid())throw Error("Obsolete export")
   const c=await renderSheet({...job,pages},rows.slice(i*2,i*2+2),i,en,false,valid)
   const w=c.width,h=c.height,quality=job.compact ? .73 : .91
   let jpg
   try{
     if(!valid())throw Error('Obsolete export')
     if(typeof c.toBlob==='function'){
       jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',quality)).catch(()=>null)
     }
     if(!jpg||jpg.type!=='image/jpeg'||!jpg.size){
       const url=c.toDataURL('image/jpeg',quality)
       if(!url.startsWith('data:image/jpeg;base64,'))throw Error('JPEG encoding failed')
       jpg=Uint8Array.from(atob(url.split(',')[1]),ch=>ch.charCodeAt(0))
       if(jpg.length<4||jpg[0]!==255||jpg[1]!==216||jpg.at(-2)!==255||jpg.at(-1)!==217)throw Error('Incomplete JPEG')
     }
   }finally{c.width=1;c.height=1}
   const id=3+3*i
   obj(id,'/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Photo '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R')
   obj(id+1,'',encoder.encode('q 612 0 0 792 0 0 cm /Photo Do Q'))
   obj(id+2,'/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpg)
 }
 const start=len
 add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const o of offsets.slice(1))add(String(o).padStart(10,'0')+' 00000 n \n')
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n')
 return new Blob(pieces,{type:'application/pdf'})
}

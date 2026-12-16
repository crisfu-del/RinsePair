// RinsePair. Local matching over tiny RGB samples, without file names or uploads.
// Keep descriptors immutable. Rebuild them from pictures when opening a saved job.
const rpVision=(()=>{
  const N=24, length=N*N, stride=5
  const clamp=x=>Math.max(0,Math.min(N-1,x))
  const at=(x,y)=>clamp(x)+N*clamp(y)
  function describe(px){
    if(!px||px.length!==length*4)throw new TypeError('Expected 24 × 24 RGBA data')
    const grey=new Float32Array(length),smooth=new Float32Array(length)
    const out=new Float32Array(length*stride)
    let base=0,aMean=0,bMean=0,hash=2166136261,activity=0
    for(let i=0;i<length;i++){
      const r=px[4*i],g=px[4*i+1],b=px[4*i+2]
      base+=grey[i]=.30*r+.58*g+.12*b
      aMean+=r-g
      bMean+=b-g
      hash=Math.imul(hash^(r<<16|g<<8|b),16777619)
    }
    base/=length
    aMean/=length
    bMean/=length
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=x+N*y
      smooth[i]=grey[i]*.5+(grey[at(x,y-1)]+grey[at(x,y+1)]+grey[at(x-1,y)]+grey[at(x+1,y)])*.125
    }
    // Local luminance and edge contrast survive exposure and shadow changes.
    // The floor on local variance suppresses noise on nearly blank surfaces.
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=x+N*y,p=i*stride
      let m=0,q=0
      for(let dx=-3;dx<=3;dx+=2)for(let dy=-3;dy<=3;dy+=2){
        const s=smooth[at(x+dx,y+dy)]
        m+=s
        q+=s*s
      }
      m/=16
      const variance=q/16-m*m+150
      activity+=Math.sqrt(variance)
      const scale=v=>v/Math.sqrt(variance+v*v)
      out[p]=scale((smooth[i]-m)*1.3)
      out[p+1]=scale(smooth[at(x+1,y)]-smooth[at(x-1,y)])*.72
      out[p+2]=scale(smooth[at(x,y+1)]-smooth[at(x,y-1)])*.72
      out[p+3]=Math.tanh((px[i*4]-px[i*4+1]-aMean)/17)*.55
      out[p+4]=Math.tanh((px[i*4+2]-px[i*4+1]-bMean)/20)*.5
    }
    return {out,base,aMean,bMean,activity:activity/length,hash}
  }
  // Precompute sampling coordinates once. Only the nearest promising offsets
  // need extra angle and scale comparisons. Never warp the displayed photos.
  const side=11, shifts=side*side, points=49
  const angles=[0,.14,-.14,.28,-.28], scales=[1,.84,1.16]
  const trials=shifts*angles.length*scales.length
  const grid=new Uint16Array(trials*points*2),penalty=new Float32Array(trials)
  let cursor=0,trial=0
  for(const angle of angles)for(const scale of scales){
    const cos=scale*Math.cos(angle),sin=scale*Math.sin(angle)
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
      penalty[trial++]=.0025*(Math.abs(dx)+Math.abs(dy))+.035*(Math.abs(angle)+Math.abs(1-scale))
      for(let y=3;y<22;y+=3)for(let x=3;x<22;x+=3){
        const u=x-Math.round(dx/2),v=y-Math.round(dy/2)
        const xx=Math.round(u+(u-11.5)*(cos-1)-(v-11.5)*sin)+dx
        const yy=Math.round(v+(u-11.5)*sin+(v-11.5)*(cos-1))+dy
        grid[cursor++]=at(u,v)*stride
        grid[cursor++]=at(xx,yy)*stride
      }
    }
  }
  function score(a,b,k){
    let sum=0
    const end=(k+1)*points*2
    for(let j=end-points*2;j<end;j+=2){
      const i=grid[j],l=grid[j+1]
      const u=a[i]-b[l],v=a[i+1]-b[l+1],w=a[i+2]-b[l+2]
      const h=a[i+3]-b[l+3],s=a[i+4]-b[l+4]
      // A changed patch of concrete should not outweigh the surrounding scene.
      sum+=Math.min(1.35,u*u+v*v+w*w+h*h+s*s)
    }
    return sum/points+penalty[k]
  }
  function sameSample(a,b){
    return a===b||(a.hash===b.hash&&a.base===b.base&&a.aMean===b.aMean&&a.bMean===b.bMean&&a.activity===b.activity)
  }
  function search(a,b){
    if(sameSample(a,b))return 0
    let best=Infinity,first=0,runner=Infinity,second=-1
    const coarse=new Float32Array(shifts)
    for(let k=0;k<shifts;k+=2){
      const d=score(a.out,b.out,k)
      coarse[k]=d
      if(d<best){best=d;first=k}
    }
    const x=first%side,y=Math.floor(first/side)
    for(let k=0;k<shifts;k+=2){
      if(coarse[k]>=runner)continue
      if(Math.max(Math.abs(k%side-x),Math.abs(Math.floor(k/side)-y))<2)continue
      runner=coarse[k]
      second=k
    }
    for(const center of [first,second]){
      const xx=center%side,yy=Math.floor(center/side)
      for(let dy=Math.max(-1,-yy);dy<=Math.min(1,side-1-yy);dy++){
        for(let dx=Math.max(-1,-xx);dx<=Math.min(1,side-1-xx);dx++){
          for(let k=center+dy*side+dx;k<trials;k+=shifts){
            const d=score(a.out,b.out,k)
            if(d<best)best=d
          }
        }
      }
    }
    return best+.00001+.0007*(Math.abs(a.aMean-b.aMean)+Math.abs(a.bMean-b.bMean))+.00015*Math.abs(a.base-b.base)
  }
  // Directional cache. Weak keys let discarded jobs and their signatures go.
  const cache=new WeakMap()
  function compare(a,b){
    let row=cache.get(a)
    if(!row){row=new WeakMap();cache.set(a,row)}
    let d=row.get(b)
    if(d===undefined){d=search(a,b);row.set(b,d)}
    return d
  }
  function review(row,rows=[row]){
    if(!row?.a||!row?.b)return 'missing'
    const a=row.a.sig,b=row.b.sig
    if(sameSample(a,b))return 'duplicate'
    for(const r of rows){
      if(r===row)continue
      if((r.a&&sameSample(r.a.sig,a))||(r.b&&sameSample(r.b.sig,b)))return 'duplicate'
    }
    if(Math.min(a.activity,b.activity)<17)return 'flat'
    const chosen=compare(a,b)
    if(chosen>.60)return 'different'
    // Competition on either side can reveal a forced global assignment.
    // These margins only prioritize manual review. They are not probabilities.
    const cutoff=chosen*1.12+.025
    for(const r of rows){
      if(r===row)continue
      if((r.b&&compare(a,r.b.sig)<=cutoff)||(r.a&&compare(r.a.sig,b)<=cutoff))return 'similar'
    }
    return ''
  }
  return {describe,compare,review}
})()
function descriptor(px){return rpVision.describe(px)}
function distance(a,b){return rpVision.compare(a,b)}
// Independent consistency check on 24 x 24 local descriptors. Applied to
// plausible one-to-one candidates only. Never modifies displayed pictures.
const rpEvidence = (() => {
  const memo = new WeakMap()
  function evaluate(a, b) {
    const A = a.out, B = b.out
    // [dx,dy,scaleX,skewY,skewX,scaleY] from A to B.
    const t = [0,0,1,0,0,1]
    function loss(gap, linear, full) {
      const [dx,dy,xx,yx,xy,yy] = t
      let score = 0, count = 0, sum = 0, outliers = 0, color = 0
      let residual
      if (full) residual = new Float32Array(24 * 24 * 5)
      for (let y = gap - 1; y < 24; y += gap) {
        for (let x = gap - 1; x < 24; x += gap) {
          const u = 11.5 + dx + xx * (x - 11.5) + xy * (y - 11.5)
          const v = 11.5 + dy + yx * (x - 11.5) + yy * (y - 11.5)
          if (u < 0 || v < 0 || u >= 23 || v >= 23) continue
          const i = (x + y * 24) * 5
          const j = (linear ? ((u | 0) + (v | 0) * 24) : (Math.round(u) + Math.round(v) * 24)) * 5
          const fx = u - (u | 0), fy = v - (v | 0)
          let d = 0
          for (let c = 0; c < 5; c++) {
            const p = j + c
            const value = linear
              ? ((1 - fx) * B[p] + fx * B[p+5]) * (1 - fy) + ((1 - fx) * B[p+120] + fx * B[p+125]) * fy
              : B[p]
            const r = A[i+c] - value
            d += r * r
            if (full) {
              residual[i+c] = r
              if (c >= 3) color += r * r
            }
          }
          score += Math.min(d, 0.88)
          count++
          if (full) {
            sum += d
            if (d > 0.85) outliers++
          }
        }
      }
      const val = score / count + 0.10 * (1 - count * gap * gap / 576)
      if (!full) return val
      let max = 0, maxColor = 0, squares = 0, second = 0
      for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) {
        let d = 0, ch = 0
        for (let c = 0; c < 5; c++) {
          let s = 0
          for (let k = 0; k < 3; k++) {
            const p = (x + (y + k) * 24) * 5 + c
            s += residual[p] + residual[p+5] + residual[p+10]
          }
          d += s * s / 81
          if (c >= 3) ch += s * s / 81
        }
        if (d >= max) { second = max; max = d } else if (d > second) second = d
        maxColor = Math.max(maxColor, ch)
        if (d > 0.17) squares++
      }
      return {mean:sum/count, rate:outliers/count, color:color/count, max, maxColor, second, squares, overlap:count/576, fit:val, t:t.slice()}
    }
    let best = Infinity, start
    for (const angle of [0, 0.13, -0.13, 0.26, -0.26]) for (const scale of [1, .86, 1.14]) {
      t[2] = t[5] = scale * Math.cos(angle)
      t[3] = scale * Math.sin(angle)
      t[4] = -t[3]
      for (t[0] = -5; t[0] <= 5; t[0]++) for (t[1] = -5; t[1] <= 5; t[1]++) {
        const value = loss(3, false, false)
        if (value < best) { best = value; start = t.slice() }
      }
    }
    for (let c = 0; c < 6; c++) t[c] = start[c]
    // Coordinate descent in a small affine neighborhood. Scale regularization
    // and overlap guard discourage finding a tiny shared patch by cropping.
    const objective = () => loss(2, true, false) + .12 * ((t[2] - t[5])**2 + (t[3] + t[4])**2)
    best = objective()
    for (const step of [.50,.30,.17,.09,.05]) for (let c = 0; c < 6; c++) {
      const pos = t[c]
      let selected = pos
      for (const sign of [-1,1]) {
        t[c] = pos + sign * step / (c < 2 ? 1 : 8)
        const value = objective()
        if (value < best) { best = value; selected = t[c] }
      }
      t[c] = selected
    }
    return loss(1, true, true)
  }
  return (a, b) => {
    let row = memo.get(a)
    if (!row) { row = new WeakMap(); memo.set(a, row) }
    if (!row.has(b)) row.set(b, evaluate(a,b))
    return row.get(b)
  }
})()

// Extra checks on visually plausible drafts. Immutable descriptor keys
// and evidence objects allow cached review when the user edits labels.
const rpExtra = (() => {
  const periodic = new WeakMap(), decisions = new WeakMap()
  // A highly repeating surface may supply convincing accidental alignments.
  // Autocorrelation uses only local contrast and the two gradient channels.
  function rpPeriodic(sig) {
    const p = sig.out
    let best = 0
    for (let dy = 0; dy <= 9; dy++) for (let dx = (dy ? -9 : 3); dx <= 9; dx++) {
      if (dx*dx + dy*dy < 9 || dx*dx + dy*dy > 81) continue
      let dot = 0, aa = 0, bb = 0
      for (let y = 1; y < 23-dy; y++) for (let x = Math.max(1,1-dx); x < Math.min(23,23-dx); x++) {
        let i = 5*(x+24*y), j = i+5*(dx+24*dy)
        for (let c = 0; c < 3; c++) {
          const a = p[i+c], b = p[j+c]
          dot += a*b; aa += a*a; bb += b*b
        }
      }
      best = Math.max(best, dot/(Math.sqrt(aa*bb)+.001))
    }
    return best
  }
  // Check whether there is any nearby patch with similar chroma. The nearest
  // color range in a 3x3 neighborhood absorbs registration and interpolation
  // errors. Sustained differences are stronger evidence than a single outlier.
  function rpNovelty(a,b,params) {
    const [dx,dy,xx,yx,xy,yy] = params
    const det = xx*yy - yx*xy
    if (!(det > .35)) return Infinity
    function direction(A,B,du,dv,cx,cy,hx,hy) {
      const map = new Float32Array(576)
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
        const u = Math.round(11.5 + du + cx * (x-11.5) + hx * (y-11.5))
        const v = Math.round(11.5 + dv + cy * (x-11.5) + hy * (y-11.5))
        if (u < 1 || v < 1 || u > 22 || v > 22) continue
        const k = (x + y*24) * 5 + 3
        let rl=Infinity, rh=-Infinity, bl=Infinity, bh=-Infinity, pl=Infinity, ph=-Infinity, ql=Infinity, qh=-Infinity
        for (let j = v-1; j <= v+1; j++) for (let i = u-1; i <= u+1; i++) {
          const p = (i + j*24) * 5 + 3
          const r = A[k]-B[p], b = A[k+1]-B[p+1]
          rl = Math.min(rl,r); rh = Math.max(rh,r)
          bl = Math.min(bl,b); bh = Math.max(bh,b)
          pl = Math.min(pl,r+b); ph = Math.max(ph,r+b)
          ql = Math.min(ql,r-b); qh = Math.max(qh,r-b)
        }
        const gap1 = Math.max(rl,-rh,0)**2 + Math.max(bl,-bh,0)**2
        const gap2 = Math.max(pl,-ph,0)**2 + Math.max(ql,-qh,0)**2
        map[x+y*24] = Math.max(gap1, gap2*.5)
      }
      let worst = 0
      for (let y = 0; y < 23; y++) for (let x = 0; x < 23; x++) {
        const j = x+y*24
        const gap = map[j]+map[j+1]+map[j+24]+map[j+25]
        worst = Math.max(worst,gap*.25)
      }
      return worst
    }
    return Math.max(
      direction(a.out,b.out,dx,dy,xx,yx,xy,yy),
      direction(b.out,a.out,(xy*dy-yy*dx)/det,(yx*dx-xx*dy)/det,yy/det,-yx/det,-xy/det,xx/det)
    )
  }
  function repetitive(sig) {
    if (!periodic.has(sig)) periodic.set(sig, rpPeriodic(sig) >= .72)
    return periodic.get(sig)
  }
  return (a,b,e) => {
    if (!decisions.has(e)) {
      const reason = repetitive(a) || repetitive(b) ? 'flat' :
        rpNovelty(a,b,e.t) <= .09 ? '' : 'different'
      decisions.set(e,reason)
    }
    return decisions.get(e)
  }
})()
function reviewPair(row, rows = [row]) {
  const reason = rpVision.review(row, rows)
  if (reason && reason !== 'similar') return reason
  const a = row.a.sig, b = row.b.sig
  const chosen = distance(a, b)
  if (chosen < .026) return 'duplicate'
  if (reason) return reason
  const e = rpEvidence(a,b)
  if (e.mean < .018 && e.max < .025) return 'duplicate'
  if (!(e.overlap >= .65 && e.mean <= .34 && e.rate <= .08 &&
        e.max <= 1.2 && e.maxColor <= .16 && e.maxColor <= .04 + 3.2 * e.color)) return 'different'
  return rpExtra(a,b,e)
}

// Hungarian assignment with dummy cells for unequal batches.
function match(a,b){
 const n=Math.max(a.length,b.length),zero=()=>Array(n+1).fill(0),u=zero(),v=zero(),p=zero(),prev=zero()
 const cost=a.map(f=>b.map(g=>distance(f.sig,g.sig)))
 for(let i=1;i<=n;i++){
   p[0]=i;let j=0;const used=zero(),min=zero().fill(Infinity)
   do{
     used[j]=1;let next=0,delta=Infinity
     for(let k=1;k<=n;k++)if(!used[k]){
       let c=(cost[p[j]-1]?.[k-1]??0)-u[p[j]]-v[k]
       if(c<min[k]){min[k]=c;prev[k]=j}
       if(min[k]<delta){delta=min[k];next=k}
     }
     for(let k=0;k<=n;k++)if(used[k]){u[p[k]]+=delta;v[k]-=delta}else min[k]-=delta
     j=next
   }while(p[j])
   do{let k=prev[j];p[j]=p[k];j=k}while(j)
 }
 const out=[]
 for(let k=1;k<=n;k++)out[p[k]-1]={a:a[p[k]-1],b:b[k-1]}
 for(const row of out)row.review=reviewPair(row,out)
 return out
}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function makePhoto(img,name,maxSize=1600,originalURL=''){
 const ratio=Math.min(1,maxSize/Math.max(img.width,img.height))
 const w=Math.max(1,Math.round(img.width*ratio)),h=Math.max(1,Math.round(img.height*ratio))
 let src=img
 try{
   if(!originalURL){
     src=canvas(w,h)
     const ctx=src.getContext('2d')
     ctx.imageSmoothingQuality='high';ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h)
   }
   const small=canvas(24,24),sm=small.getContext('2d')
   sm.imageSmoothingQuality='high';sm.drawImage(src,0,0,24,24)
   const sig=descriptor(sm.getImageData(0,0,24,24).data)
   const thumb=canvas(160,112),tc=thumb.getContext('2d')
   tc.imageSmoothingQuality='high'
   const q=Math.max(160/w,112/h)
   tc.drawImage(src,(160-w*q)/2,(112-h*q)/2,w*q,h*q)
   const out={name,url:originalURL||src.toDataURL('image/jpeg',.89),thumb:thumb.toDataURL('image/jpeg',.76),sig}
   if(!out.url.startsWith('data:image/jpeg;base64,'))throw Error('Photo conversion failed')
   small.width=thumb.width=1;small.height=thumb.height=1
   return out
 }finally{if(src!==img){src.width=src.height=1}}
}
function getImg(url){return new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url})}
async function samples(url){
 const sheet=await getImg(url),pieces=[]
 for(let i=0;i<4;i++){
   let w=sheet.width/2,h=sheet.height/2,c=canvas(w-6,h-6)
   c.getContext('2d').drawImage(sheet,-(i%2*w)-3,-Math.floor(i/2)*h-3)
   pieces.push(makePhoto(c,'Demo '+(i+1)));c.width=c.height=1
 }
 return match([pieces[0],pieces[2]],[pieces[3],pieces[1]])
}

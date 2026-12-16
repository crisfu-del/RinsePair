// Procedural scene fields for repeatable numeric tests. No customer data,
// generated artwork or modifications of existing images.
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (1664525 * s + 1013904223) >>> 0
    return s / 4294967296
  }
}
function shuffled(items, random) {
  const a = items.slice()
  for (let n = a.length; n > 1; n--) {
    const i = Math.floor(random() * n)
    ;[a[i],a[n-1]]=[a[n-1],a[i]]
  }
  return a
}
function fixture(seed, i, type, second) {
  const rand=rng((seed*20213 + 7919*i) ^ 0x31dd8a99)
  const jitter=rng((seed*40187 + i*5309 + (second ? 11 : 7))^0xad9c30)
  const family=type==='similar'||type==='extreme'||type==='missing'
  const world=family ? rng((seed*99 + Math.floor(i/6)*379)^0x99c71) : rand
  const base=world()*24+68, wall=world()*26+193, horizon=world()*.18+.28
  const entrance=world()*.43+.23, aperture=world()*.23+.22
  const tone=world()*75+60, paverA=world()*.21+.09, paverB=world()*.17+.16
  const fragments=Array.from({length:9},()=>[rand()*.91,rand()*.86,rand()*.10+.022,rand()*.21+.06,rand()*125+26])
  const tilt=world()*.3-.15, ridge=world()*.45+.3, tree=world()*.22+.025
  function scene(x,y) {
    // Geometric and chromatic features shared within the family, individualized details.
    const h=horizon+tilt*(x-.5), pavement=y>h
    const red=(x-entrance)/aperture
    let l=0,u=0,v=0
    if(!pavement) {
      l=wall;u=9;v=-14
      if(y<.08+.2*Math.abs(x-ridge)){l=153;u=-21;v=38}
      if(Math.abs(red)<.5&&y>h-.25){l=tone+((((y-h)*35)%1)<-.8?25:0);u=30;v=-25}
      if(Math.abs(red)<.5&&Math.abs(red)>.44&&y>h-.25){l=38;u=v=2}
    } else {
      const rel=(x-entrance)/(1.1+y-h)
      l=base+66+25*y-16*Math.cos(4*x);u=3;v=-9
      if((Math.abs(rel+1)%paverA)<.011 || ((y-h+.05*x)%paverB)<.012)l-=53
      if(Math.abs(x-(.54+.22*(h-y)))>.38+(y-h)*.095 || (x<tree&&y<.79)){
        l=90+Math.sin(x*85+y*9)*17+Math.cos(y*53)*13;u=-34;v=-42
      }
    }
    for(let n=0;n<fragments.length;n++) {
      const f=fragments[n]
      if(x>f[0] && x<f[0]+f[2] && y>f[1] && y<f[1]+f[3]){
        l=f[4];u=n%2===0?13:-16;v=-23
      }
    }
    if(type!=='same'&&type!=='light'&&type!=='pan'&&type!=='rotation'&&type!=='perspective'&&pavement&&!second&&u>-24){
      const stain=.7+.3*Math.sin(x*13+i*2.1)*Math.cos(y*14+.8)
      l-=35*stain+24*Math.max(0,Math.sin(x*8-y*7+i*.32))
      u-=7*stain
    }
    return [l+u,l,l+v]
  }
  const heavy=['extreme','harsh'].includes(type)
  const mixed=family||type==='mixed'||heavy
  const pan=second&&(type==='pan'||mixed)?(heavy?.19:.126):0
  const angle=(second&&(type==='rotation'||mixed)?(heavy?.31:.155):0)*(2*jitter()-1)
  const scale=1+(second&&(type==='perspective'||mixed)?(heavy?.22:.123):0)*(2*jitter()-1)
  const skew=second&&(type==='perspective'||mixed)?(heavy?.14:.06)*(2*jitter()-1):0
  const dx=(2*jitter()-1)*pan,dy=(2*jitter()-1)*pan
  const brightness=second&&(type==='light'||mixed)
  const expose=brightness?(jitter()*.56+.71):1,offset=brightness?jitter()*49-22:0
  const cast=brightness?[jitter()*23-11,0,jitter()*26-12]:[0,0,0]
  const cos=Math.cos(angle)*scale,sin=Math.sin(angle)*scale
  const px=new Uint8ClampedArray(24*24*4), samples=3
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const start=(x+y*24)*4
    const acc=[0,0,0]
    for(let sy=0;sy<samples;sy++)for(let sx=0;sx<samples;sx++){
      const h=(x+(sx+.5)/samples)/24-.5,k=(y+(sy+.5)/samples)/24-.5
      const a=h*cos-k*sin+.5+dx+skew*k,b=h*sin+k*cos+.5+dy-skew*h*k
      const p=scene(a,b)
      const shadow=brightness?(heavy?.5:.19)*Math.max(0,Math.sin(6*a+b*2+i*.84)):0
      const occluded=heavy&&second&&Math.abs(h-.125)<.14&&Math.abs(k+.22)<.24
      for(let c=0;c<3;c++)acc[c]+=occluded?57:(p[c]*(1-shadow)*expose+offset+cast[c])
    }
    for(let c=0;c<3;c++)px[start+c]=acc[c]/(samples*samples)+(type==='same'?0:(jitter()-.5)*5)
    px[start+3]=255
  }
  return {i,px}
}
function collection(seed,size,type) {
  const a=Array.from({length:size},(_,i)=>fixture(seed,i,type,false))
  const candidates=Array.from({length:size},(_,i)=>fixture(seed,i,type,true))
  const b=shuffled(type==='missing'?candidates.filter((x,i)=>i%4!==1):candidates,rng(seed*9+43))
  return {a,b}
}
export {fixture,collection,rng,shuffled}

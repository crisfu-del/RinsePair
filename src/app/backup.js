// Editable, local-only .rinsepair files. Plaintext, not encrypted or authenticated.
// RPJOB + version byte + BE header length and CRC32 + canonical UTF-8 JSON
// + JPEG payloads in order: logo, then each row's before, during, after.
const {packJob, unpackJob, equalPhotoData, photoKey} = (() => {
  'use strict'
  const PREFIX = 'data:image/jpeg;base64,', MAX_FILE = 128*1024*1024
  const MAX_JPEG = 4*1024*1024, MAX_HEADER = 65536, MAGIC = [82,80,74,79,66]
  const VERSION = 1, START = 14, sides = ['a','mid','b']

  function check(condition, code='INVALID') {
    if (!condition) throw Object.assign(new Error('RinsePair '+code), {code})
  }
  const table = Uint32Array.from({length:256}, (_,n) => {
    for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0)
    return n>>>0
  })
  function crc(data) {
    let n = 0xffffffff
    for (let i=0;i<data.length;i++) n = table[(n^data[i])&255]^(n>>>8)
    return (n^0xffffffff)>>>0
  }

  // Accept the 8-bit JPEG layouts used by canvas. Drop APP and comment
  // segments (EXIF, GPS, ICC, XMP, etc.) on save. Never import such segments.
  function jpeg(data, clean) {
    let p=2, width=0, height=0, scans=0, keep=0, parts=[], dqt=false, dht=false
    const short=i=>(data[i]<<8)|data[i+1]
    check(short(0)===0xffd8 && data.length>=16)
    while (p<data.length) {
      const begin=p
      check(data[p++]===255)
      while (data[p]===255) p++
      const marker=data[p++]
      if (marker===0xd9) {
        check(scans && p===data.length)
        if (parts.length) {
          parts.push(data.subarray(keep))
          const out=new Uint8Array(parts.reduce((n,a)=>n+a.length,0))
          let i=0
          for (const part of parts) {out.set(part,i); i+=part.length}
          data=out
        }
        return {data,width,height}
      }
      const length=short(p), end=p+length
      check(length>=2 && end<=data.length)
      if ((marker>=0xe0 && marker<=0xef) || marker===0xfe) {
        check(clean)
        if (begin>keep) parts.push(data.subarray(keep,begin))
        keep=end
      } else if (marker===0xc0 || marker===0xc1 || marker===0xc2) {
        const channels=data[p+7]
        check(!width && data[p+2]===8 && (channels===1 || channels===3) && length===8+3*channels)
        height=short(p+3); width=short(p+5)
        check(width && height)
        check(width<=1600 && height<=1600,'LIMIT')
      } else if (marker===0xda) {
        check(width && dqt && dht && ++scans<=64)
        check(data[p+2]>=1 && data[p+2]<=3 && length===6+2*data[p+2])
        // Entropy-coded bytes can contain stuffed FF00 and restart markers.
        p=end
        while (p<data.length) {
          if (data[p]!==255) {p++; continue}
          const next=data[p+1]
          if (next!==0 && !(next>=0xd0 && next<=0xd7)) break
          p+=2
        }
        check(p>end)
        continue
      } else if (marker===0xdb) dqt=true
      else if (marker===0xc4) dht=true
      else check(marker===0xdd && length===4)
      p=end
    }
    check(false)
  }

  function fromURL(url) {
    check(typeof url==='string' && url.startsWith(PREFIX))
    const base=url.slice(PREFIX.length)
    check(base.length<=4*Math.ceil(MAX_JPEG/3),'LIMIT')
    check(base.length%4===0 && /^[A-Za-z0-9+/]+={0,2}$/.test(base))
    const raw=atob(base)
    check(raw.length<=MAX_JPEG,'LIMIT')
    check(btoa(raw)===base)
    const bytes=new Uint8Array(raw.length)
    for(let i=0;i<bytes.length;i++) bytes[i]=raw.charCodeAt(i)
    return jpeg(bytes,true).data
  }
  function toURL(bytes) {
    if (typeof bytes.toBase64==='function') return PREFIX+bytes.toBase64()
    let raw=''
    for(let i=0;i<bytes.length;i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
    return PREFIX+btoa(raw)
  }
  function textField(s,max) {
    check(typeof s==='string' && s.length<=max && !/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s))
    check(!/[\ud800-\udfff]/u.test(s))
    return s
  }
  function flag(v) {check(typeof v==='boolean');return v}

  // Construct all returned values from a whitelist. The stored header uses
  // [byteLength, checksum] for images and null for empty slots.
  function header(job,rows,en,image) {
    check(job && typeof job==='object' && !Array.isArray(job) && Array.isArray(rows))
    check(rows.length<=30,'LIMIT')
    const date=textField(job.date,10), accent=textField(job.accent??'#2056db',7)
    check(/^#[0-9a-fA-F]{6}$/.test(accent))
    check(/^\d{4}-\d{2}-\d{2}$/.test(date) && !date.startsWith('0000') && Number.isFinite(Date.parse(date)))
    check(new Date(date).toISOString().slice(0,10)===date)
    const details={
      title:textField(job.title??'',40),biz:textField(job.biz??'',40),date,
      contact:textField(job.contact??'',48),accent,
      compact:flag(job.compact??false),demo:flag(job.demo??false),logo:image(job.logo,true)
    }
    // Private job-only checksums for recognizing already covered sources.
    const validateKey=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v)
    if(job.logoKey&&details.logo){
      check(validateKey(job.logoKey))
      details.logoKey=job.logoKey
    }
    if(job.covered!==undefined){
      check(Array.isArray(job.covered)&&job.covered.length<=240&&job.covered.every(validateKey))
      check(new Set(job.covered).size===job.covered.length)
      check(!details.logoKey||!job.covered.includes(details.logoKey))
      if(job.covered.length)details.covered=job.covered.slice()
    }
    const validSource=k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k)
    if(job.logoSource&&details.logo){
      check(validSource(job.logoSource))
      details.logoSource=job.logoSource
    }
    if(job.coveredSources!==undefined){
      const list=job.coveredSources
      check(Array.isArray(list)&&list.length<=240&&list.every(validSource))
      check(new Set(list).size===list.length)
      check(!details.logoSource||!list.includes(details.logoSource))
      if(list.length)details.coveredSources=list.slice()
    }
    if(job.template===true){
      check(!details.coveredSources)
      check(!details.demo&&!details.title&&!rows.length&&!details.covered&&!details.compact)
      check((details.biz||details.logo)&&details.date==='1970-01-01')
      details.template=true
    }else check(job.template===undefined||job.template===false)
    const items=Array.from(rows,r=>{
      check(r && typeof r==='object' && !Array.isArray(r))
      const item={name:textField(r.name??'',36),note:textField(r.note??'',58),reviewed:flag(r.reviewed??false)}
      for(const side of sides) item[side]=image(r[side],false)
      check(item.a || item.b)
      if(r.manual===true)item.manual=true
      else check(r.manual===undefined||r.manual===false)
      if(r.separated===true){
        check(item.manual&&(!item.a||!item.b))
        item.separated=true
      }else check(r.separated===undefined||r.separated===false)
      // The private manifest lists input digests in stage order. Older jobs
      // with no digests retain their original byte representation.
      const ids=sides.map((s,i)=>Array.isArray(r[s])?r.origins?.[i]??null:r[s]?.originKey||null)
      if(ids.some(Boolean)){
        check(ids.every((v,i)=>v===null||item[sides[i]]&&validSource(v)&&!details.coveredSources?.includes(v)))
        item.origins=ids
      }
      if(!item.a||!item.b)item.reviewed=false
      return item
    })
    return {en:flag(en),job:details,rows:items}
  }
  function packJob(job,rows,en) {
    const parts=[]
    let size=START
    function append(picture,logo) {
      if (picture==null || (logo && picture==='')) return null
      const data=fromURL(logo ? picture : picture.url)
      size+=data.length
      check(size<=MAX_FILE,'LIMIT')
      parts.push(data)
      return [data.length,crc(data)]
    }
    const manifest=header(job,rows,en,append)
    const body=new TextEncoder().encode(JSON.stringify(manifest))
    check(body.length<=MAX_HEADER && size+body.length<=MAX_FILE,'LIMIT')
    const prefix=new Uint8Array(START), dv=new DataView(prefix.buffer)
    prefix.set(MAGIC);prefix[5]=VERSION
    dv.setUint32(6,body.length);dv.setUint32(10,crc(body))
    return new Blob([prefix,body,...parts],{type:'application/octet-stream'})
  }
  async function read(file) {
    check(file instanceof Blob && file.size>START)
    check(file.size<=MAX_FILE,'LIMIT')
    const pre=new Uint8Array(await file.slice(0,START).arrayBuffer()), dv=new DataView(pre.buffer)
    check(MAGIC.every((b,i)=>pre[i]===b))
    check(pre[5]===VERSION,'UNSUPPORTED')
    const n=dv.getUint32(6)
    check(n>0 && n<=MAX_HEADER && n+START<=file.size)
    const body=new Uint8Array(await file.slice(START,START+n).arrayBuffer())
    check(crc(body)===dv.getUint32(10))
    const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(body)
    const src=JSON.parse(text)
    let total=START+n
    function descriptor(v) {
      if (v===null) return null
      check(Array.isArray(v) && v.length===2 && v.every(Number.isInteger))
      check(v[0]>0 && v[0]<=MAX_JPEG && v[1]>=0 && v[1]<=0xffffffff)
      total+=v[0]
      return v
    }
    const out=header(src.job,src.rows,src.en,descriptor)
    // Reject duplicate keys, unrecognized fields, noncanonical values and trailing payloads.
    check(JSON.stringify(out)===text && total===file.size)
    let pos=START+n
    async function restore(ref,label) {
      if (!ref) return null
      const [len,sum]=ref, data=new Uint8Array(await file.slice(pos,pos+len).arrayBuffer())
      pos+=len
      check(data.length===len && crc(data)===sum)
      const {width,height}=jpeg(data,false), url=toURL(data)
      const img=await getImg(url)
      try {
        check(img.width===width && img.height===height)
        if (!label) return url
        // Derive descriptors and small previews but keep the original JPEG bytes.
        return makePhoto(img,label,1600,url)
      } finally {
        if (typeof img.removeAttribute==='function') img.removeAttribute('src')
        else if(typeof img.getContext==='function'){img.width=1;img.height=1}
      }
    }
    out.job.logo=await restore(out.job.logo,'') || ''
    for (const [i,row] of out.rows.entries()) {
      for(const [j,side] of sides.entries()){
        row[side]=await restore(row[side],String(i+1)+'-'+side)
        if(row[side]&&row.origins?.[j])row[side].originKey=row.origins[j]
      }
      delete row.origins
    }
    return out
  }
  async function unpackJob(file) {
    try {return await read(file)}
    catch (error) {
      if (['INVALID','LIMIT','UNSUPPORTED'].includes(error?.code)) throw error
      check(false)
    }
  }
  // A backup strips application markers. Compare the remaining image bytes
  // as well so an identical re-import cannot be mistaken for a new stage.
  const pairs=new WeakMap(), ids=new WeakMap()
  function photoKey(p){
    if(!p||!p.url)return ''
    if(ids.has(p))return ids.get(p)
    const x=fromURL(p.url)
    // Image length + 4 disjoint CRCs. Only for local duplicate detection.
    // A checksum hit is not authentication. Never infer a location from it.
    const hex=n=>n.toString(16).padStart(8,'0')
    let key=hex(x.length)
    for(let i=0;i<4;i++)key+=hex(crc(x.subarray(Math.floor(i*x.length/4),Math.floor((i+1)*x.length/4))))
    ids.set(p,key)
    return key
  }
  function equalPhotoData(p,q){
    if(!p?.url||!q?.url)return false
    if(p===q||p.url===q.url||p.originKey&&p.originKey===q.originKey)return true
    if(Math.abs(p.url.length-q.url.length)>90000||!p.url.startsWith(PREFIX)||!q.url.startsWith(PREFIX))return false
    let bySecond=pairs.get(p)
    if(!bySecond){bySecond=new WeakMap();pairs.set(p,bySecond)}
    if(!bySecond.has(q)){
      let same=false
      try{
        if(photoKey(p)!==photoKey(q)){bySecond.set(q,false);return false}
        const x=fromURL(p.url),y=fromURL(q.url)
        same=x.length===y.length&&x.every((v,i)=>v===y[i])
      }catch{}
      bySecond.set(q,same)
    }
    return bySecond.get(q)
  }
  return {packJob,unpackJob,equalPhotoData,photoKey}
})()

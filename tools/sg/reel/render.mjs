import {readFile,writeFile,stat} from 'node:fs/promises'
import {stop} from 'esbuild'
import {cityPage} from '../pack.mjs'
import assert from 'node:assert/strict'
import {inspection} from '../inspect.mjs'

const name=process.argv[2]
assert.match(name,/^[a-z0-9_-]+$/i)
const small=process.argv.includes('--small'),test=process.argv.includes('--draft')
const start=Date.now(),dir='output/sg2070/'+name,vid=dir+'/Equator-Run-2070.mp4'
const report=(...data)=>console.log(((Date.now()-start)/1000).toFixed(2),...data)
const html=await cityPage(true,false,'tools/sg/reel/entry.js')
await stop()
const logo=await readFile('src/sg/client/brand.svg','utf8')
await inspection(name,async(p,shot,url)=>{
 p.setDefaultTimeout(195000)
 await p.route(url,r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
 await p.goto(url,{timeout:188000})
 await p.waitForFunction(()=>window.er?.ready||!document.querySelector('#fault').hidden)
 assert.ok(await p.evaluate(()=>er.ready))
 assert.ok(await p.evaluate(()=>typeof window.expedition?.setup==='function'))
 const data=await p.evaluate(o=>expedition.setup(o),{small,test,logo,filter:process.env.ER_FILM_SCENES||''})
 report('Setup',data.W,data.H,data.points.length,data.total,data.fps,data.actual)
 const {points}=data
 let frames=0
 for(const [idx,[id,h,w,n]] of points.entries()){
  const meta=await p.evaluate(i=>expedition.block(i),idx)
  report('Location',idx+1,id,JSON.stringify(meta))
  const steps=test?[23,Math.floor(n/2),n-23]:Array.from({length:Math.ceil(n/16)},(_,i)=>16*i)
  for(const k of steps){
   const {thumbnail,thumbnailFrame,actual,stats,motion}=await p.evaluate(o=>expedition.expose(o),{idx,start:k,stop:Math.min(n,k+(test?1:16))})
   frames=actual
   if(thumbnail)await writeFile(dir+'/'+String(idx+1).padStart(2,'0')+'-'+id+'-'+String(thumbnailFrame).padStart(3,'0')+'.jpg',Buffer.from(thumbnail,'base64'))
   if(k===steps.at(-1))report(id,actual,Math.round(stats.tris/1000)+'k',stats.width,stats.height,'motion',motion)
  }
 }
 const [item,meta]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>expedition.develop())])
 await item.saveAs(vid)
 report('Rendered',meta)
 assert.equal(meta.frames,frames)
 assert.equal(meta.frames,test?points.length*3:data.total)
 assert.equal((await stat(vid)).size,meta.length)
 const player=await p.evaluate(async({fps,points,frames,test})=>{
  const v=document.createElement('video')
  v.muted=true;v.preload='auto';v.playsInline=true;v.style.cssText='width:30px;position:fixed;z-index:999;pointer-events:none'
  document.body.appendChild(v)
  const link=window.inspectionReel
  if(!link)return 'missing preview'
  await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(Error('Cannot load exported file'));v.src=link})
  const c=document.createElement('canvas');c.width=128;c.height=72
  const g=c.getContext('2d',{willReadFrequently:true}),summary=[]
  let frame=0
  for(const [id,hour,weather,n] of points){
   const len=test?3:n
   const center=(frame+Math.floor(len/2))/fps
   // seeked can arrive while the previous frame is still on the compositor.
   // Wait for presentation of the requested frame before reading pixels.
   await new Promise((res,rej)=>{
    const limit=setTimeout(()=>rej(Error('No decoded frame for '+id)),8000)
    const done=()=>{clearTimeout(limit);res()}
    v.onerror=()=>rej(Error(id))
    if(v.requestVideoFrameCallback){
     function accept(_time,info){
      if(Math.abs(info.mediaTime-center)<.86/fps)done()
      else v.requestVideoFrameCallback(accept)
     }
     v.requestVideoFrameCallback(accept)
    }else v.onseeked=()=>requestAnimationFrame(()=>requestAnimationFrame(done))
    v.currentTime=center+.12/fps
   })
   g.drawImage(v,0,0,c.width,c.height)
   const pixels=g.getImageData(0,0,128,72).data
   let light=0,varY=0,count=0
   for(let i=0;i<pixels.length;i+=4){
    const y=(pixels[i]+2*pixels[i+1]+pixels[i+2])/4
    light+=y;varY+=y*y;count++
   }
   const sigma=Math.sqrt(varY/count-(light/count)**2)
   if(sigma<5)throw Error(id+' blank')
   summary.push([id,frame,+(light/count).toFixed(1),+sigma.toFixed(1)])
   frame+=len
  }
  return {resolution:[v.videoWidth,v.videoHeight],duration:v.duration,summary}
 },{points,fps:data.fps,test,frames})
 report('Decoded',JSON.stringify(player))
 assert.deepEqual(player.resolution,[data.W,data.H])
 assert.ok(Math.abs(player.duration-meta.duration)<.05)
 await writeFile(dir+'/verified.json',JSON.stringify({data,meta,player},null,1))
 report('FILM OK',vid)
},{w:small?1280:1920,h:small?720:1080,skip:true})

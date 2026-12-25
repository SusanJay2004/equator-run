import {run} from './harness.mjs'
import assert from 'node:assert/strict'
const name=process.argv[2]||'occlusion'
const points=[
 [-416.70,893.94,2.72,31.79,-3.77,17.829],
 [-405.8,863.4,1.74,-9.74,8.192,18.34],
 [-386.46,859.07,1.69,29.31,.31,20.47],
 [-336.34,750.37,1.62,48.06,5.17,12.76],
 [-236.35,595.73,2.31,-149.175,3.145,16.29],
 [-241,417,34,-141,-31.12,17.65],
 [-441,405,2.773,53,11.725,19.06],
 [-496,895,3.11,146.7,12,9.29],
 [-2221,-2084,3.37,91,7,13.872],
 [-1852,-1881,2.81,-105,-.8,20.28],
 [44,-656,8.51,-117.16,23.67,19.87],
 [978,-1818,1.71,113.24,4.6,12.47]
]
// Read the resolved canvas on consecutive, frozen evaluations. Re-use
// the same shadow, exposure and reflection probes on both renders. The
// only change is the set of walls eligible to hide an entire cluster.
await run('tools/sg/clapper.ts',async page=>{
 await page.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:120000})
 let expected=0,actual=0,pixels=0,baseline=0,total=0,halves=0
 for(const point of points){
  const info=await page.evaluate(async q=>{
   const {d,paint}=window.lab
   d.temporal=false
   d.time=161.224
   await window.view(...q,'after',3,64,0,-1)
   const {horizon,reflected}=d.visibility
   const orig=horizon.districts,reduced=new Set(Array.from(orig,g=>g.filter(t=>!t.arcade)))
   const gl=d.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const old=d.r.render
   let stats
   d.r.render=function(scene,camera){
    if(camera!==d.camera&&camera!==d.mirror)return old.call(this,scene,camera)
    const before=d.r.info.render,tri=before.triangles,calls=before.calls
    old.call(this,scene,camera)
    stats.tris+=before.triangles-tri
    stats.calls+=before.calls-calls
    if(camera===d.camera)stats.view=before.triangles-tri
    else stats.mirror=before.triangles-tri
   }
   const draw=which=>{
    stats={tris:0,calls:0};d.mirrorFrame=-100
    horizon.districts=reflected.districts=which
    paint()
    const a=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a)
    if(!stats.view||!stats.mirror)throw Error('A camera pass was skipped')
    return {a,...stats}
   }
   const off=draw(reduced),base=draw(reduced),on=draw(orig)
   d.r.render=old
   const delta=(a,b)=>{
    let changed=0,highest=0
    for(let j=0;j<a.length;j+=4){
     const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
     if(d>3)changed++
     if(d>highest)highest=d
    }
    return [changed,highest]
   }
   return {tris:[base.tris,on.tris],view:[base.view,on.view],mirror:[base.mirror,on.mirror],calls:[base.calls,on.calls],size:w*h,
    delta:delta(on.a,base.a),noise:delta(off.a,base.a),extra:Array.from(orig).reduce((n,e)=>n+e.filter(t=>t.arcade).length,0)}
  },point)
  console.log('CAMERA',point[0],JSON.stringify(info))
  assert.ok(info.tris[1]<=info.tris[0]&&info.calls[1]<=info.calls[0])
  expected+=info.tris[0];actual+=info.tris[1];total+=info.size
  pixels+=info.delta[0];baseline+=info.noise[0];halves+=info.extra
 }
 console.log('AUDIT',JSON.stringify({expected,actual,pixels,baseline,total,halves}))
 assert.ok(halves>20&&actual<expected)
 assert.ok(pixels<=baseline+Math.ceil(total*.000001))
},1280,720,name)

import {run} from './harness.mjs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'parallax'
const lens=[
 [-416.7,893.942,2.723,31.799,-3.77,17.829],
 [-416.7,893.942,2.723,31.799,-3.77,20.27],
 [-410.05,893.495,1.674,58.861,10.45,17.216],
 [-386.46,859.067,1.693,29.312,.314,20.47],
 [-336.346,750.377,1.627,48.067,5.176,12.76],
 [-236.358,595.735,2.311,-149.175,3.145,16.29],
 [-1106,-2643,2.83,113,-4.42,15.26],
 [-1035,-2116,2.48,107,-9.13,21.18],
 [-1852,-1881,2.81,-105,-.8,20.28],
]
await run('tools/sg/clapper.ts',async page=>{
 await page.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:120000})
 let before=0,after=0,count=0
 for(const point of lens){
  const stats=await page.evaluate(async q=>{
   const {d,paint}=window.lab
   d.temporal=false;d.time=92.561
   await window.view(...q,'after',3,64,0,-1)
   const gl=d.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const old=d.reflect.bind(d)
   const read=()=>{
    const arr=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,arr)
    return arr
   }
   const base=d.camera.position.clone()
   d.mirrorFrame=-100
   paint()
   const row=[]
   for(const [ahead,side] of [[.648,0],[.184,.257]]){
    const a=q[3]*Math.PI/180
    d.camera.position.copy(base)
    d.mirrorFrame=-100;paint()
    d.camera.position.x+=Math.sin(a)*ahead+Math.cos(a)*side
    d.camera.position.z-=Math.cos(a)*ahead-Math.sin(a)*side
    d.reflect=()=>d.u.mirrorDrift.value.set(0,0,0,0)
    paint()
    const reference=read()
    d.mirrorFrame=d.count
    d.reflect=old
    paint()
    if(d.u.mirrorDrift.value.w<.5)throw Error('Motion compensation was disabled')
    const reused=read()
    d.mirrorFrame=-100;paint()
    if(d.u.mirrorDrift.value.w>.5)throw Error('Mirror not refreshed')
    const truth=read()
    const error=pixels=>{
     let total=0,n=0,count=0
     for(let j=0;j<w*h*.55;j++){
      const i=j*4
      let d=0
      for(let k=i;k<i+3;k++)d+=Math.abs(pixels[k]-truth[k])
      total+=d
      if(d>24)n++
      count++
     }
     return [total,n,count]
    }
    row.push([error(reference),error(reused)])
   }
   d.camera.position.copy(base)
   return row
  },point)
  for(const [r,q] of stats){before+=r[0];after+=q[0];count+=r[2]}
  console.log('FRAME',point[0],JSON.stringify(stats))
 }
 console.log('DISTORTION',JSON.stringify({before,after,pixels:count,relative:+(after/before).toFixed(4)}))
 assert.ok(after<before*.94)
},1248,702,label)

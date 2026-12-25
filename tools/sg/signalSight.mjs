import {run} from './harness.mjs'
import assert from 'node:assert/strict'

const folder=process.argv[2]||'signal-sight'
// Coordinates of the optical centres in road space, not screenshot pixels.
// Sample the final canvas to catch UV, aspect, colour and mounting errors.
const fixtures=[
 {x:-243.14,z:630.535,y:3.763,dir:-148.186,offset:0},
 {x:-259.199,z:615.216,y:3.72,dir:-58.186,offset:23},
 {x:-363.869,z:800.929,y:5.892,dir:-148.186,offset:0,step:.5},
 {x:-243.254,z:630.051,y:2.578,dir:-58.186,offset:0,walk:true},
 {x:-258.716,z:615.101,y:2.535,dir:31.814,offset:23,walk:true},
 {x:-242.153,z:628.216,y:.341,dir:-58.186,offset:0,curb:true}
]
await run('tools/sg/clapper.ts',async page=>{
 await page.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:120000})
 for(const fixture of fixtures){
  const readings=await page.evaluate(async b=>{
   const {T,a,d,paint}=window.lab
   d.temporal=false
   const dist=b.walk?1.802:b.curb?1.95:3.72,angle=b.dir*Math.PI/180
   const X=b.x+Math.sin(angle)*dist,Z=b.z-Math.cos(angle)*dist
   const Y=b.y+a.height.y(b.x,b.z),lift=b.curb?1.62:-.23
   await window.view(X,Z,Y+lift-a.height.y(X,Z),b.dir+180,-Math.atan2(lift,dist)*180/Math.PI,17.21,'after',3,42,0,-1)
   const gl=d.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const sample=(dy,r,s=r)=>{
    const v=new T.Vector3(b.x,Y+dy,b.z).project(d.camera)
    const px=(w*(v.x+1)*.5-r)|0,py=(h*(v.y+1)*.5-s)|0
    const buf=new Uint8Array(16*r*s)
    gl.readPixels(px,py,2*r,2*s,gl.RGBA,gl.UNSIGNED_BYTE,buf)
    const mean=[0,0,0]
    let jade=0,ruby=0
    for(let i=0;i<buf.length;i+=4){
     for(let k=0;k<3;k++)mean[k]+=buf[i+k]/(4*r*s)
     if(buf[i]-buf[i+1]>85)ruby++
     if(buf[i+1]-buf[i]>85)jade++
    }
    return {rgb:mean.map(Math.round),jade,ruby}
   }
   const result=[]
   for(const t of [0,18.91,19.07,21.39,21.5,22.15,22.21,28.85,33.64,38.75,44.85,44.97,45.97]){
    d.time=(t+46-b.offset)%46
    paint()
    const pick=b.walk?[sample(0,Math.round(h*.151),Math.round(h*.246))]:b.curb?[sample(0,3)]:[0,1,2].map(k=>sample((k-1)*(b.step||.467),6))
    result.push({t,pick})
   }
   return result
  },fixture)
  console.log('READ',fixture.x,JSON.stringify(readings.map(({t,pick})=>[t,...pick.map(u=>fixture.walk?[u.jade,u.ruby]:u.rgb)])))
  for(const {t,pick} of readings){
   const label=fixture.x+' @ '+t,walk=t>=22.18&&t<44.928
   if(fixture.walk){
    const {jade,ruby}=pick[0]
    assert.ok(walk?jade>60&&jade>ruby:ruby>60&&ruby>jade,label)
   }else if(fixture.curb){
    const [r,g]=pick[0].rgb
    assert.ok(walk?g-r>30:r-g>30,label)
   }else{
    const i=t<19?0:t<21.45?1:2
    const [r,g,blue]=pick[i].rgb
    assert.ok(i===0?g-r>38:i===1?r-blue>32&&g-blue>23:r-g>36,label)
    for(let k=0;k<3;k++)if(k!==i){
     assert.ok(Math.max(...pick[k].rgb)<Math.max(r,g)-47,label+' inactive lens '+k)
    }
   }
  }
 }
 console.log('PASS',fixtures.length,'fixtures x 13 phases')
},1280,720,folder)

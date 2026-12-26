import assert from 'node:assert/strict'
import {run} from './harness.mjs'

const label=process.argv[2]||'cabins'
await run('tools/sg/roadTest.ts',async(p,shot)=>{
 await p.waitForFunction(()=>window.loaded,undefined,{timeout:120000})
 for(const id of [5,4,6,2,1,7,12]){
  const dry=await p.evaluate(async id=>{
   const {i,v,d,shoot,sky}=lab
   i.active=(id+1)%4;sky(15.83,'clear')
   i.applyCar(id)
   i.follow.set(i.p.yaw,3);i.follow.change(2)
   d.invalidate()
   await shoot(17)
   const car=v.cast.driver,console=d.rearView
   const canvas=console.canvas,plate=canvas.canvas
   const panel=()=>canvas.getImageData(512,0,512,306).data
   const start=panel()
   console.read({speed:26,steering:.76,brake:.8})
   const moving=panel()
   const changed=start.reduce((n,x,j)=>n+(Math.abs(moving[j]-x)>5),0)
   console.read({speed:0,steering:0})
   return {model:car.id,width:plate.width,changed,hidden:!car.glass.visible,panels:console.panels.length}
  },id)
  console.log('Driver',id,dry)
  assert.equal(dry.model,id)
  assert.ok(dry.hidden)
  if(id!==12){
   assert.equal(dry.panels,5)
   assert.ok(dry.changed>2200)
  }
  await shot('dash'+id)
  const wet=await p.evaluate(async()=>{
   const {v,shoot,sky}=lab
   const car=v.cast.driver,blade=car.wipers.mesh.geometry.getAttribute('position')
   const now=()=>[blade.version,...car.paintwork.washer.toArray(),car.glass.visible]
   sky(17.19,'storm')
   await shoot(17)
   const a=now()
   await shoot(13)
   return [a,now()]
  })
  console.log('Storm',id,wet)
  const [a,b]=wet
  assert.ok(b[0]>a[0]&&Math.abs(b[1]-a[1])>.005&&b[2]===1&&b[4]>.02&&b[5])
  if([1,5,7,12].includes(id))await shot('wipe'+id)
 }
},1536,864,label)

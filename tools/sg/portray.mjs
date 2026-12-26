import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {inspection} from './inspect.mjs'

// Four changes of scene through the normal save path. Check the actual
// rendered face in backlight, open shade, sunset and shop lighting.
const route=[
 [1,'street',11.23,'hami'],
 [0,'merlion',7.21,'lan'],
 [2,'sentosa',17.95,'mia'],
 [3,'street',20.15,'shen'],
]
const name=process.argv[2]||'portraits'
await inspection(name,async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:130000})
 await page.evaluate(()=>{
  if(!er.ready)throw Error(document.getElementById('fault').textContent)
  er.g.level=2;er.g.clock='hold';er.g.hour=12;er.g.weather='clear';er.g.resolution=1
  er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 for(const [id,stop,hour,tag] of route){
  await page.keyboard.press('Digit'+(id+1))
  const data=await page.evaluate(async([stop,hour])=>{
   const {i,r,book}=er
   const saved=book.run.actor
   await er.go(er.map.pins.find(s=>s.id===stop))
   if(!er.playing||i.p.mode!=='foot')throw Error('Invalid arrival at '+stop)
   er.busy=true
   try{
    const d=r.d,a=r.v.cast.actor()
    i.clock=.241
    i.sky.setTime('hold',hour);i.sky.weather='after';i.sky.step(i.p,0,Date.now(),true)
    i.p.yaw+=Math.PI+.081;i.follow.set(i.p.yaw)
    r.v.cast.portrait=1
    const yaw=i.p.yaw+Math.PI-.262,arm=1.18
    const pose={x:i.p.x-Math.sin(yaw)*arm+.045*Math.cos(yaw),y:i.p.y+1.611*a.scale,
     z:i.p.z+Math.cos(yaw)*arm+.045*Math.sin(yaw),yaw,pitch:Math.atan2(-.074*a.scale,arm),roll:0,fov:27}
    d.invalidate()
    for(let h=0;h<10;h++)r.v.render(1/60,{pose})
    const c=document.createElement('canvas')
    c.width=d.canvas.width;c.height=d.canvas.height
    const g=c.getContext('2d',{willReadFrequently:true})
    g.drawImage(d.canvas,0,0)
    const cheek=(u,v,z)=>{
     const q=d.camera.position.clone().set(u,v,z)
     a.face.group.localToWorld(q).project(d.camera)
     const x=Math.round((1+q.x)*c.width/2),y=Math.round((1-q.y)*c.height/2)
     const patch=g.getImageData(x-5,y-5,11,11).data
     let sum=0
     for(let k=0;k<patch.length;k+=4)sum+=(patch[k]+patch[k+1]*2+patch[k+2])*.25
     return Math.round(sum/121)
    }
    return {saved,selected:i.active,shown:a.id,visible:a.face.group.visible,
      tones:[cheek(-.029,.087,-.093),cheek(.029,.087,-.093),cheek(0,.091,-.113)],
      frame:c.toDataURL('image/png').split(',')[1]}
   }finally{
    r.v.cast.portrait=0;r.d.invalidate();er.busy=false
   }
  },[stop,hour])
  const {frame,...sample}=data
  console.log(tag,stop,JSON.stringify(sample))
  await writeFile('output/sg2070/'+name+'/'+tag+'.png',Buffer.from(frame,'base64'))
  assert.equal(sample.saved,id)
  assert.equal(sample.selected,id)
  assert.equal(sample.shown,id)
  assert.ok(sample.visible)
  assert.ok(sample.tones.every(t=>t>=32&&t<=244),tag+' lost complexion in street light')
 }
},{w:1280,h:720})

// Cast print photographed with the game's own models, clothing and streets.
// The session is a detached inspection. The poses never touch a player's save.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inspection} from '../inspect.mjs'
const label=process.argv[2]||'crew'
const roll=process.argv.slice(3)
const proof=roll.includes('--proof')
assert.match(label,/^[a-zA-Z0-9_-]+$/)
const base={location:'street',angle:9,height:1.12,aim:1.214,dist:3.3,fov:32,hour:18.82,weather:'after',vehicles:true}
const poses={
 street:{...base,angle:11,hour:19.43,dist:4.78,height:.903,aim:1.052,blur:.183,wide:true},
 team:{...base,location:'cover',angle:37,hour:19.39,dist:3.66,height:1.17,aim:1.31,fov:26.3,blur:.42},
 sands:{...base,location:'sands',vehicles:false,angle:91,hour:7.164,dist:4.59,height:.663,aim:1.039,blur:.13}
}
const ids=roll.filter(key=>!key.startsWith('--'))
if(!ids.length)ids.push(...Object.keys(poses))
const W=proof?1152:3840,H=proof?648:2160
await inspection(label,async (page,shot,baseURL)=>{
 page.setDefaultTimeout(150000)
 await page.goto(baseURL+'?look=street')
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden)
 await page.evaluate(()=>{
  if(!er.ready)throw Error('Missing game state')
  er.busy=true
  Object.assign(er.g,{weather:'after',level:3,clock:'hold',resolution:1,taa:true})
  er.r.apply(true,false,true)
  er.i.trafficScale=0
 })
 let last='',serial=0
 for(const key of ids){
  const pose=poses[key]
  assert.ok(pose,key)
  if(pose.location!==last){
   await page.evaluate(async location=>{
    if(location==='cover'){
     await er.r.v.arrive({x:-429.35,z:923.924},()=>{})
     er.r.returnTitle()
    }else{
     er.busy=false
     await er.go(er.map.pins.find(v=>v.id===location))
     er.busy=true
    }
   },pose.location)
   last=pose.location
  }
  const name='crew-'+key+'.png'
  const [item,info]=await Promise.all([page.waitForEvent('download'),page.evaluate(async({pose,name,W,H,serial,proof})=>{
   const {i,r}=er,{d,v}=r,{cast}=v,{p,sky}=i
   const {sin,cos,atan2,PI}=Math,rad=PI/180
   if(p.mode!=='foot'||er.crashed)throw Error('Missing standing pose: '+pose.location)
   const a=pose.angle*rad,dist=pose.dist
   const at=(side,forward)=>{
    const x=p.x+forward*sin(a)+side*cos(a)
    const z=p.z-forward*cos(a)+side*sin(a)
    return {x,z,y:i.pavement.at(x,z,p.y)}
   }
   i.active=0;i.parked.length=0;i.traffic.clear()
   sky.setTime('hold',pose.hour)
   sky.weather=pose.weather;sky.step(p,0,Date.now(),true)
   d.glassWet=0
   d.resize(3,1,W,H,true);d.temporal=true;d.invalidate()
   d.focus.aperture=pose.blur||0;d.focus.focal=dist+.013
   const vehicle=(id,model,paintCode,x,z,yaw)=>i.parked.push({
    id:id+10*serial+931000,mode:'car',...at(x,z),yaw:a+yaw*rad,model,color:0,durability:100,power:0,boost:100,paintCode,runningLights:.82
   })
   if(pose.vehicles){
    vehicle(1,3,0xef1237,pose.wide?-1.933:-1.392,pose.wide?2.031:1.97,pose.wide?-143:-133)
    vehicle(2,9,0xdaff16,pose.wide?2.068:1.735,pose.wide?.521:.967,pose.wide?139:121)
   }
   const crew=[
    [3,-1.087,.142,.546,.787,.23],
    [0,-.302,-.308,.308,.88,.354],
    [2,.413,-.046,-.332,.741,.186],
    [1,1.102,.205,-.474,.882,.067]
   ]
   const actors=crew.map(([id,x,z,bias,amount,t])=>{
    const actor=cast.actor(id),pivot=at(x,z),face=atan2(x,dist+z)
    if(actor.group.parent!==d.scene)d.scene.add(actor.group)
    return {actor,pivot,angle:a+PI+face+bias,action:{
     street:true,clock:t,phase:0,speed:0,portrait:amount,
     look:amount*.57+.077*sin(t*1.4)-bias+[.035,-.061,-.051,.062][id],pitch:.62*atan2(pose.height-1.64*actor.scale,dist+z)
    }}
   })
   const act=()=>{
    for(const {actor,pivot,angle,action} of actors){
     const s=actor.group
     s.visible=actor.face.group.visible=true
     s.scale.setScalar(actor.scale)
     s.position.set(pivot.x,pivot.y,pivot.z);s.rotation.set(0,-angle,0,'YXZ')
     actor.pose(action)
     actor.contact(v.spots,pivot.y)
    }
   }
   const camera={...at(0,-dist),y:p.y+pose.height,yaw:a,pitch:atan2(pose.aim-pose.height,dist),fov:pose.fov,roll:0}
   for(let j=0;j<(proof?8:18);j++){
    if(j%3===2)await new Promise(done=>requestAnimationFrame(done))
    v.render(0,{pose:camera,hide:'remove',act,freeze:true})
   }
   const blob=await new Promise(done=>d.canvas.toBlob(done,'image/png'))
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob);link.download=name;link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   const result={size:blob.size,tri:d.stats.tris,
    eyes:actors.map(a=>a.actor.face.skin.expression.x),lost:d.r.getContext().isContextLost()}
   v.resize(3,1);d.invalidate()
   return result
  },{pose,name,W,H,serial:++serial,proof})])
  const output='output/sg2070/'+label+'/'+name
  await item.saveAs(output);await item.delete()
  const file=await readFile(output)
  console.log(name,JSON.stringify(info))
  assert.ok(!info.lost&&file.length===info.size)
  assert.ok(info.eyes.every(v=>v<.02),'blink')
  assert.equal(file.readUInt32BE(16),W)
  assert.equal(file.readUInt32BE(20),H)
 }
},{w:1280,h:720})

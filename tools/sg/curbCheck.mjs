import {inspection} from './inspect.mjs'
import assert from 'node:assert/strict'
const stops=[
 ['robinson',-409,887],['chinatown',-818,503],['gelam',863,-1706],['haji',740,-1696],
 ['india',-115,-2129],['katong',5381,-2591],['quay',-448,-138],
 ['hdb',-330,-6007],['orchard',-2217,-2092],['campus',-7301,-1194],
 ['west',-12800,-5052],['east',10401,-5211]
]
await inspection(process.argv[2]||'kerbs',async (page,shot,base)=>{
 await page.goto(base)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await page.evaluate(()=>er.ready))
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing||er.crashed)
 const run=([id,xx,zz])=>page.evaluate(async([id,xx,zz])=>{
  const initial=id==='start'
  if(!initial){
   await er.go({x:xx,z:zz,id:'local',mode:'car',onLane:true,title:id,en:id,group:'实测'})
   if(!er.playing||Math.hypot(er.point.x-xx,er.point.z-zz)>111)throw Error('Missed test site '+id)
  }
  const i=er.i,f=i.pavement,a=i.r.a,p=i.p
  const pool=new Set()
  const scan=initial?91:44
  for(let x=-scan;x<=scan;x+=13)for(let z=-scan;z<=scan;z+=13)for(let s of a.cell(p.x+x,p.z+z).streets)if(s.kind<5&&!(s.flags&112))pool.add(s)
  const result=[]
  const t=new p.constructor(i.access,p.pose())
  const cmd={gas:.56,steer:0,strafe:0,lift:0,brake:false,boost:false,jump:false,view:0}
  for(const road of pool){
   const q=road.points
   for(let j=0;j<q.length-2;j+=2){
    const dx=q[j+2]-q[j],dz=q[j+3]-q[j+1],len=Math.hypot(dx,dz)
    if(len<1)continue
    for(let l=.63;l<len;l+=initial?1.677:1.221)for(const side of [-1,1]){
     const ux=dz/len*side,uz=-dx/len*side
     const x=q[j]+dx*l/len+ux*(road.width*.5+4.882),z=q[j+1]+dz*l/len+uz*(road.width*.5+4.882)
     if(Math.hypot(x-p.x,z-p.z)>scan)continue
     const y=a.height.y(x,z)
     const yaw=Math.atan2(-ux,uz)
     if(Math.abs(f.at(x,z,y)-y)>.04)continue
     const base=initial?y:a.height.y(x-ux*4.337,z-uz*4.337)
     const peak=f.at(x-ux*4.337,z-uz*4.337,base,.43)-base
     if(initial?!(peak>.208&&peak<.33):!(peak>.14&&peak<.341))continue
     for(const model of [0,9]){
      let block=false,low=0
      t.model=model
      const {half,width:w}=t.body()
      const width=w+.021
      // Check the swept approach for tall obstacles only. Keep the
      // original low cylinder test to identify the actual kerb face.
      for(let d=width*.81-half;d<=6.41+half;d+=.311){
       const tx=x-ux*d,tz=z-uz*d,ty=a.height.y(tx,tz)
       if(i.mesh.bump(tx,ty,tz,width,.33,1.5,false).push>.0001){block=true;break}
       low=Math.max(low,i.mesh.bump(tx,ty,tz,width,.254,1.5,false).push)
      }
      if(block)continue
      for(const dir of initial?[1]:[1,-1]){
       t.place({x,y,z,yaw:yaw+(dir<0?Math.PI:0)})
       cmd.gas=initial?.56:.677*dir
       let far=-Infinity
       for(let k=0;k<(initial?113:186);k++){
        t.travel(cmd,0,1/60)
        far=Math.max(far,(x-t.x)*ux+(z-t.z)*uz)
        if(far>6.18)break
       }
       result.push({dir,model,x,z,y,yaw,road:road.name||road.index,low:+low.toFixed(3),peak:+peak.toFixed(3),far:+far.toFixed(3)})
      }
     }
    }
   }
  }
  return result
 },[id,xx,zz])
 const raw=await run(['start',0,0])
 for(const m of [0,9]){
  const caught=raw.filter(v=>v.model===m&&v.far<6.1)
  console.log('Sample',m,raw.filter(v=>v.model===m).length,caught.length)
  console.log('Route',raw.filter(v=>v.model===m).map(v=>[v.x,v.z].map(x=>x.toFixed(2)).join(',')).join(' / '))
  const actual=raw.filter(v=>v.model===m&&v.low>.2)
  console.log('Old collision volume met a curb in',actual.length,'cases')
  assert.ok(actual.length>=(m?10:4),'need real curb samples')
  assert.deepEqual(caught,[],'could not return to street')
 }
 // Only test against real loaded meshes. At each district subtract the
 // terrain directly below the kerb so grades don't become false steps.
 let total=0
 const directions=new Set()
 for(const entry of stops){
  const list=await run(entry)
  console.log('Street',entry[0],list.length,'old contacts',list.filter(t=>t.low>.2).length)
  assert.ok(list.length>=4,'insufficient samples in '+entry[0])
  assert.deepEqual(list.filter(t=>t.far<6.1),[],'blocked in '+entry[0])
  for(const t of list)directions.add([t.model,t.dir].join('/'))
  total+=list.length
 }
 assert.equal(directions.size,4)
 assert.ok(total>=3000)
 console.log('Curb crossings',total,'in',stops.length,'districts')
},{w:1100,h:620})

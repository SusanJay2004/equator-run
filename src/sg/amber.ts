import * as T from 'three'
import {Batch,S} from '../geometry'
import {PinMachine,machineSpot} from '../pinMachine'
import {RNG} from '../math'
import {garden} from './trees'
import {F} from './fabric'
import {amber,amPose} from '../amberPlan'
import {amberInk,board} from '../amberInk'
import {amberLife} from '../amberLife'
import {buildHall} from '../amberHall'
import {buildTerraces} from '../amberTower'
import {AmberDrive} from '../amberDrive'
import {FINE} from '../layers'
import {detailTexture,resource} from './media'
import type {Monuments,Studio} from './atelier'
import {L,value} from './optics'
import {golden,toBeach,toMile} from './goldenMile'
import {interiors} from './interiors'
import type {Walker} from './parade'

const {x,z,angle,scale,height}=golden
const matrix=new T.Matrix4().makeRotationY(-angle).scale(new T.Vector3(scale,height,scale)).setPosition(x,0,z)
 .multiply(new T.Matrix4().makeTranslation(-amber.x,0,-amber.z))

export function mileMesh(b:Batch){
 return b.geometry(true).applyMatrix4(matrix)
}
function arcadeInk(ratio:number){
 const strip=document.createElement('canvas')
 strip.width=4096*ratio;strip.height=1792*ratio
 const g=strip.getContext('2d')!
 g.scale(ratio,ratio)
 g.translate(0,-2816)
 amberInk(g)
 return detailTexture(new T.CanvasTexture(strip),false)
}
function pigment(q:Studio){
 let ratio=q.d.quality<2?.5:1
 let labels=arcadeInk(ratio)
 const arcade=new T.TextureLoader().load(resource('amber-arcade.webp'),t=>{detailTexture(t,false);q.d.invalidate()})
 const m=q.f.make(q.f.standard.fragmentShader,{AMBER_MILE:1})
 m.uniforms={...q.d.u,words:value(labels),windows:value(arcade),murals:q.d.u.windows}
 // A resolution change should not reset the pinball machine or the
 // travellers. Refresh just the text texture when it comes into view.
 q.tick.push((_,p)=>{
  const next=q.d.quality<2?.5:1
  if(next===ratio||(p.x-x)**2+(p.z-z)**2>461**2)return
  labels.dispose()
  labels=arcadeInk(ratio=next)
  m.uniforms.words.value=labels
 })
 q.chunk.cleanup(()=>{labels.dispose();arcade.dispose();m.dispose()})
 return m
}
function interchange(q:Studio,m:T.Material){
 // On the sheltered edge of the podium there is room for the waiting
 // benches and the old ticket window. No tour buses across Beach Road.
 const b=new Batch(),r=new RNG(875211),brass=0xce9a55,jade=0x125353,black=0x111d25,red=0xe55736
 q.place(x,0,z,angle,()=>{
  const length=129.5*scale
  q.b.box(0,.055,-38.9*scale,length,.214,7.97,0xa29c93,F.slab)
  for(let j=-31;j<=31;j++)if(Math.abs(j)>5){
   const u=j*2*scale
   q.b.tile(u,.163,-42.4*scale,1.773,.298,0xdeb964,F.tiles)
   for(const v of [-1,0,1])q.b.box(u,.168,-42.4*scale+.082*v,1.717,.014,.042,0xfdda74,F.steel)
  }
  for(let j=-5;j<6;j++)q.light(10.2*j,3.39,-36.19,7.2,0xffdfa7,1.09)
  for(const u of [-58,-40,-17,13,32,54]){
   const xx=u*scale,v=-41.49*scale
   q.b.box(xx,.436,v,2.262,.587,.719,0xb1937c,F.slab)
   q.b.box(xx,.766,v,2.319,.098,.782,0xd5af80,F.brass)
   q.b.tile(xx,.82,v,2.072,.581,0x2f251b)
   for(let j=-1;j<=1;j++)garden(q.leaves,xx+.721*j,.796,v,.835,r,u<0?4:11)
  }
  for(const u of [-46,-28,21,38]){
   const xx=u*scale,z=-41.133*scale
   q.b.box(xx,.412,z,4.15,.167,.307,black,F.steel)
   for(const t of [-1,1])q.b.box(xx+t*1.563,.323,z,.209,.324,.52,black,F.steel)
   for(let i=-2;i<=2;i++){
    const x=xx+i*.77,c=i%2?0xed7f36:u<0?jade:red
    q.b.box(x,.56,z,.74,.149,.571,c,F.paint)
    q.b.box(x,.88,z-.26,.74,.573,.128,c,F.paint)
    q.b.box(x,1.146,z-.26,.726,.052,.12,brass,F.brass)
    if((i+u+100)%3===0)q.guest(x,.161,z+.02,Math.PI+.07*i,224787+u*57+i,.454)
   }
  }
 })
 b.place(amber.x,0,amber.z,0,()=>{
  for(const u of [-33,-15,17.54,34.3]){
   const v=-38.174
   b.box(u,3.795,v,.24,.822,3.545,black,S.enamel)
   for(const s of [-1,1]){
    b.box(u,4.653,v+s*1.24,.054,1.316,.057,brass,S.bronze)
    b.label(u+s*.124,3.819,v,3.421,.696,s*Math.PI*.5,board+(u>0?u>30?20:23:u< -30?15:16))
   }
   b.box(u,3.332,v,.213,.051,3.53,0xffedb2,S.neon)
  }
  b.place(15.86,.191,-39.02,Math.PI*.5,()=>{
   b.box(0,.55,0,3.357,1.1,.741,jade,S.enamel)
   b.box(0,1.056,-.122,3.48,.14,1.029,brass,S.bronze)
   b.box(0,.44,-.374,3.131,.458,.057,black,S.enamel)
   b.label(0,.427,-.407,2.32,.386,0,board+22)
   for(const j of [-1,1]){
    b.box(j*1.59,1.545,.188,.139,2.913,.231,brass,S.bronze)
    b.box(j*.852,1.371,-.336,.562,.427,.135,black,S.enamel)
    b.label(j*.852,1.371,-.411,.54,.294,0,board+(j>0?18:17))
   }
   b.box(0,2.911,.12,3.312,.632,.843,black,S.enamel)
   b.box(0,2.56,.12,3.15,.031,.827,0xffecb4,S.neon)
   b.label(0,2.916,-.308,3.173,.559,0,board+2)
  })
 })
 const g=mileMesh(b)
 q.chunk.add(new T.Mesh(g,m),L.solid,()=>g.dispose())
 if(q.d.pavement)q.chunk.cleanup(q.d.pavement.register(g))
 const p=toBeach(amPose(16.823,-38.94,0,-Math.PI*.5))
 q.guest(p.x,.16,p.z,p.yaw,676317,undefined,'clerk')
}
export function goldenMile(m:Monuments){
 m.omit(interiors.amber,true)
 let label:T.ShaderMaterial|undefined
 let owner:Studio|undefined
 m.site(x,z,1570,q=>{
  owner=q
  q.chunk.cleanup(()=>{label=undefined;owner=undefined})
  // Keep the silhouette in the skyline pass. The large canvas and the
  // 12 shop windows are allocated only when the canopy is approached.
  buildTerraces({attach(b,layer,range,_x,_z,role){
   const g=mileMesh(b)
   const actor=q.chunk.add(new T.Mesh(g,role==='leaf'?m.green:q.f.standard),role==='leaf'?L.garden:layer===FINE?L.small:L.solid,()=>g.dispose())
   if(!layer&&q.d.pavement)q.chunk.cleanup(q.d.pavement.register(g))
   q.tick.push((t,p)=>{
    const d=(p.x-x)**2+(p.z-z)**2
    actor.visible=d<(range||400)**2
    if(d<461**2&&role!=='leaf')actor.material=label??=pigment(q)
   })
  }})
 })
 m.site(x,z,288,q=>{
  const tint=label??=pigment(owner??q)
  interchange(q,tint)
  buildHall({attach(b,l){
   const g=mileMesh(b)
   const mesh=q.chunk.add(new T.Mesh(g,tint),l===FINE?L.small:L.solid,()=>g.dispose())
   if(l!==FINE&&q.d.pavement)q.chunk.cleanup(q.d.pavement.register(g))
   if(l===FINE)q.tick.push((_,p)=>{mesh.visible=(p.x-x)**2+(p.z-z)**2<151**2})
  }})
  const scene=q.chunk.add(new T.Group(),L.solid)
  scene.matrix.copy(matrix);scene.matrixAutoUpdate=false
  const cabinet=new T.Group(),spot={...machineSpot,x:machineSpot.x+.53,z:machineSpot.z+1.382}
  cabinet.name='ArcadeMachine'
  scene.add(cabinet)
  const ph=toBeach(spot)
  q.b.place(ph.x,ph.y,ph.z,angle,()=>q.b.box(0,.623,0,.739,.551,1.263,0x371b26,F.rubber))
  const camera=new T.PerspectiveCamera()
  camera.position.set(spot.x,spot.y,spot.z)
  const view={scene:cabinet,camera,model:(b:Batch)=>new T.Mesh(b.geometry(true),tint)}
  const machine=m.machine=new PinMachine(view,spot)
  q.tick.push((t,p)=>{
   cabinet.visible=(p.x-ph.x)**2+(p.z-ph.z)**2<57**2
   if(cabinet.visible&&!m.concentrating)machine.step(view,undefined,t)
  })
  q.chunk.cleanup(()=>{
   machine.dispose()
   m.machine=undefined
   cabinet.traverse(n=>{
    if(n instanceof T.Mesh){
     n.geometry.dispose()
     if(n.material!==tint)n.material.dispose()
    }
   })
  })
  const drive=new AmberDrive({scene,copies:(g,count)=>{
   const mesh=new T.InstancedMesh(g,tint,count)
   q.chunk.cleanup(()=>{g.dispose();mesh.dispose()})
   return mesh
  }})
  const guests:Walker[]=[]
  m.hosts.add(guests)
  q.chunk.cleanup(()=>m.hosts.delete(guests))
  q.tick.push((time,p)=>{
   const eye=toMile(p.x,p.z)
   drive.update(eye,time,m.hour)
   guests.length=0
   amberLife(eye,time,m.hour,w=>{
    const a=toBeach(w)
    if((p.x-a.x)**2+(p.z-a.z)**2>73**2)return
    guests.push({...a,seed:w.seed,phase:w.step*3,look:0,speed:w.speed*scale,phone:w.activity==='call'||w.activity==='text',
     role:w.crew?'clerk':undefined,seat:w.sit?w.sit*height:undefined})
   })
  })
  for(const u of [-52,-33,-13,13,33,52])for(const s of [-1,1])for(const level of [0,1,2]){
   const p=toBeach(amPose(u,16*s,level))
   q.light(p.x,p.y+4.3,p.z,9.4,level===0?0xffcb92:level===1?0xffddaa:0xcbeaff,.734)
  }
 })
}

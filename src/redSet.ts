import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,floor,lerp,max,min,offset,sin,smooth,TAU} from './math'
import {newsprint,tearPage,width,height} from './paperDrop'
import {likeness,skin} from './featureCast'
import {reelTin} from './jadeSet'
import {cueSheet} from './marquee'
import {studioTrack} from './studioRoad'
import {letters} from './rivoliHall'
import type {Beat} from './marquee'
import type {RoomDisplay as Display} from './sg/venues/build'
import {readFrame,type Matinee,type LocationShoot} from './matinee'
import type {Chassis as Driver} from './matinee'
import {softMist} from './softMist'

const cream=0xffedcc,gold=0xffae29,verm=0xd81815,ink=0x242033,green=0x185758
const axis=new T.Object3D(),tip=new T.Vector3()
const street=()=>studioTrack(1)
function frame(){
 const b=new Batch()
 for(const sign of [-1,1]){
  const x=sign*(width*.5+.053)
  b.box(x,.214,0,.228,.481,.311,ink,S.rubber)
  b.cyl(x,height*.5+.115,0,.047,height+.43,0x74747a,S.chrome,9)
  b.box(x,.226+height*.5,.091,.041,height,.037,cream,S.lamp)
  b.cyl(x,height+.391,0,.156,.338,verm,S.neon,9)
  for(let i=0;i<=14;i++){
   b.box(x+sign*.073,.532+i*.517,.027,.082,.386,.097,i%2?gold:cream,S.neon)
  }
 }
 b.box(0,height+.311,0,width+.491,.436,.123,ink,S.paint)
 b.place(0,height+.31,.075,Math.PI,()=>letters(b,'RIVOLI',0,0,0,.279,gold))
 return b
}
const posts=[-8.563,-8.323,-3.718,-8.243]
function assistant(d:Display,id:number){
 const v=new T.Group(),b=new Batch(),arm=new Batch()
 const face=(['director','trumpet','piano','fei'] as const)[id]
 const skinTone=skin[face],coat=[0xe7d8a6,green,verm,0x48449b][id]
 // A launch stand stands behind the left kerb. The runner leans over
 // the box with an outstretched arm and winds up for the hand-off.
 b.box(-.064,.346,.125,.97,.692,.698,green,S.paint)
 b.box(-.064,.653,.125,1.067,.124,.771,gold,S.chrome)
 b.box(-.064,.344,.482,.737,.459,.011,ink,S.rubber)
 b.place(-.064,.364,.49,Math.PI,()=>letters(b,'FILM',0,0,0,.147,cream))
 for(const k of [-1,1]){
  const hip:V=[.034+k*.109,1.556,.076],knee:V=[.096+k*.171,1.188,.156],foot:V=[k*.216,.751,.096]
  b.tube(hip,knee,.123,ink,S.cloth,10,.101)
  b.tube(knee,foot,.099,ink,S.cloth,10,.081)
  b.oval(...knee,.112,.107,.111,ink,S.cloth,9,5)
  b.oval(...foot,.096,.079,.181,cream,S.rubber,10,6)
 }
 b.oval(.071,1.743,.074,.229,.312,.146,coat,S.cloth,16,11)
 b.cyl(.091,2.022,.093,.057,.198,skinTone,S.skin,11)
 for(const s of [-1,1]){
  b.beam([.085+s*.184,1.999,.133],[.093+s*.024,1.754,.218],.032,cream,S.cloth)
  b.oval(.08+s*.194,1.951,.092,.087,.097,.111,coat,S.cloth,12,6)
 }
 b.tube([-.117,1.954,.091],[-.227,1.684,.103],.081,coat,S.cloth,10,.066)
 b.tube([-.227,1.684,.103],[-.097,1.572,.155],.061,skinTone,S.skin,10,.042)
 b.oval(-.095,1.572,.167,.07,.064,.05,skinTone,S.skin)
 b.cyl(-.51,1.823,-.214,.042,3.736,cream,S.paint,9)
 b.box(-.506,3.073,-.214,.828,.877,.09,ink,S.paint)
 b.ring([-.505,3.081,-.152],.319,.041,0xffae22,S.neon,27,true)
 for(let i=0;i<5;i++){
  const a=TAU*i/5
  b.oval(-.505+.168*cos(a),3.081+.168*sin(a),-.132,.079,.079,.021,cream,S.neon,7,4)
 }
 arm.tube([0,0,0],[.293,.116,.047],.083,coat,S.cloth,11,.061)
 arm.tube([.284,.117,.047],[.536,.217,.098],.068,skinTone,S.skin,11,.036)
 arm.oval(.572,.229,.101,.091,.047,.062,skinTone,S.skin,12,6)
 const hand=arm.mesh(d.mat,true),head=new T.Mesh(likeness(face),d.mat)
 hand.position.set(.27,1.961,.091)
 head.position.set(.093,2.064,.099);head.rotation.y=-2.773
 v.add(b.mesh(d.mat,true),head,hand)
 return {v,hand,head}
}
// A pair of mint racing lines sinks into the pavement on either side
// of the mark. Both ribbons use the same camber and turn as the driver.
function raceTape(cue:Beat,s=street()){
 const b=new Batch()
 const p=(dt:number,dx:number,h=.058):V=>{
  const m=s.at(cue.t+dt,cue.lane),q=offset(m,m.yaw,0,dx)
  return [q.x,m.y+h,q.z]
 }
 const bend=cue.cue==='drift',wide=cue.cue==='paper'
 const duration=bend?2.453:1.316
 const last=bend?.721:wide?.346:.289
 for(const sign of [-1,1]){
  const x=sign*(bend?1.036:1.246)
  for(let j=0;j<36;j++){
   const a=last-(1-j/36)*duration,e=a+duration/36
   if(!bend&&j%2===1)continue
   b.quad(p(a,x),p(a,x+.097*sign),p(e,x+.097*sign),p(e,x),bend?0xff5e18:gold,S.neon)
  }
 }
 for(let j=0;j<4;j++){
  const z=-.479+j*.159
  for(const k of [-1,1])b.beam(p(z-.035,k*.87,.071),p(z+.004,0,.073),.102,j===3?0xff4f17:0xffb52c,S.neon,.032)
 }
 return b
}
function turnMarkers(cue:Beat,s=street()){
 const b=new Batch(),dir=Math.sign(cue.lane)
 for(let k=-2;k<=2;k++){
  const m=s.at(cue.t+k*.468),h=offset(m,m.yaw,0,-(m.width+1.89)*dir)
  b.place(h.x,m.y,h.z,m.yaw-dir*.527+Math.PI,()=>{
   b.cyl(0,.792,0,.063,1.617,0x717981,S.chrome,8)
   b.box(0,.141,0,.362,.294,.348,ink,S.rubber)
   b.box(0,1.589,0,1.116,1.103,.109,ink,S.rubber)
   for(const j of [-1,1]){
    b.beam([dir*.279,1.59+j*.393,-.115],[dir*-.252,1.59,-.115],.18,j>0?gold:0xff6e18,S.neon)
    b.box(j*.509,1.586,-.061,.027,.988,.017,cream,S.lamp)
   }
  })
 }
 return b
}

const passTime=.422
export class RedSet{
 root=new T.Group()
 pages:{id:number;page:T.Mesh;gate:T.Group;last:number}[]=[]
 players:ReturnType<typeof assistant>[]=[]
 reels:T.Mesh[]=[]
 corners:{q:Beat;mesh:T.Mesh}[]=[]
 track:T.Mesh[]=[]
 dust=softMist(121,true)
 constructor(d:Display,location?:LocationShoot,prints?:T.ShaderMaterial){
  const path=location?.strip??street()
  const border=frame().mesh(d.mat,true)
  const box=reelTin(1.283).mesh(d.mat,true)
  for(const q of location?.shots??cueSheet(1)){
   const m=path.at(q.t)
   const paint=raceTape(q,path).mesh(d.mat,true)
   this.track.push(paint)
   this.root.add(paint)
   if(q.cue==='drift'){
    const mesh=turnMarkers(q,path).mesh(d.mat,true)
    this.corners.push({mesh,q})
    this.root.add(mesh)
   }else if(q.cue==='paper'){
    const gate=new T.Group()
    const page=newsprint([1,0,2,1][this.pages.length]).mesh(prints??d.mat)
    const mark=path.at(q.t+passTime,q.lane)
    gate.position.set(mark.x,mark.y,mark.z)
    gate.rotation.set(0,-mark.yaw,0)
    page.frustumCulled=false
    gate.add(border.clone(),page);this.root.add(gate)
    this.pages.push({id:q.n,page,gate,last:0})
   }else{
    const i=this.players.length
    const model=assistant(d,i),tin=box.clone()
    const pos=offset(m,m.yaw,0,location?-3.102:posts[i])
    model.v.position.set(pos.x,m.y+(i===2?.12:0),pos.z)
    model.v.rotation.y=-m.yaw
    this.root.add(model.v,tin);this.players.push(model);this.reels.push(tin)
   }
  }
  this.root.add(this.dust);d.scene.add(this.root)
 }
 private plume(f:Matinee){
  const t=f.elapsed,o=this.dust
  o.count=0
  const event=f.span()
  if(event?.cue==='drift'&&(f.press>.1||f.event(event.n))){
   for(let j=0;j<121;j++){
    const u=(t*.871+j*.61803398875)%1
    const time=t-u*1.372
    if(time<event.t-1.07||time>event.t+.289)continue
    const m=f.strip!.at(time,f.bias)
    const p=offset(m,m.yaw,-1.609,(j%2?1:-1)*(.817+.322*sin(j*54.95)))
    axis.position.set(p.x,m.y+.111+u*(1.071+.681*sin(j*12.379)),p.z)
    axis.scale.setScalar((.358+u*2.362)*(1-u)*1.939)
    axis.updateMatrix();o.setMatrixAt(o.count++,axis.matrix)
   }
  }
  o.visible=!!o.count;o.instanceMatrix.needsUpdate=true
 }
 show(f:Matinee,p:Driver){
  const t=f.elapsed
  this.plume(f)
  for(const {q,mesh} of this.corners)mesh.visible=abs(t-q.t)<8.523
  this.track.forEach((m,i)=>m.visible=!f.replay&&abs(f.script[i].t-t)<6.349)
  for(const o of this.pages){
   const q=f.script[o.id],a=t-q.t
   o.gate.visible=a>-11.161&&a<3.967
   if(!o.gate.visible)continue
   const at=passTime-.058
   const age=clamp(a-at,0,2.74)
   const event=f.results[o.id]
   const frames=f.source?.frames||f.rushes
   const sample=age>0&&frames.length>1?readFrame(q.t+at,frames):undefined
   const impact=(sample?sample.bias-q.lane:0)*f.strip!.at(q.t+passTime).width
   const strike=abs(impact)<width*.5+1.058||!!event?.grade
   // The safety screen shreds even on an incomplete take if struck.
   o.page.visible=!strike||age<2.74
   const elapsed=strike?age:0
   if(o.page.visible&&elapsed!==o.last){
    o.last=elapsed
    tearPage(o.page,elapsed,clamp(impact,-2.665,2.665),!!event?.grade,sample?.rate)
   }
  }
  let index=0,got=0
  for(const q of f.script){
   if(q.cue!=='pass')continue
   const {v,hand,head}=this.players[index],tin=this.reels[index++]
   const a=t-q.t,act=f.results[q.n]
   const capture=act?.grade>0&&act.t<=t
   v.visible=abs(a)<7.92
   tin.visible=capture||v.visible
   if(!tin.visible)continue
   const stretch=smooth(-.41,.18,a)
   hand.rotation.z=.551*sin(3.142*stretch)-.261-.828*stretch
   head.rotation.y=-2.756+1.317*smooth(-.53,.283,a)
   v.updateMatrix();hand.updateMatrix()
   tin.position.set(.554,.398,.108).applyMatrix4(hand.matrix).applyMatrix4(v.matrix)
   tin.rotation.set(0,-p.yaw,.038,'YXZ')
   tin.scale.setScalar(1)
   if(capture){
    const u=clamp((t-act.t)/.539)
    const c=smooth(0,1,u)
    const x=-.557+.381*(got%2),z=.186+.393*floor(got/2)
    tip.set(x,.93,z)
    axis.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ')
    tip.applyQuaternion(axis.quaternion)
    tip.x+=p.x;tip.y+=p.y;tip.z+=p.z
    const wind=clamp((p.x-tin.position.x)*sin(p.yaw)-(p.z-tin.position.z)*cos(p.yaw)-2.911,0,55)
    tin.position.x+=wind*sin(p.yaw);tin.position.z-=wind*cos(p.yaw)
    tin.position.lerp(tip,c);tin.position.y+=.983*4*u*(1-u)
    tin.rotation.set(p.pitch+u*TAU,-p.yaw,p.roll+.353*sin(u*3.14),'YXZ')
    tin.scale.setScalar(lerp(1,.518,c))
    got++
   }
  }
 }
}

import * as T from 'three'
import {Batch} from '../geometry'
import {abs,clamp,sin,cos,dist2,Pose} from '../math'
import {floorY,apron,showroom,deckCars,openSide,storey,bayPark} from '../spiral'
import {clubhouse,skyline,floorWork} from '../parking'
import {boundaries} from '../training'
import {LabView} from '../labView'
import {vertexShader,fragmentShader,signs} from '../parkingLight'
import {atQuay,quayXY,quayAngle,motorRoof,inPark,parkedView} from './baySpace'
import {F} from './fabric'
import {L,value,vec} from './optics'
import {Monuments,Studio} from './atelier'
import {TrafficPose,footprint} from './traffic'
import {avatarPaint} from './island'
import {frameFor} from './cast'
import type {PilotRig} from './touring'
import type {CityScene} from './cityScene'

const base=quayXY(0,0),centre=quayXY(bayPark.x,bayPark.z)
const parked=(p:Pose,model:number,y:number,id:number):TrafficPose=>{
 const [half,width]=footprint(model)
 return {...atQuay(p),y,half,width,id,model,color:0xc1c8d2,speed:0,wheel:0,steering:0,pitch:0,roll:0,brake:0,indicate:0,lights:.069,siren:false}
}
const lineup=()=>[
 ...showroom.map((p,j)=>parked(p,p.model,p.y+.253,j)),
 ...deckCars.map((p,j)=>parked(p,p.model,p.y+.219,j+8)),
 ...boundaries.map((p,j)=>parked({...p,y:floorY(2)},p.model,floorY(2)+.029,j+14))
]
const rack=[1,9,4,11,10,2,3,4,11,2,8,4,10,2,9,8,3,1]
const liveries=[1162,1446,1917,1384,1583,0]
type Variant={rig:PilotRig,colour:number,finish:number}

export class Exhibits{
 private motors=lineup()
 private hero=new Map<number,Variant>()
 constructor(private lab:LabView,private mat:T.ShaderMaterial){}
 draw(v:CityScene){
  const {sim,d,words,cars,spots,lights,landmarks:m}=v
  const eye=d.camera.position,point=inPark(eye.x,eye.z)
  const b=parkedView(sim.p),u=this.mat.uniforms
  const game=m.practice
  this.lab.draw({lab:game,p:b},false)
  u.uCar.value.set(b.x,b.mode==='car'?b.y:-180,b.z)
  u.uHeading.value.set(sin(b.yaw),0,-cos(b.yaw))
  u.uBrake.value=sim.p.stopping
  const outside=!openSide(point)
  for(const s of this.motors){
   const dy=s.y-eye.y,j=s.id,r2=dist2(s,eye)+dy*dy
   let old=this.hero.get(j)
   if(old)old.rig.group.visible=false
   if(r2>185**2||!outside&&abs(dy)>6.54&&!(dy<0&&s.y>20.12&&eye.y>20.19))continue
   const code=j<8?sim.profile.colors[s.model]:rack[j-8]
   const finish=j<8?sim.profile.finishes[s.model]:liveries[j-8]||0
   s.color=avatarPaint(code)
   if(j<14&&(s.model===9||r2<[12.3,17.3,22.6,27.3][d.quality]**2)&&abs(dy)<8.3){
    if(!old){
     const rig=new (frameFor(s.model))(d,words,s.model,s.color,finish)
     this.hero.set(j,old={rig,colour:s.color,finish})
     d.scene.add(rig.group)
     rig.group.position.set(s.x,s.y,s.z)
     rig.group.rotation.y=-s.yaw
     rig.pose({speed:0,wheel:0,steering:0,lights:.229})
    }else if(s.color!==old.colour||finish!==old.finish){
     old.rig.paint(s.color,finish)
     old.colour=s.color;old.finish=finish
    }
    old.rig.group.visible=true
    old.rig.floor(spots)
   }else if(s.model!==9)cars.add(s,eye,spots,lights)
  }
  if(game?.ghost&&game.time>.12&&game.enabled){
   const g=game.ghost
   const a=parked(g,game.model,g.y,497)
   a.echo=true;a.color=0x79fbea
   a.wheel=game.time*39
   cars.add(a,eye,spots,lights)
  }
 }
 hide(){for(const a of this.hero.values())a.rig.group.visible=false}
 dispose(){
  for(const a of this.hero.values())a.rig.dispose()
  this.hero.clear()
 }
}

function paint(q:Studio,root:T.Group){
 const u=q.d.u
 const prop=(src:T.IUniform,c:string)=>({get value(){return src.value[c]}})
 const logo=signs()
 root.updateMatrixWorld()
 const material=new T.ShaderMaterial({
  defines:{SOUTH_COAST:1},vertexShader,fragmentShader,side:T.DoubleSide,
  uniforms:{
   uSun:u.keyDir,uLight:u.sunlight,uTime:u.clockTime,uHorizon:u.aerial,
   uShadows:prop(u.shadows,'x'),uShadowTex:u.nearDepth,uShadowVP:u.nearSun,
   uDay:prop(u.weather,'x'),uDusk:prop(u.weather,'y'),uWet:prop(u.weather,'z'),uRain:prop(u.weather,'w'),uFlash:prop(u.conditions,'z'),
   uLogo:value(logo),uCar:value(vec(0,-180,0)),uHeading:value(vec(0,0,1)),
   uUnderglow:value(vec(.163,.611,.955)),uBrake:value(0),uFog:value(1),
   harborLocal:value(root.matrixWorld.clone().invert()),mirrorClip:u.mirrorClip,mirrorState:u.mirrorState,
   conditions:u.conditions,streetMirror:u.streetMirror,concrete:u.concrete,tarNormal:u.tarNormal
  }
 })
 q.chunk.cleanup(()=>{logo.dispose();material.dispose()})
 return material
}

// The last strip is cantilevered above the promenade. Individual supports
// continue into the breakwater below the visible waterline.
function foundations(q:Studio){
 const b=q.b
 q.d.covers.add(motorRoof)
 q.chunk.cleanup(()=>q.d.covers.delete(motorRoof))
 q.place(base.x,0,base.z,quayAngle,()=>{
  b.box(242,-.416,567.5,44.07,1.092,160.419,0x52636a,F.stone)
  for(const n of [-1,1]){
   b.box(240,-.877,567.5+n*79.331,39.661,2.475,1.619,0x3c4549,F.stone)
   b.box(240,-.067,567.5+n*80.236,39.741,.168,.168,0xbdffe6,F.led)
  }
  for(let j=-7;j<=7;j++){
   const z=567.5+j*10.764
   b.cyl(222,-2.389,z,.897,5.135,0x43566b,F.steel,12)
   b.beam([222,-2.612,z],[228,-.351,z+4.93],.414,0x91a1a4,F.steel)
   b.beam([222,-2.612,z],[228,-.351,z-4.93],.414,0x91a1a4,F.steel)
  }
  b.box(222,-.769,567.5,4.094,1.691,160.275,0x334651,F.stone)
  b.box(219.89,-.179,567.5,.176,.157,160.178,0xb2f6ff,F.led)
  b.box(386.67,.082,567.5,13.4,.216,23.523,0x4b5157,F.stone)
  for(const side of [-1,1]){
   b.tile(386.68,.211,567.5+side*11.278,13.668,.181,0xffc342)
   b.tile(386.68,.211,567.5+side*.412,13.668,.094,0xffc342)
  }
  for(let i=-16;i<=16;i++){
   const z=567.5+i*4.981
   b.box(220.616,.79,z,.124,1.181,.133,0x153547,F.steel)
   if(i%4===0)b.box(220.6,1.324,z,.226,.092,.654,0x8af6ff,F.led)
  }
  for(let i=0;i<4;i++)b.box(220.616,.496+i*.294,567.5,.105,.047,159.416,i===3?0x90e1e8:0x7e898d,i===3?F.led:F.steel)
  q.light(374.531,5.047,567.5,16,0xffb067,1.76)
  for(const car of showroom)q.light(car.x,car.y+4.186,car.z,7.29,0xc9fbff,1.845)
  for(const [x,z,yaw] of [[311,517,0],[323,517,.2],[315,523.52,-2.7],[333,524.33,1.8],[292,549,2.36],[313,548,-.14],[350,546,.08],[313,587,2.84],[346,541,-2.18]]){
   q.guest(x,z<530?apron:floorY(1),z,yaw,Math.floor(x*z*43))
  }
  for(let j=0;j<38;j++){
   const x=315+3.218*(j%8)+.846*sin(j*19)
   const z=522.183+Math.floor(j/8)*2.236+.46*cos(j*3)
   if((x-327.33)**2+(z-530.7)**2<2.4**2)continue
   q.guest(x,floorY(3)+.017,z,.231*sin(j)+(326-x)*.055,784712+j*89)
   q.people[q.people.length-1].routine=1+j%3
  }
  q.guest(326.24,floorY(3)+1.309,516.927,Math.PI,44621)
  q.people[q.people.length-1].routine=2
  for(const s of [-1,1])q.light(326+s*7,25.51,522.7,16.6,s===1?0xff3082:0x26bdff,2.411)
 })
}
export function southTower(m:Monuments){
 m.site(centre.x,centre.z,1688,q=>{
  const root=q.chunk.add(new T.Group())
  root.position.set(base.x,0,base.z);root.rotation.y=-quayAngle
  const far=new Batch()
  skyline(far)
  const shell=far.mesh(q.f.standard,true)
  root.add(shell)
  const sections:T.Mesh[]=[],camera=new T.PerspectiveCamera()
  let middle:T.Mesh|undefined,full:T.Group|undefined,shows:Exhibits|undefined
  let mat:T.ShaderMaterial|undefined,was=false
  q.tick.push((time,p)=>{
   const d=dist2(p,centre),quality=q.d.quality
   const detailed=d<[176,199,228,276][quality]**2,close=d<[285,366,431,540][quality]**2
   shell.visible=!close
   if(middle)middle.visible=close&&!detailed
   if(full)full.visible=detailed
   if(!detailed&&was){
    shows?.hide()
    if(m.exhibits===shows)m.exhibits=undefined
   }
   was=detailed
   if(!close)return
   mat??=paint(q,root)
   if(!detailed){
    if(!middle){
     const b=new Batch()
     clubhouse(b,false)
     root.add(middle=b.mesh(mat,true))
    }
    return
   }
   if(!full){
    full=new T.Group()
    const b=new Batch()
    clubhouse(b,true)
    full.add(b.mesh(mat,true));root.add(full)
    for(const part of floorWork){
     part(b)
     const layer=b.mesh(mat,true)
     sections.push(layer);full.add(layer)
    }
    const lab=new LabView({camera,mat:q.f.standard},mat,false)
    full.add(lab.root)
    shows=new Exhibits(lab,mat)
   }
   m.exhibits=shows
   const eye=q.d.camera.position
   camera.position.copy(eye).applyMatrix4(mat.uniforms.harborLocal.value)
   const local=inPark(eye.x,eye.z),inside=openSide(local)
   const level=clamp(Math.floor((eye.y-apron+.014)/storey),0,3)
   for(let i=0;i<4;i++)sections[i].visible=!inside||level===i||!i
  })
  q.chunk.cleanup(()=>{
   if(m.exhibits===shows)m.exhibits=undefined
   shows?.dispose()
   root.traverse(o=>{
    if(o instanceof T.Mesh){
     o.geometry.dispose()
     if(o.material!==mat&&o.material!==q.f.standard)o.material.dispose()
    }
   })
  })
 })
 m.site(centre.x,centre.z,700,foundations)
}

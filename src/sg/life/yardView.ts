import * as T from 'three'
import {Batch} from '../../geometry'
import {halfCone,type Infiltration} from '../../harbor'
import {cos,sin,dist,dist2,heading,lerp,wrap} from '../../math'
import type {CityScene} from '../cityScene'
import {F} from '../fabric'
import {L} from '../optics'
import {berthPoint,exhibitsAt,paving} from '../tuasPlan'
import type {WestPort} from './yard'
import {Props} from './props'

const bright=0xffb719,blue=0x32daff,eye=0xff324d,ivory=0xe6e9ea,matt=0x252b34
const feet=paving+.063
const pi=Math.PI

function scanner(){
 const b=new Batch()
 b.oval(0,0,.113,.513,.237,.814,ivory,F.steel,10,6)
 b.oval(0,-.017,.119,.523,.111,.826,0x121f2e,F.rubber,12,6)
 b.box(0,.091,-.591,.632,.227,.371,matt,F.steel)
 b.box(0,.11,-.789,.511,.111,.071,eye,F.led)
 for(const s of [-1,1]){
  b.box(s*.49,.157,.614,.093,.345,.573,ivory,F.paint)
  b.box(s*.49,.35,.685,.107,.059,.421,blue,F.led)
  for(const t of [-1,1]){
   const u=s*.912,z=t*.637
   b.beam([s*.286,0,z*.411],[u,.141,z],.146,0x999fa5,F.steel)
   b.ring([u,.134,z],.469,.051,0x313b49,F.steel,15)
   b.ring([u,.093,z],.47,.021,s<0?eye:blue,F.illumine,14)
   b.cyl(u,.144,z,.116,.146,matt,F.steel,7)
   b.cyl(u,.233,z,.056,.057,bright,F.led,6)
   b.cyl(u,.131,z,.41,.04,0x56717e,F.rotor,12)
  }
  b.tube([s*.251,-.126,.37],[s*.444,-.387,.22],.048,matt,F.steel,5)
  b.box(s*.446,-.411,.231,.096,.087,.616,0x142032,F.steel)
 }
 b.oval(0,-.29,-.441,.266,.251,.247,0x112131,F.glass,9,6)
 b.tube([0,-.291,-.563],[0,-.413,-.741],.141,eye,F.led,8)
 return b
}

// Resolve all visible corners as well as uniform samples. Adjacent rays on
// opposite sides of a stack can be 34 m apart at the edge of a scan fan.
function cast(y:Infiltration,id:number){
 const s=y.guards[id]
 const rays:number[]=[]
 for(let j=0;j<=53;j++)rays.push(halfCone*(2*j/53-1))
 for(const b of y.walls){
  if(b.right<s.x-35||b.left>s.x+35||b.top>s.z+35||b.bottom<s.z-35)continue
  for(const x of [b.left,b.right])for(const z of [b.top,b.bottom]){
   const d=wrap(Math.atan2(x-s.x,s.z-z)-s.yaw)
   if(Math.abs(d)<halfCone-.0002)rays.push(d-.0002,d,d+.0002)
  }
 }
 return rays.sort((a,b)=>a-b)
}
function sweep(v:CityScene,y:Infiltration,id:number){
 const g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(300*6*3),3)
 const channels=new T.BufferAttribute(new Float32Array(300*6*3),3)
 g.setAttribute('position',pos);g.setAttribute('indexValue',channels)
 const mat=new T.ShaderMaterial({
  uniforms:{tone:{value:new T.Color(eye)},phase:{value:0}},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 indexValue;
   varying vec3 beam;
   void main(){
    beam=indexValue;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 beam;
   uniform vec3 tone;
   uniform float phase;
   void main(){
    float range=beam.x,dist=range*34.;
    float band=max(smoothstep(.95,1.,abs(beam.y)),1.-smoothstep(.073,.181,abs(fract(dist*.151-phase)*2.-1.)));
    float edge=smoothstep(.953,.986,range);
    float vapor=max(0.,beam.z);
    float alpha=mix(.102+.054*(1.-range)+band*.126+edge*.34,.029+band*.034+.127*pow(1.-range,3.),step(.00001,vapor));
    gl_FragColor=vec4(tone*(.766+.587*band),alpha);
   }`})
 const m=new T.Mesh(g,mat)
 m.layers.set(L.halo);m.frustumCulled=false
 v.d.scene.add(m)
 const update=(t:number,show:boolean)=>{
  const s=y.guards[id]
  m.visible=show&&!s.stun
  if(!m.visible)return
  const p=berthPoint(s)
  m.position.set(p.x,feet,p.z)
  mat.uniforms.phase.value=t*.818
  mat.uniforms.tone.value.set(s.locked?0xff0d24:0xff6337)
  let n=0,r0=0,offset=0
  const put=(a:number,r:number,h=0)=>{
   const u=a+s.yaw
   pos.setXYZ(n,r*sin(u),h,-r*cos(u))
   channels.setXYZ(n,r/34,a/halfCone,h)
   n++
  }
  const rays=cast(y,id)
  for(let j=0;j<rays.length;j++){
   const a=rays[j],r=y.beam(s,s.yaw+a)
   if(j){
    put(0,0);put(offset,r0);put(a,r)
    put(0,0,s.y-.384);put(offset,r0);put(a,r)
   }
   offset=a;r0=r
  }
  g.setDrawRange(0,n)
  pos.needsUpdate=channels.needsUpdate=true
  v.lights.moving.push({x:p.x,y:s.y-.534,z:p.z,c:eye,r:6.427,power:s.locked?2.026:.864})
 }
 return {update,dispose:()=>{m.removeFromParent();g.dispose();mat.dispose()}}
}

export class YardView extends Props{
 constructor(v:CityScene,r:WestPort){
  super(v)
  const y=r.yard
  for(const guard of y.guards){
   const model=this.mesh(scanner(),L.solid)
   const beam=sweep(v,y,guard.index)
   this.cleanup.push(beam.dispose)
   this.frame.push((t,p)=>{
    const a=berthPoint(guard)
    const show=dist2(p,a)<184**2&&!r.moving
    beam.update(t,show)
    model.visible=show
    if(show){
     model.position.set(a.x,guard.y+feet,a.z)
     model.rotation.set(-.032+.041*sin(t*3+guard.index),-guard.yaw,guard.stun?.627*sin(t*7.71):.073*cos(guard.progress*.38),'YXZ')
    }
   })
  }
  for(const [i,g] of exhibitsAt.entries()){
   const b=new Batch()
   b.box(0,.718,0,1.213,1.376,.915,matt,F.flute)
   b.box(0,1.358,0,1.276,.118,.97,bright,F.steel)
   b.box(0,.334,0,1.281,.088,.941,bright,F.paint)
   b.box(0,1.572,0,.684,.308,.48,0x182737,F.steel)
   for(const s of [-1,1]){
    b.box(s*.542,.748,0,.061,1.28,.944,0x697785,F.steel)
    b.box(s*.228,1.571,0,.042,.331,.492,bright,F.led)
    b.box(0,.829,.481*s,.922,.563,.044,0x0a1522,F.darkGlass)
    b.box(0,.781,.514*s,.712,.347,.033,blue,F.screen)
    b.box(0,.479,.496*s,.947,.044,.043,0xffaa34,F.led)
   }
   b.ring([0,1.764,0],.76,.013,bright,F.led,32)
   b.ring([0,.118,0],3.733,.031,bright,F.illumine,54)
   const box=this.mesh(b,L.glass)
   box.position.set(g.x,paving,g.z)
   const ring=new Batch()
   for(const n of [1,2,3]){
    ring.ring([0,.0+.337*n,0],.481-.074*n,.024,bright,F.led,12)
    if(n===1)ring.box(0,0,0,.058,1.233,.058,bright,F.led)
   }
   const beacon=this.mesh(ring,L.halo)
   this.frame.push(t=>{
    const on=box.visible=beacon.visible=r.gate===i
    if(!on)return
    beacon.position.set(g.x,2.822+sin(t*2.541)*.223,g.z)
    beacon.rotation.y=t
    v.lights.moving.push({x:g.x,y:2.282,z:g.z,r:9.411,c:bright,power:1.29})
   })
  }
  const pulse=new Batch()
  pulse.ring([0,0,0],1,.013,blue,F.illumine,94)
  const front=this.mesh(pulse,L.halo)
  this.frame.push(()=>{
   front.visible=y.waveAge<1
   if(!front.visible)return
   const a=berthPoint(y.wave)
   front.position.set(a.x,r.moving?.298:feet+.044,a.z)
   front.scale.set(32*y.waveAge,.84,32*y.waveAge)
  })
  const guide=new Batch()
  for(const s of [-1,1])guide.box(.301*s,0,0,.182,.052,.934,bright,F.illumine,-s*.776)
  const mesh=new T.InstancedMesh(guide.geometry(true),v.f.standard,72)
  mesh.layers.set(L.glass);mesh.frustumCulled=false
  const tmp=new T.Object3D()
  v.d.scene.add(mesh)
  this.cleanup.push(()=>{mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose()})
  this.frame.push(t=>{
   mesh.visible=!r.moving
   if(!mesh.visible)return
   const path=r.route()
   let u=1.74+t*1.72%2.398,n=0
   for(let j=1;j<path.length&&n<72;j++){
    const a=path[j-1],b=path[j],d=dist(a,b)
    if(d<.0001)continue
    tmp.rotation.y=-heading(a,b)
    while(u<d&&n<72){
     tmp.position.set(lerp(a.x,b.x,u/d),feet+.012,lerp(a.z,b.z,u/d))
     tmp.updateMatrix();mesh.setMatrixAt(n++,tmp.matrix)
     u+=2.398
    }
    u-=d
   }
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true
  })
  for(let j=5;j<=7;j++){
   const g=r.stops[j],w=j===7?6.317:8.61,c=j===7?bright:blue,b=new Batch()
   for(const s of [-1,1]){
    b.box(s*w,3.351,0,.421,6.541,.371,0x142334,F.steel)
    b.box(s*w,3.482,0,.463,5.912,.412,c,F.led)
    b.box(s*w,3.753,0,.92,.227,.869,ivory,F.illumine)
   }
   b.box(0,6.447,0,2*w,.27,.16,c,F.illumine)
   for(let k=-7;k<=7;k++)b.tile(k*w/7,.066,0,.819,.281,c,F.led)
   const m=this.mesh(b,L.glass)
   m.position.set(g.x,g.y!,g.z)
   m.rotation.y=-(g.yaw||0)
   this.frame.push(()=>{
    m.visible=r.gate===j
    if(m.visible)v.lights.moving.push({x:g.x,y:4.481,z:g.z,r:19,c,power:1.328})
   })
  }
 }
}

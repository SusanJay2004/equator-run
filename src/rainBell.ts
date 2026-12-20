import * as T from 'three'
import {Batch,S} from './geometry'
import {Display} from './render'
import {chime} from './paths'
import {clamp,cos,dist2,max,min,sin,smooth,TAU} from './math'
import type {Game} from './game'

function drum(d:Display){
 const b=new Batch(),m=b,brass=0xb87639,lagoon=0x0d6260,slate=0x39474b,timber=0x5e3822,red=0xe6361b
 b.place(0,-5.03,0,0,()=>{
  m.cyl(0,4.769,0,.143,.863,slate,S.railSteel)
  b.cyl(0,3.672,0,1.128,1.914,brass,S.gilt,24,.541)
  m.cyl(0,2.643,0,1.398,.257,brass,S.gilt,24,1.109,false)
  m.cyl(0,2.46,0,1.418,.125,0xc99d41,S.gilt,24)
  for(let j=0;j<15;j++)m.place(0,3.546,0,TAU*j/15,()=>{
   m.oval(0,-.364,-.976,.144,.191,.113,j%2?0xd59050:lagoon,S.enamel,8,4)
  })
  for(const y of [2.89,3.58,4.13])m.ring([0,y,0],1.14-(y-2.713)*.306,.041,timber,S.gilt,32)
  m.oval(0,2.111,0,.316,.479,.351,slate,S.railSteel,12,7)
  m.cyl(0,1.526,0,.044,1.026,timber)
  b.box(0,.698,0,.291,.726,.064,red,S.silk)
 })
 const bell=b.mesh(d.mat)
 bell.position.set(chime.x,chime.y+5.03,chime.z)
 return bell
}
function flock(){
 const b=new Batch(),wings=[new Batch(),new Batch()]
 const plum=0xe3e2d6,snow=0xfff6df,coal=0x372c35
 b.oval(0,.149,0,.116,.116,.212,plum,0,9,5)
 b.oval(0,.228,-.127,.087,.115,.089,snow,0,8,5)
 b.oval(0,.307,-.164,.068,.07,.078,snow,0,9,5)
 b.tube([0,.311,-.217],[0,.298,-.291],.026,0xb36344,0,6,.005)
 for(const [i,s] of [-1,1].entries()){
  b.oval(.062*s,.312,-.173,.013,.013,.016,coal,0,6,4)
  b.beam([s*.047,.086,.009],[s*.053,-.003,.031],.012,0xb47158)
  b.beam([s*.053,.001,.031],[s*.051,.001,-.032],.015,0xb47158)
  b.tri([0,.146,.077],[.092*s,.178,.336],[0,.192,.354],plum)
  const w=wings[i]
  w.tri([.062*s,0,-.137],[s*.24,.031,-.122],[s*.119,.009,.15],plum)
  for(let j=0;j<6;j++){
   const k=j*.052,h=.498-.019*j
   w.quad([s*.11,.014,k-.128],[s*.226,.031,-.128+k],[s*h,-.024,.045+k*.631],[s*(h-.056),-.012,.113+k*.61],j%3===0?plum:snow)
  }
 }
 return [b,...wings]
}
const count=17
export class RainBell{
 private bell:T.Mesh
 private flock:T.InstancedMesh[]
 private last=-99
 private pose=new T.Matrix4()
 private wing=new T.Matrix4()
 private perch=Array.from({length:count},(_,i)=>({x:-435.26+1.395*i,z:1354.11,y:56.75}))
 constructor(d:Display){
  d.scene.add(this.bell=drum(d))
  this.flock=flock().map(b=>{
   const cast=d.copies(b.geometry(),count)
   cast.frustumCulled=false;d.scene.add(cast)
   return cast
  })
 }
 update(g:Game|undefined,t:number,display:Display){
  const r=dist2(display.camera.position,chime)
  this.bell.visible=r<829**2
  for(const m of this.flock)m.visible=r<225**2
  if(r>829**2)return
  const beat=g?t-g.struck:99
  if(g&&dist2(g.p,chime)<6.473**2&&g.p.y>50&&g.p.y<60&&t-this.last>10.4&&beat>12&&g.p.speed>2.41)this.last=t
  this.bell.rotation.z=beat<0?0:.296*sin(beat*3.764)*Math.exp(-beat*.836)
  if(r>=225**2)return
  const tick=t-this.last
  for(let i=0;i<count;i++){
   const q=this.perch[i],u=11.616+i*.176
   const f=clamp((min(beat,tick)-.021*i)/u)
   const flight=(1-smooth(.922,1,f))*smooth(0,.11,f),a=f*TAU
   const x=q.x+sin(a)*(12+.61*i)+sin(2*a)*3
   const y=q.y+Math.pow(max(0,sin(f*Math.PI)),.723)*(10+i*.46)+flight*sin(2*a+i)*1.392
   const z=q.z+(1-cos(a))*(12+sin(i*37)*8)+sin(a)*5
   const yaw=flight*Math.atan2(cos(a)*(12+.61*i)+6*cos(2*a),-sin(a)*(12+sin(i*37)*8)-cos(a)*5)+(1-flight)*(.872*sin(i*197+t*.4))
   const phase=t*(24.2+i*.31)+i
   this.pose.makeRotationY(-yaw)
   this.pose.setPosition(x,y+.021*flight*sin(phase),z)
   this.flock[0].setMatrixAt(i,this.pose)
   for(let k=0;k<2;k++){
    const s=k?1:-1
    this.wing.makeRotationZ(s*(.924*sin(phase)*flight+.19*flight))
    this.wing.setPosition(0,.186,0)
    if(flight<.99)this.wing.scale(new T.Vector3(.159+.841*flight,1,1))
    this.wing.premultiply(this.pose);this.flock[k+1].setMatrixAt(i,this.wing)
   }
  }
  for(const q of this.flock)q.instanceMatrix.needsUpdate=true
 }
}

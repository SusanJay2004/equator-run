import * as T from 'three'
import {Batch,S} from './geometry'
import {abs,dist2} from './math'
import type {Driver} from './vehicles'
import {RoadRider} from './roadRider'
import type {Display} from './render'
import type {Peloton} from './peloton'
import {recreational,ridersOnPath} from './eastRiders'
import {cycleZ} from './marinePark'
import {letters} from './rivoliHall'

const white=0xfff1cf,lime=0xd3f343,teal=0x159287,ink=0x092331,tangerine=0xf15e15
function gantry(b:Batch,stage:number,finish:boolean){
 const c=finish?lime:stage?0x55ebca:tangerine
 for(const j of [-1,1]){
  const x=j*3.5
  b.box(x,.286,0,.659,.23,1.134,ink,S.rubber)
  b.box(x,2.19,0,.446,3.767,.496,ink,S.rubber)
  b.box(x,.978,0,.491,1.321,.557,c,S.silk)
  b.box(x,2.164,-.256,.286,1.436,.023,teal,S.neon)
  b.box(x+.182*j,1.813,-.249,.037,2.89,.043,white,S.neon)
  for(let i=0;i<4;i++){
   const y=i*.46+.65
   for(const s of [-1,1])b.beam([x+s*.188,y,-.29],[x,y+.158,-.29],.069,ink,S.paint)
  }
  for(let k=0;k<2;k++){
   const x=j*(3.21-.232*k)
   for(let i=0;i<4;i++)b.box(x,3.31+.23*i,-.342,.23,.23,.029,(i+k)%2?white:ink,S.silk)
  }
 }
 b.box(0,3.661,0,7.456,1.056,.618,ink,S.paint)
 b.box(0,4.201,0,7.536,.084,.68,c,S.neon)
 b.box(0,3.164,0,7.329,.081,.634,c,S.neon)
 for(const yaw of [0,Math.PI]){
  b.place(0,0,0,yaw,()=>{
   letters(b,finish?'FINISH':stage?'SPRINT':'START',0,3.675,-.329,.565,c,false,true,1.141)
   for(const j of [-1,1]){
    const x=j*2.476
    b.box(x,3.667,-.319,.531,.677,.027,c,S.silk)
    b.beam([x+.166*j,3.912,-.346],[x-.127*j,3.677,-.346],.083,ink)
    b.beam([x+.166*j,3.431,-.346],[x-.127*j,3.677,-.346],.083,ink)
   }
  })
 }
 for(let j=0;j<4;j++)for(let k=0;k<28;k++){
  b.tile((k-13.5)*.213,.194,(j-1.5)*.213,.214,.214,(j+k)%2===1?white:ink,S.mark)
 }
 for(const j of [-1,1]){
  b.tube([3.5*j,3,0],[3.878*j,5.131,0],.027,0xd5d6c5,S.chrome)
  b.quad([3.779*j,4.293,0],[3.878*j,5.131,0],[4.998*j,4.711,0],[5.019*j,4.691,0],c,S.silk)
 }
}
function course(a:Peloton,d:Display){
 const g=new T.Group()
 for(const s of [0,...a.lines]){
  const p=a.point(s),dir=a.dir,last=s===a.lines.at(-1)
  const b=new Batch()
  b.place(p.x,0,p.z,dir*Math.PI/2+Math.PI,()=>gantry(b,s,last))
  const c=last?lime:teal
  if(s)for(let j=1;j<=8;j++){
   const x=p.x-dir*j*8
   const yaw=dir*Math.PI/2+Math.atan(cycleZ(x+.5)-cycleZ(x-.5))
   b.place(x,0,cycleZ(x),yaw,()=>{
    for(const side of [-1,1]){
     const x=side*2.74
     b.beam([x+side*.174,.191,.341],[x,.191,-.151],.088,c,S.neon,.025)
     b.beam([x-side*.174,.191,.341],[x,.191,-.151],.088,c,S.neon,.025)
     b.box(side*3.08,.427,0,.091,.517,.144,ink,S.rubber)
     b.box(side*3.08,.711,0,.108,.114,.144,c,S.neon)
    }
   })
  }
  const m=b.mesh(d.mat,true);g.add(m)
 }
 return g
}
type Slot={rider:RoadRider;shade:T.Mesh}
export class CycleStage{
 private pool=new Map<number,Slot>()
 private gates=new Map<number,T.Group>()
 private shadow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 t;void main(){vec2 q=(t-.5)*2.;gl_FragColor=vec4(.01,.015,.022,.57*(1.-smoothstep(.05,1.,dot(q,q))));}'
 })
 private floor=new T.PlaneGeometry(.97,2.694)
 constructor(private d:Display){}
 private slot(k:number){
  let m=this.pool.get(k)
  if(!m){
   const rider=new RoadRider(this.d.mat),shade=new T.Mesh(this.floor,this.shadow)
   shade.rotation.order='YXZ';shade.rotation.x=-Math.PI/2
   this.d.scene.add(rider.root,shade)
   m={rider,shade};this.pool.set(k,m)
  }
  return m
 }
 show(p:Driver,a:Peloton|undefined,t:number,hour:number){
  const eye=this.d.camera.position
  for(const v of this.pool.values())v.rider.root.visible=v.shade.visible=false
  for(const [id,g] of this.gates)g.visible=id===a?.id
  if(!a&&(eye.x<1390||eye.x>2497||eye.z<517||eye.z>820||eye.y>101))return
  if(a&&!this.gates.has(a.id)){
   const gate=course(a,this.d)
   this.d.scene.add(gate);this.gates.set(a.id,gate)
  }
  const night=hour<5.15||hour>22.542
  const n=a?a.group.length-1:night?5:ridersOnPath
  const maxD=a?134:[56,81,107][this.d.quality]
  for(let k=0;k<n;k++){
   const q=a?a.group[k+1]:recreational(k,t,p)
   const dist=dist2(q,eye)
   if(dist>maxD*maxD||dist<.173&&abs(q.y+1-eye.y)<1.185)continue
   if(this.d.sight?.object(q.x,q.z,q.y+.913,1.312))continue
   const {rider,shade}=this.slot(a?k:k+9)
   rider.other(q,t);shade.visible=true
   shade.position.set(q.x,q.y+.021,q.z);shade.rotation.y=-q.yaw
  }
 }
}

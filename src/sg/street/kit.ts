import {Batch,tone,type V,unit} from '../../geometry'
import {cos,sin,RNG,TAU} from '../../math'
import {F} from './finish'
import type {FloorPlan,Piece} from './plan'

// Stone, plaster, timber, upholstered accent, trim, dark trim, light temperature.
const samples=[
 [0xb6997b,0xe6dccf,0x8c5233,0x25685e,0xcba570,0x282830,0xffd3a1],
 [0x786e68,0xe1cfba,0x694329,0x9d3e26,0xdca975,0x372621,0xffce93],
 [0xb4b8ad,0xabbfb5,0x795540,0x174552,0xb08e67,0x142932,0xffe3ba],
 [0xd7c9b8,0xe2d7c2,0xb48154,0x57522a,0x95714b,0x242722,0xffe0b3],
 [0xb8adad,0xdddde4,0x58352f,0x742747,0xda9c78,0x2a222f,0xffd2ae],
 [0x948f87,0xe2ded2,0x945634,0x30568b,0xb7bcb7,0x25272c,0xbbe9ff]
]
export const PI=Math.PI
export const shade=(c:number,n:number)=>tone(c,n)
export const brass=0xb08658,porcelain=0xdeddd4,black=0x18191b
export class Kit extends Batch{
 readonly r:RNG
 readonly p:FloorPlan
 readonly floor:number
 readonly wall:number
 readonly wood:number
 readonly dye:number
 readonly metal:number
 readonly ink:number
 readonly light:number
 readonly glass=new Batch()
 readonly pips:V[]=[]
 readonly glow:[number,number,number,number][]=[]
 emitter(x:number,y:number,z:number,power:number){
  this.glow.push([...this.pos([x,y,z]),power])
 }
 furnitureStart=0
 constructor(p:FloorPlan){
  super()
  this.p=p;this.r=new RNG(p.door.seed^45017107)
  const palette=samples[p.scheme]
  const treatments:Partial<Record<FloorPlan['place'],number[]>>={
   tech:[0x333741,0x76787e,0x302d32,0x125789,0x838e9c,0x101a26,0xa5ebff],
   gallery:[0xb6a89b,0xd6d1bf,0x714833,0x275951,0xb8774a,0x272424,0xffdfb4],
   restaurant:[0x836755,0xa68565,0x592f27,p.scheme%2?0x1d433a:0x682728,0xa66b43,0x251b22,0xffb16e],
   fashion:[0xa29a95,0xada7a2,0x392827,palette[3],0xcbb990,0x1f1f26,0xffe6c4],
   hotel:[0x635442,0x9b8c75,0x4a3021,0x194437,0xd5ae62,0x171a1b,0xffd099],
   apothecary:[0x78675a,0x6e6153,0x4a2c22,0x154040,0xc39962,0x181a1e,0xffd593]
  }
  const [floor,wall,wood,dye,metal,ink,light]=treatments[p.place]||palette
  this.floor=floor;this.wall=wall;this.wood=wood
  this.dye=dye;this.metal=metal;this.ink=ink;this.light=light
 }
 part(q:Piece,draw:()=>void){
  this.place(q.x,0,q.z,q.yaw,()=>this.glass.place(q.x,0,q.z,q.yaw,draw))
 }
 // A fillet is shared by all six faces. The same control net gives
 // tight highlights on joinery and softer transitions on cushions.
 round(x:number,y:number,z:number,w:number,h:number,d:number,rad:number,col:number,s=F.plain,soft=false){
  const r=Math.min(rad,w*.493,h*.493,d*.493)
  if(r<.0018){this.box(x,y,z,w,h,d,col,s);return}
  const extents=[w*.5,h*.5,d*.5]
  const ss=soft?[-1,-.5,0,0,.5,1]:[-1,0,0,1]
  const n=ss.length-1
  for(let i=0;i<3;i++)for(const sign of [1,-1]){
   const j=(i+1)%3,k=(i+2)%3,pts:V[]=[],norm:V[]=[]
   for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){
    const raw:V=[0,0,0]
    raw[i]=sign;raw[j]=ss[a]*sign;raw[k]=ss[b]
    const normal=unit(raw),point:V=[x,y,z]
    point[i]+=sign*(extents[i]-r)
    point[j]+=sign*(a<n*.5?-1:1)*(extents[j]-r)
    point[k]+=(b<n*.5?-1:1)*(extents[k]-r)
    for(let c=0;c<3;c++)point[c]+=r*normal[c]
    norm.push(normal);pts.push(point)
    if(!a||!b)continue
    const u=pts.length-n-3,v=u+1,t=pts.length-1,l=t-1
    this.quad(pts[u],pts[v],pts[t],pts[l],col,s,undefined,[norm[u],norm[v],norm[t],norm[l]])
   }
  }
 }
 // Profile in radius, height. A repeated point or a separate profile creates
 // a hard edge for the rim, foot, stopper or lip of a turned object.
 turn(x:number,y:number,z:number,pts:[number,number][],col:number,s:number,n=18,ratio=1){
  const path=pts.map(([r,t],i)=>{
   const [a,b]=pts[Math.max(i-1,0)],[c,d]=pts[Math.min(i+1,pts.length-1)]
   return {r,t,nr:d-b,ny:a-c}
  })
  const row=(a:number)=>path.map(({r,t,nr,ny})=>({
   p:[x+r*cos(a),y+t,z+r*ratio*sin(a)] as V,
   v:unit([nr*cos(a),ny,nr*sin(a)/ratio])
  }))
  let a=row(0)
  for(let i=1;i<=n;i++){
   const b=row(i*TAU/n)
   for(let j=1;j<path.length;j++){
    const u=a[j-1],v=a[j],t=b[j],l=b[j-1]
    this.quad(u.p,v.p,t.p,l.p,col,s,undefined,[u.v,v.v,t.v,l.v])
   }
   a=b
  }
 }
 // Printed surface on a local +Z plane. Thin board and metallic border.
 print(x:number,y:number,z:number,w:number,h:number,slot:number,framed=false,lit=false){
  if(framed){
   this.round(x,y,z-.029,w+.074,h+.074,.052,.01,this.ink,F.lacquer)
   this.box(x,y,z-.008,w+.033,h+.033,.013,this.metal,F.bronze)
  }
  const u=slot%3/3,v=1-Math.floor(slot/3)*.25
  this.panel(x,y,z,w,h,Math.PI,0xffffff,lit?F.screen:F.print,[u+.001,v-.249,u+1/3-.001,v-.001])
 }
}

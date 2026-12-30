import {boatLane,gardenPaths} from './gatewayRoute'
import {galleries} from './galleries'
import {Batch,V,unit,cross,sub} from '../geometry'
import {P,clamp,lerp,hypot,cos,sin,smooth} from '../math'
import {Atlas,Street,cellId,cellRange,cellSide,containsXY,inShape} from './atlas'
import {riverSpan,readBridge,palawanBridge,Roadbed,motor,deck,laneWidth,arterial,motorway,closest} from './roadbed'
import {Fabric,F} from './fabric'
import {Streams,Sector} from './stream'
import {L} from './optics'
import {highwayProgram} from './paving'
export function inSector(tile:Sector,x:number,z:number){
 return x>=tile.x&&z>=tile.z&&x<tile.x+tile.side&&z<tile.z+tile.side
}
export function nearby(a:Atlas,tile:Sector,fn:(s:Street)=>void){
 const ways=new Set<Street>()
 cellRange(tile.x,tile.z,tile.x+tile.side-.1,tile.z+tile.side-.1,id=>{
  for(const s of a.cells.get(id)?.streets||[]){
   if(ways.has(s))continue
   ways.add(s);fn(s)
  }
 })
}
// Clearance for roadside objects. Leave actual junctions, driveways and
// slip lanes open, ignoring bridges well above or below the sample.
export function onLane(r:Roadbed,x:number,z:number,margin:number,except?:Street,height=0){
 for(const s of r.a.cell(x,z).streets){
  if(s===except||s.kind>5||s.flags&32||!containsXY(s,x,z,s.width*.5+margin))continue
  const q=closest(s,x,z)
  if(q.dist<s.width*.5+margin&&Math.abs(r.value(s,q.offset,q.t)-height)<3.32)return true
 }
 return false
}
function miter(p:Float32Array,index:number,prev:number,nx:number,nz:number){
 if(prev<0||prev>=p.length-1)return [nx,nz]
 const sign=prev<index?1:-1
 const x=(p[index]-p[prev])*sign,z=(p[index+1]-p[prev+1])*sign
 const len=hypot(x,z)||1,a=-z/len,b=x/len
 const dot=a*nx+b*nz
 if(dot<-.42)return [nx,nz]
 const k=1/(1+dot)
 return [(nx+a)*k,(nz+b)*k]
}
const up:V=[0,1,0]
function plane(b:Batch,a:V,d:V,e:V,f:V,c:number,id:number,l:number,v:number,w:number,u:number){
 const n=unit(cross(sub(a,d),sub(a,f)))
 if(n[1]<0){n[0]*=-1;n[1]*=-1;n[2]*=-1}
 b.quad(a,d,e,f,c,id,[l,v,w,u],n)
}
const info=(width:number,flags:number)=>Math.min(255,Math.round(width*10))*65536+flags*256
function viaduct(o:Batch,r:Roadbed,s:Street,a:V,b:V,c:V,d:V,high:number,len:number,cut:boolean,rail:boolean){
 const lowered=(q:V,v:number):V=>[q[0],q[1]+v,q[2]]
 const thickness=rail?1.8:s.kind>=6?.482:1.18
 const qa=lowered(a,-thickness),qb=lowered(b,-thickness),qc=lowered(c,-thickness),qd=lowered(d,-thickness)
 o.quad(a,d,qd,qa,0xaeb6b5,F.stone)
 o.quad(b,qb,qc,c,0xaeb6b5,F.stone)
 o.quad(qa,qd,qc,qb,0x575c60,F.stone,undefined,[0,-1,0])
 if(!rail&&high<.32&&s.kind<6)return
 // Parapets carry continuous lights on the outside, sheltered handrails inside.
 if(!gardenPaths.has(s.index))for(const [u,v] of [[a,d],[b,c]]){
  if(!rail&&r.shared(s,(u[0]+v[0])*.5,(u[2]+v[2])*.5,(u[1]+v[1])*.5))continue
  if(rail){
   o.beam(lowered(u,.146),lowered(v,.146),.148,0x48505c,F.silver,.26)
   o.beam(lowered(u,-.427),lowered(v,-.427),.118,0x28cff2,F.led)
  }else{
   const short=s.kind>=6
   o.beam(lowered(u,short?.136:.303),lowered(v,short?.136:.303),short?.16:.264,0xa7a599,F.stone,short?.253:.605)
   o.beam(lowered(u,1.02),lowered(v,1.02),short?.072:.11,0x6a706e,F.steel)
   o.beam(lowered(u,short?.586:.74),lowered(v,short?.586:.74),.057,0x97efff,F.led,.044)
   o.beam(lowered(u,.18),lowered(u,1.033),.087,0x405152,F.silver)
  }
 }
 if(cut&&high>2.64&&!readBridge(s)&&!riverSpan(s)){
  const x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5,y=(a[1]+b[1])*.5
  if(boatLane(x,z))return
  // Marina's crossings share site-specific supports in marina.ts.
  // Preserve the navigable opening through the Esplanade bridges.
  if(x>171&&x<268&&z> -252&&z< -184)return
  if(x>908&&x<1111&&z> -295&&z<33)return
  if(onLane(r,x,z,1.61,s)||onLane(r,x,z,1.81,s,high-5.32))return
  const h=y-r.a.height.y(x,z)+2
  o.cyl(x,y-h*.5-.45,z,rail?.58:.88,h,0xa8a5a2,F.stone,8,rail?.96:1.28,false)
  const yaw=Math.atan2(b[2]-a[2],b[0]-a[0])
  o.box(x,y-thickness-.29,z,Math.max(2.42,s.width*.754),.86,2.34,0x999e9b,F.stone,yaw)
 }
}
// Where a bridge changes lane count at a survey node, flare the narrow
// deck along the same carriageway. Leave room for the rear half of a bus
// straddling the seam before the taper begins.
function widening(r:Roadbed,s:Street,end:boolean){
 const a=s.points,i=end?a.length-2:0,j=i+(end?-2:2)
 const x=a[i],z=a[i+1],u=x-a[j],v=z-a[j+1],len=hypot(u,v)
 if(len<.05)return 0
 let width=s.width
 for(const other of r.a.cell(x,z).streets){
  if(other===s||other.width<=width||other.kind!==s.kind||other.name!==s.name||
     (other.flags^s.flags)&(8|32)||!r.raised(other))continue
  const b=other.points
  for(const k of [0,b.length-2]){
   if(b[k]!==x||b[k+1]!==z||s.flags&8&&end!==(k===0))continue
   const l=k+(k===0?2:-2),dx=b[l]-x,dz=b[l+1]-z,d=hypot(dx,dz)
   if(d<.05||u*dx+v*dz<len*d*.992)continue
   const y=r.value(s,end?i-2:0,end?1:0),to=r.value(other,k?k-2:0,k?1:0)
   if(Math.abs(y-to)<.37)width=other.width
  }
 }
 return (width-s.width)*.5
}
function stretch(r:Roadbed,s:Street,b:Batch,o:Batch,below:Batch,tile:Sector){
 const p=s.points,{path}=r.grade(s),a=r.a
 const width=s.width,half=width*.5,rail=s.kind===9
 const site=riverSpan(s)
 if(site==='anderson'||site==='cavenagh')return
 const crossing=r.raised(s),walk=s.kind>=6&&s.kind<=8
 const flare=crossing&&s.kind<=5&&!(s.flags&32)
 const entry=flare?widening(r,s,false):0,exit=flare?widening(r,s,true):0
 const total=path[path.length-1]
 const rim=(d:number)=>half+Math.max(entry*(1-smooth(6.4,24,d)),exit*(1-smooth(6.4,24,total-d)))
 const colour=info(width,s.flags)
 const ground=r.level(s)
 const kind=rail?12:s.kind
 const step=crossing?(walk?1.89:4.87):walk?13.91:rail?12.5:s.kind>=10?24:8.62
 const coord=(x:number,z:number,h:number,xr:number,zr:number,u:number,dy=0):V=>{
  x+=xr*u;z+=zr*u
  return [x,ground+a.height.y(x,z)+h+dy,z]
 }
 for(let i=0;i<p.length-2;i+=2){
  const x0=p[i],z0=p[i+1],x1=p[i+2],z1=p[i+3]
  if(Math.max(x0,x1)<tile.x||Math.min(x0,x1)>=tile.x+tile.side||Math.max(z0,z1)<tile.z||Math.min(z0,z1)>=tile.z+tile.side)continue
  const j=i>>1,length=path[j+1]-path[j]
  if(length<.04)continue
  const dirX=(x1-x0)/length,dirZ=(z1-z0)/length
  const [nx,nz]=miter(p,i,i-2,-dirZ,dirX),[fx,fz]=miter(p,i+2,i+4,-dirZ,dirX)
  const start=path[j],end=path[j+1]
  const open= !walk&&s.kind<6&&!crossing&&r.connected(s,i)
  const close= !walk&&s.kind<6&&!crossing&&r.connected(s,i+2)
  const count=Math.max(1,Math.ceil(length/step))
  for(let k=0;k<count;k++){
   const ta=k/count,tb=(k+1)/count,tc=(ta+tb)*.5
   const mx=lerp(x0,x1,tc),mz=lerp(z0,z1,tc)
   if(!inSector(tile,mx,mz))continue
   if(walk&&!crossing&&r.inCut(mx,mz,width*.5+length/count*.48))continue
   const covered=(open&&tc*length<half*.89+2.24||close&&(1-tc)*length<half*.89+2.24)
   const t1=ta-(k===0&&i===0&&!rail?Math.min(.146,(walk?.29:open?.93:.51)/length):0)
   const t2=tb+(k===count-1&&i+4===p.length&&!rail?Math.min(.146,(walk?.29:close?.93:.51)/length):0)
   const px=lerp(x0,x1,t1),pz=lerp(z0,z1,t1),qx=lerp(x0,x1,t2),qz=lerp(z0,z1,t2)
   const hx=lerp(nx,fx,ta),hz=lerp(nz,fz,ta),gx=lerp(nx,fx,tb),gz=lerp(nz,fz,tb)
   const h0=r.value(s,i,ta),h1=r.value(s,i,tb)
   const A=(u:number,h=0)=>coord(px,pz,h0,hx,hz,u,h)
   const B=(u:number,h=0)=>coord(qx,qz,h1,gx,gz,u,h)
   const s0=lerp(start,end,t1),s1=lerp(start,end,t2)
   const w0=entry||exit?rim(s0):half,w1=entry||exit?rim(s1):half
   const left=A(-w0),right=A(w0),left1=B(-w1),right1=B(w1)
   const c=covered?11:kind
   if(width>12.45){
    const mid=A(0),mid1=B(0)
    plane(b,left,mid,mid1,left1,colour,c,-half,s0,0,s1)
    plane(b,mid,right,right1,mid1,colour,c,0,s0,half,s1)
   }else plane(b,left,right,right1,left1,colour,c,-half,s0,half,s1)
   if(s.flags&32)galleries(below,r,s,A,B,s0,s1,-h0,-h1)
   else if((crossing&&(s.flags&16||h0+h1>.226)||rail)&&!palawanBridge(s)){
    const cut=Math.floor(s0/29.48)!==Math.floor(s1/29.48)
    viaduct(o,r,s,left,right,right1,left1,(h0+h1)*.5,s1-s0,cut,rail)
   }
  }
 }
}
function walkways(r:Roadbed,s:Street,b:Batch,o:Batch,tile:Sector){
 if(s.kind>4||s.flags&112||motorway(s))return
 const p=s.points,g=r.grade(s)
 const edge=s.width*.5,dep=s.kind===4?1.31:s.kind===3?1.77:2.11
 for(let i=0;i<p.length-2;i+=2){
  const a=g.path[i>>1],len=g.path[(i>>1)+1]-a
  if(len<.58)continue
  const count=Math.ceil(len/4.97)
  const x=p[i],z=p[i+1],dx=(p[i+2]-x)/len,dz=(p[i+3]-z)/len
  const grade=r.raised(s),base=r.level(s)
  const [nx,nz]=miter(p,i,i-2,-dz,dx),[fx,fz]=miter(p,i+2,i+4,-dz,dx)
  for(let j=0;j<count;j++){
   const u=j/count,v=(j+1)/count,t=(u+v)*.5
   const mx=x+dx*len*t,mz=z+dz*len*t
   if(!inSector(tile,mx,mz))continue
   for(const side of [-1,1]){
    const cx=mx-dz*side*(edge+1.14),cz=mz+dx*side*(edge+1.14)
    if(onLane(r,cx,cz,.9,s)||r.inCut(cx,cz,1.5)||grade&&r.value(s,i,t)>.418)continue
    const pt=(k:number,d:number,h:number):V=>{
     const a=x+dx*len*k+lerp(nx,fx,k)*side*(edge+d)
     const b=z+dz*len*k+lerp(nz,fz,k)*side*(edge+d)
     return [a,r.a.height.y(a,b)+base+h+(grade?r.value(s,i,k):0),b]
    }
    const A=pt(u,0,.132),B=pt(u,dep,.106),C=pt(v,dep,.106),D=pt(v,0,.132)
    plane(b,A,B,C,D,info(3,1),s.kind<4?15:14,0,a+len*u,dep,a+len*v)
    o.quad(pt(u,0,-.216),A,D,pt(v,0,-.216),0xc4bdb2,F.curb,[0,.0,len/count,.18],[dz*side,0,-dx*side])
    o.quad(B,C,pt(v,dep,-.214),pt(u,dep,-.214),0xb6aea5,F.curb,undefined,[-dz*side,0,dx*side])
    o.quad(A,B,pt(u,dep,-.216),pt(u,0,-.216),0x99988c,F.curb,undefined,[-dx,0,-dz])
    o.quad(C,D,pt(v,0,-.216),pt(v,dep,-.216),0x99988c,F.curb,undefined,[dx,0,dz])
    o.beam(pt(u,.097,.136),pt(v,.097,.136),.181,0xbcb7b0,F.curb,.042)
   }
  }
 }
}
export function postStreet(r:Roadbed,x:number,z:number,kind:number){
 const s=r.a.distanceToStreet(x,z,kind===2?22:6.32,arterial)
 if(!s.road||s.road.width*.5+2.55<s.d||s.road.flags&64)return
 let s2=s
 const way=s.road
 const y=r.a.height.y(s.x,s.z)+r.level(way)+r.value(way,s.index,s.t)
 // The source contains crossing nodes at the centre lines of relatively
 // narrow carriageways. A wide game apron can reach beyond those nodes.
 // Move the entire crosswalk (paint, signal and people) together to the
 // closest clear shoulder, keeping the bearing of the original road.
 if((kind===1||kind===5)&&s.d<1.851&&way.kind<5){
  const blocked=(u:number,v:number)=>{
   for(const b of r.a.cell(u,v).streets){
    if(b===way||!arterial(b)||!containsXY(b,u,v,b.width*.5+2.396))continue
    const test=closest(b,u,v)
    if(test.dist>b.width*.5+2.396||Math.abs(test.dx*sin(s.yaw)-test.dz*cos(s.yaw))>.809)continue
    const deck=r.a.height.y(u,v)+r.value(b,test.offset,test.t)+r.level(b)
    if(Math.abs(deck-y)<1.852)return true
   }
   return false
  }
  if(blocked(s.x,s.z)){
   shift:for(let j=1;j<=22;j++)for(const k of [1,-1]){
    const u=s.x+sin(s.yaw)*j*.55*k,v=s.z-cos(s.yaw)*j*.55*k
    if(blocked(u,v))continue
    const moved=r.a.distanceToStreet(u,v,2.31,b=>b===way||b.name===way.name&&b.kind===way.kind&&arterial(b))
    if(!moved.road||Math.abs(cos(moved.yaw-s.yaw))<.85||blocked(moved.x,moved.z))continue
    s2=moved;break shift
   }
  }
 }
 const road=s2.road!
 return {...s2,d:s.d,y:r.a.height.y(s2.x,s2.z)+r.level(road)+r.value(road,s2.index,s2.t),road}
}
// A full 8.8m rain screen needs space both behind its bench and at
// each end. Preserve the stop itself even on a two-metre shophouse walk.
export function stopPlan(r:Roadbed,f:P,j:NonNullable<ReturnType<typeof postStreet>>){
 const {x,z,road,yaw:q}=j
 const c=cos(q),s=sin(q)
 const side=c*(f.x-x)+s*(f.z-z)<0?-1:1
 const at=(along:number,back:number)=>{
  const k=side*(road.width*.5+back)
  return {x:x+c*k+s*along,z:z+s*k-c*along}
 }
 const free=(p:P,margin:number)=>!onLane(r,p.x,p.z,margin,road)&&
  !r.a.cell(p.x,p.z).towers.some(t=>t.base<2.55&&t.h>1.22&&inShape(p.x,p.z,t))
 let compact=false
 space:for(const dx of [-4.1,-2,0,2,4.1])for(const d of [1.23,2.33,3.19,4.41,5.17]){
  if(!free(at(dx,d),.72)){compact=true;break space}
 }
 const yaw=q-side*Math.PI*.5
 if(!compact)return {...at(0,2.243),yaw,compact}
 for(const along of [0,1.13,-1.13,2.27,-2.27]){
  const p=at(along,1.032)
  if(free(p,.461)&&free(at(along,1.617),.39))return {...p,yaw,compact}
 }
}
export function signalized(kind:number,road:Street){
 return kind===5||kind===0||kind===1&&road.width>10.16
}
export function axisSignal(dir:number){return Math.abs(Math.cos(dir+.143))>.70710678}
function markings(r:Roadbed,tile:Sector,b:Batch){
 const c=r.a.cell(tile.x,tile.z),used:P[]=[]
 for(const f of c.furniture){
  if(f.kind>1&&f.kind!==5)continue
  const j=postStreet(r,f.x,f.z,f.kind)
  if(!j||motorway(j.road)||j.d>1.84||j.road.width<3.3)continue
  const s=j.road,{x,y,z,yaw}=j
  const half=s.width*.5,one=!!(s.flags&8)
  if(used.some(q=>(x-q.x)**2+(z-q.z)**2<3.45**2))continue
  used.push({x,z})
  const cx=cos(yaw),sz=sin(yaw)
  const h=y-r.a.height.y(x,z)
  const p=(u:number,v:number,up:number):V=>{
   const xx=x+cx*u+sz*v,zz=z+sz*u-cx*v
   return [xx,r.a.height.y(xx,zz)+h+up,zz]
  }
  const put=(u:number,v:number,w:number,l:number,kind:number,height=.027,flip=false)=>{
   const k=flip?-1:1
   const a=u-w*.5*k,t=u+w*.5*k,c=v-l*.5*k,e=v+l*.5*k
   plane(b,p(a,c,height),p(t,c,height),p(t,e,height),p(a,e,height),info(w,1),kind,-w*.5,kind===34?0:-l*.5,w*.5,kind===34?l:l*.5)
  }
  if(f.kind===0){
   const degree=r.degrees.get(Math.round(x*5)+Math.round(z*5)*524288)||0
   if(s.kind<=2&&degree>2&&(s.index%5===1||s.index%5===4)){
    const w=Math.min(16,s.width*.934)
    put(0,0,w,w,33,.044)
   }
   continue
  }
  const crossing=signalized(f.kind,s)
  const stop=crossing?3.38:3.157
  put(0,0,s.width-.32,crossing?4:3.521,crossing?30:31,.054)
  if(one)put(0,-stop,s.width-.26,.326,32,.063)
  else for(const k of [-1,1])put(half*.5*k,k*stop,half-.14,.316,32,.063)
  if(crossing){
   const count=s.flags&7
   for(let i=0;i<count;i++){
    const shift=(i+.5-count/2)*laneWidth(s),rev=!one&&i>=count/2
    const k=rev?1:-1
    const q=p(shift,k*13.1,0)
    if(Math.abs(r.a.distanceToStreet(q[0],q[2],half+4.,arterial).d-Math.abs(shift))<1.042)
     put(shift,k*13.1,1.54,5.14,34,.066,rev)
   }
  }
  for(const k of [-1,1])if(!onLane(r,x+cx*k*(half+.71),z+sz*k*(half+.71),.1,s))put(k*(half+.533),0,.722,3.47,35,.178)
 }
}
export function avenues(streams:Streams,f:Fabric,r:Roadbed){
 const a=r.a
 const mat=f.make(highwayProgram)
 for(const band of [0,1,2]){
  const side=band===0?cellSide*2:cellSide
  const range=[[713,1070,1477,1915],[292,483,641,883],[110,163,275,396]][band]
  streams.layer(side,range,(chunk,tile)=>{
   const b=new Batch(),o=new Batch(),viaducts=new Batch(),below=new Batch()
   nearby(a,tile,s=>{
    const k=s.kind
    if(s.kind===7&&s.flags&16&&s.left>1245&&s.right<1415&&s.top>362&&s.bottom<525)return
    if(k===7&&s.left>15218&&s.right<15430&&s.top> -8286&&s.bottom< -8126)return
    // Underground decks never contribute to the horizon.
    const area=s.flags&32?1:k<=3||k===9||k>=10||r.raised(s)?0:k<=5?1:2
    if(band===area)stretch(r,s,b,viaducts,below,tile)
    if(band===2)walkways(r,s,b,o,tile)
   })
   if(band===2)markings(r,tile,b)
   chunk.static(b,mat,L.road,13)
   chunk.district(viaducts,f.standard,L.solid)
   chunk.district(below,f.standard,L.solid,0,false,534)
   chunk.district(o,f.standard,L.small)
  },.913,'road'+band)
 }
 return mat
}

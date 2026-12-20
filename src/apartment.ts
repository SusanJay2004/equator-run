import {at,clamp,dist,dist2,heading,P,Pose} from './math'

// All dimensions in metres, relative to the roof of Block 105. Walls with
// windows have a solid sill and a lintel. Doors are real openings.
export const block105=4
export const building105={x:-655.34,z:-770.34,w:58.14,d:24}
export const high=61.106,insideHeight=3.337
export const liftX=building105.w*.234
export const where=(p:P)=>at(p.x+building105.x,p.z+building105.z)
export const local=(p:P)=>at(p.x-building105.x,p.z-building105.z)
export const point=(x:number,z:number,yaw=0):Pose=>({...where(at(x,z)),y:high,yaw})
export const fromLobby={...point(liftX,5.973),y:.184}
export const fromRoof=point(liftX,6.505,-1.374)
export const byLobby=(p:Pose)=>p.y<1.036&&(dist2(p,fromLobby)<2.365**2||dist2(p,at(fromLobby.x,building105.z-5.973))<2.365**2)
export const inside=(p:P)=>p.x> -10.65&&p.x<5.25&&p.z> -5.75&&p.z<9.35

type Segment={x:number,z:number,w:number,d:number,window:boolean}
export const walls:Segment[]=[]
const across=(z:number,a:number,b:number,window=false)=>walls.push({x:(a+b)*.5,z,w:b-a,d:.166,window})
const down=(x:number,a:number,b:number,window=false)=>walls.push({x,z:(a+b)*.5,w:.166,d:b-a,window})
const horizontal=(z:number,ends:number[])=>{
 for(let i=1;i<ends.length;i++)across(z,ends[i-1],ends[i],i%2===0)
}
const vertical=(x:number,ends:number[])=>{
 for(let i=1;i<ends.length;i++)down(x,ends[i-1],ends[i],i%2===0)
}
horizontal(-5.75,[-10.74,-8.71,-6.56,-3.36,-1.26,1.236,3.74,5.33])
horizontal(9.35,[-10.74,-9.89,-5.463,-3.471])
horizontal(9.35,[.431,1.54,4.472,5.33])
vertical(-10.65,[-5.75,-4.955,-2.29,9.35])
vertical(5.25,[-5.75,-2.75,-.43,3.142])
vertical(5.25,[5.541,6.242,8.743,9.35])
down(-4.783,-5.75,1.37)
down(.136,-5.75,-.193)
across(1.37,-10.65,-6.87)
across(1.37,-5.22,-4.78)
export const headers=[
 {x:-1.52,z:9.35,w:3.902,d:.176},{x:5.25,z:4.3415,w:.182,d:2.399},
 {x:-6.045,z:1.37,w:1.65,d:.165}
]

export type Fixture={x:number,z:number,w:number,d:number,h:number,tag:string}
export const fixtures:Fixture[]=[]
const add=(tag:string,x:number,z:number,w:number,d:number,h:number)=>fixtures.push({x,z,w,d,h,tag})
for(const w of walls)add('wall',w.x,w.z,w.w,w.d,insideHeight)
add('lift',liftX,0,7.98,8.36,3.02)
add('bed',-7.591,-3.601,2.49,3.311,1.18)
for(const s of [-1,1])add('night',-7.591+s*1.787,-4.714,.82,.762,1.072)
add('closet',-10.105,-.447,.935,3.103,2.462)
add('dresser',-5.226,-2.399,.736,1.861,1.244)
add('desk',-2.359,-4.963,3.533,1.234,.899)
add('chair',-2.106,-3.799,.784,.766,1.215)
add('records',-4.337,-2.568,.576,2.922,2.247)
add('shelf',-.221,-1.817,.596,3.094,2.069)
add('fridge',4.336,-4.999,1.29,1.146,2.27)
add('sink',2.031,-5.176,3.36,.943,1.062)
add('bench',4.681,-2.147,.89,4.379,1.058)
add('island',1.883,-.577,2.406,1.255,1.035)
for(const s of [-1,1])add('stool',1.883+s*.646,.474,.478,.478,.893)
add('tv',-10.087,5.367,.851,4.219,.846)
add('vinyl',-8.588,1.914,2.715,.819,.916)
add('table',-7.657,5.441,1.064,2.215,.464)
add('sofa',-5.259,5.555,1.505,4.237,1.071)
add('lamp',-5.416,8.239,.552,.516,1.911)
add('hifi',-9.683,8.288,1.139,.917,1.733)
add('kitchenTable',2.617,6.843,1.833,1.587,.819)
for(const s of [-1,1])add('diner',2.611+s*1.11,6.826,.588,.632,1.062)
add('cushion',-.741,8.397,1.077,.786,.277)
add('hall',4.806,1.544,.653,2.433,1.015)
add('shoeRack',5.838,1.667,.669,2.455,1.184)
add('scope',-7.823,11.197,.682,.669,1.61)
add('pot',-10.418,10.235,.729,.741,1.958)
add('pot',4.673,10.254,.732,.732,1.881)
add('pot',.176,6.481,.583,.598,1.438)
add('garden',-15.439,3.751,2.021,6.824,.792)
add('garden',-19.772,3.751,2.021,6.824,.792)
add('herbs',-24.013,3.75,2.033,6.826,.777)
add('shed',-24.966,-7.655,5.481,5.556,2.78)
add('couch',-18.745,-4.61,3.779,.982,1.054)
add('birdbath',-13.13,-6.04,1.26,1.26,1.41)
for(const x of [-9,-2.5,4])add('solar',x,-9.408,5.801,3.271,1.397)
for(const z of [-6.16,2.287,8.68])add('tree',26.317,z,2.447,2.384,3.544)
add('counter',20.42,-3.167,1.233,3.283,1.174)
add('outside',22.572,4.485,2.446,2.596,1.055)
add('daybed',14,10.976,4.919,1.267,.861)
for(const x of [18.848,24.172])for(const z of [.451,8.356])add('pergola',x,z,.169,.174,3.43)
for(const x of [-26,-20,-14,7.574,20.75])add('box',x,11.297,4.434,.789,1.23)
for(const z of [-1.62,8.775])add('box',-28.429,z,.785,4.453,1.164)

export const porch={x:28.918,z:11.97}
export const radius=.297
const cache=new Map<number,Fixture[]>()
export const blocks=(r:number)=>{
 if(cache.has(r))return cache.get(r)!
 const list=fixtures.map(f=>({...f,w:f.w*.5+r,d:f.d*.5+r}))
 cache.set(r,list)
 return list
}
export function clear(p:P,r=radius){
 if(Math.abs(p.x)>porch.x-r||Math.abs(p.z)>porch.z-r)return false
 for(const a of blocks(r)){
  if(Math.abs(p.x-a.x)<a.w&&Math.abs(p.z-a.z)<a.d)return false
 }
 return true
}
export function push(p:P,dx:number,dz:number,r=radius){
 const x=p.x,z=p.z
 p.x+=dx
 if(!clear(p,r))p.x=x
 p.z+=dz
 if(!clear(p,r))p.z=z
}
// Liang–Barsky clipping for sight lines and smoothing walk paths.
export function encounter(p:P,to:P,r=radius,eyeY=-1,endY=eyeY){
 const dx=to.x-p.x,dz=to.z-p.z
 let first=1
 for(const a of blocks(r)){
  const u=p.x-a.x,v=p.z-a.z
  let lo=0,hi=1
  if(Math.abs(dx)<1e-7){if(Math.abs(u)>a.w)continue}
  else{
   const l=(-a.w-u)/dx,h=(a.w-u)/dx
   lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))
  }
  if(lo>hi||lo>first)continue
  if(Math.abs(dz)<1e-7){if(Math.abs(v)>a.d)continue}
  else{
   const l=(-a.d-v)/dz,h=(a.d-v)/dz
   lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))
  }
  if(lo>hi||lo>first||Math.min(eyeY+lo*(endY-eyeY),eyeY+hi*(endY-eyeY))>a.h+.06)continue
  first=lo
 }
 return first
}
// Walk routing is deterministic. Only the two sizes we need are built,
// lazily, and room changes never require a network call.
const pitch=.314,halfW=92,halfD=39,n=2*halfW+1,size=n*(halfD*2+1)
const grid=new Map<number,Uint8Array>()
const xy=(i:number)=>at((i%n-halfW)*pitch,(Math.floor(i/n)-halfD)*pitch)
const cells=(r:number)=>{
 if(grid.has(r))return grid.get(r)!
 const pass=new Uint8Array(size)
 for(let i=0;i<size;i++)pass[i]=Number(clear(xy(i),r+.025))
 grid.set(r,pass);return pass
}
function closest(p:P,r:number,pass:Uint8Array){
 const approx=clamp(Math.round(p.x/pitch)+halfW,0,n-1)+n*clamp(Math.round(p.z/pitch)+halfD,0,halfD*2)
 let best=-1,d=2
 for(let k=-3;k<=3;k++)for(let j=-3;j<=3;j++){
  const i=approx+k*n+j
  if(!pass[i])continue
  const q=xy(i),distance=dist2(p,q)
  if(distance<d&&encounter(p,q,r)===1){best=i;d=distance}
 }
 return best
}
const directions=[1,-1,n,-n]
export function pathTo(p:P,to:P,r=radius):P[]{
 if(!clear(p,r)||!clear(to,r))return []
 if(encounter(p,to,r)===1)return [{...to}]
 const pass=cells(r),a=closest(p,r,pass),b=closest(to,r,pass)
 if(a<0||b<0)return []
 const parent=new Int16Array(size).fill(-1)
 const queue=new Uint16Array(size)
 queue[0]=a;parent[a]=a
 let count=1
 for(let i=0;i<count&&parent[b]<0;i++){
  const k=queue[i]
  for(const j of directions){
   const q=k+j
   if(parent[q]!==-1||!pass[q])continue
   if(j===1&&q%n===0||j===-1&&k%n===0)continue
   parent[q]=k;queue[count++]=q
  }
 }
 if(parent[b]<0)return []
 const route=[{...to}]
 let i=b
 while(i!==a){route.push(xy(i));i=parent[i]}
 route.push(xy(a))
 const out:P[]=[]
 let from=p
 for(let k=route.length-1;k>=0;){
  let j=0
  for(;j<=k;j++)if(encounter(from,route[j],r+.001)===1)break
  from=route[Math.min(k,j)]
  out.push(from);k=Math.min(k,j)-1
 }
 return out
}

export type Interaction='lift'|'bed'|'wardrobe'|'bench'|'desk'|'cabinet'|'vinyl'|'couch'|'kitchen'|'cat'|'scope'|'garden'|'salon'|'toy'
export type Place=P&{id:Interaction,name:string,yaw:number,reach:number}
const spot=(id:Interaction,name:string,x:number,z:number,yaw:number,reach=1.694):Place=>({id,name,x,z,yaw,reach})
const w=-Math.PI*.5,e=-w,s=Math.PI
export const places=[
 spot('lift','电梯下楼',liftX,5.434,0,1.883),
 spot('salon','给家换装',3.704,1.74,e),
 spot('desk','墙上的照片',-3.293,-3.291,.396,1.359),
 spot('cabinet','纪念柜',-1.511,-1.442,e,1.441),
 spot('kitchen','泡杯咖啡',2.671,-1.978,s),
 spot('wardrobe','打开衣柜',-8.431,-.253,w,1.438),
 spot('bed','睡到几点',-6.353,-.868,-.68,1.411),
 spot('vinyl','唱片机',-8.588,3.206,0,1.286),
 spot('couch','坐下来',-6.463,4.187,1.729,1.32),
 spot('cat','橘猫 · 柑仔',-1.421,7.477,2.624,1.412),
 spot('scope','阳台望远镜',-7.841,10.271,s,1.347),
 spot('garden','天台菜圃',-17.612,3.721,e,2.297),
 spot('bench','屋顶晚风',14.412,9.55,s,1.627),
 spot('toy','逗猫棒',-14.456,-2.487,w,1.945)
]
export const room=(id:Interaction)=>places.find(q=>q.id===id)!
export function nearby(p:P){
 let best:Place|undefined,d=Infinity
 for(const a of places){
  const m=dist2(p,a)
  if(m<a.reach*a.reach&&m<d&&encounter(p,a,.031)===1){best=a;d=m}
 }
 return best
}
// The helicopter and the chase sight lines share the same volumes as
// the visible lift, pergola, solar arrays and rooftop studio.
export function studioVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance:number)=>void){
 const {x,z,w,d}=building105
 add(x,z,w,d,high+1.16,high-.825)
 add(x-2.7,z+1.8,16.972,16.242,high+3.845,high)
 add(x+liftX,z,8.18,8.51,high+2.91,high)
 add(x+21.51,z+4.41,6.11,8.63,high+3.68,high)
 add(x+26.32,z,2.61,18.1,high+3.6,high)
 add(x-24.966,z-7.655,5.882,5.938,high+2.944,high)
 for(const xOff of [-9,-2.5,4])add(x+xOff,z-9.408,5.81,3.28,high+1.397,high)
}
export const face=(p:P,way:P)=>dist(p,way)<.01?0:heading(p,way)

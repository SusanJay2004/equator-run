import './paper'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {MeshoptSimplifier as reduce} from 'meshoptimizer'
import {Batch,type BatchData,type SurfacePoint,type V,color} from '../../src/geometry'
import {palette} from '../../src/wardrobe'
import {TAU,lerp,clamp,smooth} from '../../src/math'
import {drape} from '../../src/sg/garment'
import {sculpt} from '../../src/sg/loft'
import {hair,material as M} from '../../src/seams'
import {npcLook} from '../../src/silhouette'
import {G} from '../../src/sg/bodies'
import {dressTraffic} from '../../src/sg/driverHead'
import {streetHair,eyewear} from '../../src/sg/streetHair'
import {cameo} from './cameo'
import {compact} from './grade'

// An occupant needs no per-character proxy, tick, texture set or extra
// material slot. The scene compiler seats a static variant of the actual
// pedestrian inside the vehicle's body mesh, before LODs are generated.
import {seatId,seatOutfit} from '../../src/sg/trafficSeats'
import {patrolPin} from '../../src/sg/resident'
export {seatId}
const skin:number[][]=JSON.parse(readFileSync(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData','Pigments.json'),'utf8'))
const swatch=Array.from({length:16},(_,i)=>{
 const c=palette((i+1)*89,(i*5+9)%12).slice()
 const rgb=skin[i].map(f=>Math.round(255*(f*.915)**(1/2.2)))
 c[7]=rgb[0]*65536+rgb[1]*256+rgb[2]
 if([2,4,9,14].includes(i))c[6]=i===14?0x807976:i===4?0x514c50:0x363034
 return c
})
const style=(id:number,passenger:boolean)=>{
 const i=seatId(id,passenger),c=swatch[i]
 return {form:i,hair:c[6],skin:c[7]}
}
type Entry={mesh:BatchData,points:SurfacePoint[]}
function portrait(mesh:BatchData,i:number,skinPiece:boolean):Entry{
 const {coords:c,dirs:d,tags:t}=mesh
 const points:SurfacePoint[]=[]
 const sw=swatch[i]
 for(let v=0;v<c.length/5;v++){
  const n:V=[d[v*3]/127,d[v*3+1]/127,d[v*3+2]/127]
  const p:V=[c[v*5],c[v*5+1],c[v*5+2]]
  const src=t[v*4]*65536+t[v*4+1]*256+t[v*4+2]
  const ink=color(!skinPiece&&src>=256&&src<=265?sw[src-256]:src)
  if(skinPiece)t[v*4+3]=140+i
  else{
   const m=t[v*4+3]
   t[v*4+3]=m===M.hair?G.groom:m===M.metal?G.pins:m===M.glass?G.lens:
     m===M.face?G.grip:m===M.glow?G.interior:G.shirt
  }
  points.push({p,n,c:ink,u:c[v*5+3],v:c[v*5+4]})
 }
 return {mesh,points}
}
// On a side view through a bus window a simplified full groom left
// disconnected tufts. Give the cut one continuous crown and a turned
// hem, plus tapered raised locks following the curve of the head.
function passengerHair(style:number,id:number){
 const b=new Batch()
 if(style===7||style===1){
  const long=style===7,sign=id===5?1:-1
  const cut=drape([[-89,98,106,31],[-55,111,121,22],[-20,109,121,21],
   [16,103,119,18],[74,98,121,7],[121,94,124,5],[161,88,117,1],
   [184,80,105,-1],[204,67,85,-4],[219,46,59,-4],[225,25,33,-3],[228,1,1,-3]],
   0,(a,h)=>1.41*Math.sin(23*a+h*.024)+1.2*Math.cos(15*a-h*.033))
  const edge=(a:number)=>{
   const arc=Math.acos(clamp(Math.cos(a),-1,1))
   const bang=171-19*smooth(.22,.88,arc)-9*Math.sin(4*a*sign)
   const ends=(long?-58:10)+6*Math.cos(a)+5*Math.sin(9*a)+4*Math.cos(17*a)
   return lerp(bang,ends,smooth(.645,1.152,arc))
  }
  const comb=(a:number,t:number,r:number,tip=0)=>{
   const y=lerp(edge(a)-tip,228,Math.sin(t*Math.PI*.5))
   const curl=.081*Math.sin(a*3)*Math.max(0,1-y/83)
   const part=sign*.173*smooth(154,223,y)
   return cut(a+curl+part,y,r-9*(1-t)**9)
  }
  sculpt(b,(u,t)=>comb(TAU*u,t,0),44,13,hair,M.hair,true)
  for(let j=0;j<26;j++){
   const a=TAU*(j+.5)/26,reach=.53+.21*Math.sin(j*3.17)**2
   sculpt(b,(u,t)=>{
    const v=u*2-1,swell=Math.sin(t*Math.PI)
    const angle=a+v*(.041+.075*swell)+sign*.096*(1-t)
    return comb(angle,reach*t,1.57+3*swell-3.25*v*v-4*t**6,(1-v*v)*(3+7*Math.sin(j*5)**2))
   },2,6,hair,M.hair,true)
  }
 }else if(style===10){
  const curls=drape([[124,75,103,5],[156,83,115,6],[186,76,102,3],[209,58,79,2],
    [224,32,49,3],[231,1,2,4]],0,(a,h)=>1.76*Math.cos(h*.247+9*a)+1.87*Math.sin(21*a+h*.215))
  sculpt(b,(u,v)=>{
   const a=u*TAU,low=139+36*Math.cos(a)+2.5*Math.cos(9*a)
   return curls(a,lerp(Math.max(125,low),230.89,v),1-3*(1-v)**5)
  },20,6,hair,M.hair,true)
 }
 return b.count?b.pack(true):undefined
}
const loaded=new Map<number,Entry[][]>()
function actor(i:number,patrol:boolean){
 const key=i+(patrol?16:0)
 const prev=loaded.get(key)
 if(prev)return prev
 const look=npcLook(seatOutfit(patrol?6:0,i),2)
 const layer=passengerHair(look.style,i)
 const rims=new Batch()
 eyewear(rims,i,true)
 // Tag the shared layers once. A repeated conversion would interpret
 // the traffic hair and metal slots as pedestrian clothing.
 const common:Entry[]=[]
 if(rims.count)common.push(portrait(rims.pack(),i,false))
 if(layer)common.push(portrait(layer,i,false))
 const head=cameo(i,1334)
 const levels=[0,1].map(lite=>[portrait(head[lite].parts[0].mesh,i,true),...common])
 if(look.style!==1&&look.style!==7){
  const b=new Batch()
  streetHair(b,look,undefined,false)
  if(patrol)patrolPin(b)
  const base=b.pack(),{coords,dirs,tags,indices}=base
  if(patrol)for(let j=0;j<tags.length;j+=4){
   const dye=tags[j]*65536+tags[j+1]*256+tags[j+2]
   if(dye===0x100||dye===0x101)tags.set([33,50,77],j)
  }
  const attr=new Float32Array(coords.length/5*4)
  for(let v=0;v<attr.length/4;v++){
   attr[4*v+3]=tags[4*v+3]
   for(let u=0;u<3;u++)attr[v*4+u]=dirs[v*3+u]/127
  }
  for(const lite of [0,1]){
   const limit=lite?(rims.count?1320:1690):3820
   const [result]=reduce.simplifyWithAttributes(Uint32Array.from(indices),coords,5,
    attr,4,[.0041,.0041,.0041,.0086],null,Math.min(indices.length,limit*3),lite?.042:.023,
    ['Prune','Permissive','RegularizeLight','ErrorAbsolute'])
   const {mesh}=compact(base,result)
   for(let j=0;j<mesh.indices.length;j+=3){
    // A new triangle produced on a seam must have a single material.
    const a=mesh.indices[j],b=mesh.indices[j+1],c=mesh.indices[j+2]
    if(mesh.tags[a*4+3]!==mesh.tags[b*4+3]||mesh.tags[a*4+3]!==mesh.tags[c*4+3])
     throw Error('passenger accessory crossed seam '+i)
   }
   levels[lite].push(portrait(mesh,i,false))
  }
 }
 loaded.set(key,levels)
 return levels
}

function draw(b:Batch,id:number,lite:boolean,nod=0){
 const i=seatId(id,lite)
 const entries=actor(i,!lite&&id===6)[+lite]
 // Tilt the face and hair together around the upper cervical joint.
 // Never rotate cached vertices in place, even on a repeated bus route.
 const c=Math.cos(nod),s=Math.sin(nod)
 const pitch=([x,y,z]:V):V=>[x,c*y-s*z,s*y+c*z]
 for(const {points:base,mesh:{indices,tags}} of entries){
  const points=nod?base.map(v=>({...v,p:pitch(v.p),n:pitch(v.n)})):base
  for(let j=0;j<indices.length;j+=3){
   const a=indices[j]
   b.patch(points[a],points[indices[j+1]],points[indices[j+2]],tags[a*4+3])
  }
 }
 const tone=swatch[i][7]
 // Blend the bottom of the portrait into the lower tunic.
 b.cyl(0,-.069,.013,i%2?.038:.042,.077,tone,G.grip,14,.034)
}
export async function riders(){
 await reduce.ready
 dressTraffic({style,draw})
}

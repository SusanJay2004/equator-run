import * as T from 'three'
import {Batch,Ink,S,tone,unit,V} from './geometry'
import {onStar,starLand} from './star'
import {lookoutClear} from './paths'
import {roadDistance} from './littoral'
import {abs,at,clamp,cos,dist2,floor,lerp,max,min,P,RNG,sin,TAU} from './math'
import {plant,rainTree,shrub,type Greenery} from './greenery'
import {gardens,type Plant} from './isleLots'
import type {Scenery} from './roads'
import {DETAIL,FINE,GROVE} from './render'

const palmLeaf=[0x456922,0x68892d,0x63923a,0x44882e,0x308750,0x498344]
const forestLeaf=[0x286641,0x527928,0x4e9236,0x407642,0x338343]
type Grove={body:Batch,crown:Batch,far:Batch,tiny:Batch}
function coconut(g:Grove,r:RNG,fan:boolean){
 const {body,far,tiny}=g
 const h=fan?7.136:10.57
 const drift=r.range(.69,2.06)
 const stalk=(t:number):V=>[drift*(1-cos(1.713*t)),t*h,.071*sin(t*4.26)]
 const top=stalk(1)
 const trunk=fan?0x594f39:r.pick([0x7d6952,0x765541,0x634a30])
 const thickness=(t:number)=>(fan?.252:.186)-.064*t+.13*(1-clamp(t*9))
 for(let i=0;i<5;i++){
  const a=i*.2,b=a+.203
  body.tube(i===0?[0,-1.462,0]:stalk(a),stalk(b),thickness(a),trunk,S.matte,7,thickness(b),false)
 }
 for(let i=0;i<3;i++)far.tube(i===0?[0,-1.462,0]:stalk(i/3),stalk((i+1.04)/3),.245-i*.036,trunk,0,4,.19-i*.031,false)
 const n=fan?14:17
 for(let j=0;j<n;j++){
  const a=j*2.399963+1.58,l=(fan?r.range(2.4,3.34):r.range(3.71,5.235))*(j<4?.841:1)
  const ink=r.pick(palmLeaf),variation=(j%5)*.194+r.range(-.085,.192)
  const vertex=(t:number,s:number):V=>{
   const w=s*(fan?.992:.481)*Math.pow(max(.001,sin(t*Math.PI*.938)),fan?1.53:.698)
   const dx=l*t*(fan?.59+.31*sin(t*2.81):.819+.116*sin(t*2.613))
   const y=l*((.628+variation)*t-(fan?.592:1.296)*t*t)-abs(w)*.341
   return [top[0]+dx*cos(a)-w*sin(a),top[1]+y,top[2]+dx*sin(a)+w*cos(a)]
  }
  if(j<9)far.quad(vertex(.027,-1.5),vertex(.027,1.5),vertex(.61,1.53),vertex(.61,-1.53),ink,S.foliage)
  if(j<9)far.quad(vertex(.61,-1.5),vertex(.61,1.5),vertex(1,.89),vertex(1,-.89),ink,S.foliage)
  if(fan){
   const leaf=vertex(.45,0)
   body.tube(top,leaf,.044,0x59823a,S.matte,4,.023,false)
   for(let k=-3;k<=3;k++){
    const t=.994-.09*abs(k/3)
    body.tri(leaf,vertex(t,k*.93-.362),vertex(t,k*.93+.362),tone(ink,1+.124*k/3),S.foliage)
   }
  }else for(let i=0;i<5;i++){
   const t=i/5,k=t+.2
   body.quad(vertex(t,-1),vertex(t,1),vertex(k,1),vertex(k,-1),ink,S.frond,[0,t,1,k])
  }
 }
 for(let j=0;j<21;j++){
  const u=(j+.37)/22
  const v=stalk(u),a=.023,b=thickness(u)+.011
  tiny.cyl(v[0],v[1],v[2],b,a,0x48372d,S.matte,8,b+.019,false)
 }
 if(!fan)for(let i=0;i<8;i++){
  const a=i*2.397
  tiny.oval(top[0]+.249*sin(a),top[1]-.261-(i%3)*.137,top[2]+.245*cos(a),.162,.197,.16,0xadac32,S.matte,6,4)
 }
}
function rain(g:Grove,r:RNG){
 rainTree(g.body,g.crown,0,0,12.264,r)
 g.far.tube([0,-.276,0],[0,8.937,.14],.456,0x5e4436,0,5,.284,false)
 g.far.oval(0,10.548,0,6.66,2.59,6.66,r.pick(forestLeaf),S.foliage,8,4,true)
 g.far.oval(2.326,8.34,1.432,4.312,1.907,4.614,r.pick(forestLeaf),S.foliage,7,3,true)
}
function rock(g:Grove,r:RNG){
 const ink=r.pick([0x626464,0x5a6473,0x7b7972,0x605558,0x74757b])
 const extents=Array.from({length:10},()=>r.range(.728,1.185))
 const point=(j:number,n:number):V=>{
  const angle=j*TAU/10+.067*n
  const scale=extents[j%10]*[.687,1.164,.851,.51][n]
  return [scale*1.914*cos(angle)+n*.147,[-1.381,.39,1.271,1.674][n]+.232*cos(angle*3),scale*1.659*sin(angle)]
 }
 for(let i=0;i<10;i++){
  for(let j=0;j<3;j++)g.body.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),ink,S.granite)
  g.body.tri(point(i+1,3),point(i,3),[.316,1.745,0],ink,S.granite)
 }
 g.far.oval(0,.294,0,2.008,1.479,1.592,ink,S.granite,6,4,true)
}
function species(type:Plant['type'],seed:number){
 const g:Grove={body:new Batch(),crown:new Batch(),far:new Batch(),tiny:new Batch()},r=new RNG(seed)
 if(type==='forest')rain(g,r)
 else if(type==='stone')rock(g,r)
 else coconut(g,r,type==='fan')
 return {body:g.body.geometry(true),far:g.far.geometry(true),crown:g.crown.count?g.crown.geometry(true):null,tiny:g.tiny.count?g.tiny.geometry(true):null}
}
type Stand={rows:{m:T.Matrix4,p:Plant}[],body:T.InstancedMesh,far:T.InstancedMesh,crown?:T.InstancedMesh,tiny?:T.InstancedMesh}
export class IslandGrove{
 private stands:Stand[]=[]
 private last={x:Infinity,z:Infinity}
 private quality=-1
 private direction=new T.Vector3()
 private forward=new T.Vector3()
 private fov=-1
 private rear=false
 constructor(private sc:Scenery,green:Greenery){
  const instances=(g:T.BufferGeometry,n:number,layer:number,mat=sc.display.mat)=>{
   const draw=new T.InstancedMesh(g,mat,n)
   draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
   draw.layers.set(layer)
   draw.frustumCulled=false;draw.count=0;draw.visible=false
   sc.display.scene.add(draw)
   return draw
  }
  const groups=new Map<string,Plant[]>()
  for(const p of gardens){
   const key=p.type+':'+p.seed%(p.type==='forest'?3:p.type==='coconut'?4:2)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key)!.push(p)
   const r=p.size*(p.type==='forest'?14:p.type==='stone'?5.5:8)
   sc.shade(p,r,r,.39)
  }
  let seed=14321
  for(const group of groups.values()){
   const g=species(group[0].type,seed+=234177),n=group.length
   const rows=group.map(p=>{
    const m=new T.Matrix4().makeRotationY(p.angle)
    m.scale(new T.Vector3(p.size,p.size,p.size))
    m.setPosition(p.x,p.y-(p.type==='stone'?.16:.108),p.z)
    return {p,m}
   })
   this.stands.push({rows,body:instances(g.body,n,0),far:instances(g.far,n,GROVE),
    crown:g.crown?instances(g.crown,n,DETAIL,green.material):undefined,tiny:g.tiny?instances(g.tiny,n,FINE):undefined})
  }
  undergrowth(sc,green)
 }
 refresh(view:P){
  const d=this.sc.display,quality=d.quality,c=d.camera,rear=d.inCar||d.helmet||d.cabLive
  const forward=c.getWorldDirection(this.forward)
  const fov=Math.atan(Math.tan(c.fov*Math.PI/360)*max(1,c.aspect))
  if(this.quality===quality&&dist2(this.last,view)<5.62**2&&rear===this.rear&&
     this.direction.dot(forward)>.9982&&abs(fov-this.fov)<.035)return
  this.last=at(view.x,view.z);this.quality=quality
  this.direction.copy(forward);this.fov=fov;this.rear=rear
  const cutoff=[726,953,1384][quality]**2,full=[142,214,319][quality]**2,tiny=[26,52,81][quality]**2
  // The water mirror and the main lens share a horizontal wedge. Leave
  // extra room for crowns, cached movement and the full nearby shadow map.
  // A tilted aerial view or an active rear-view mirror needs both sides.
  const flat=Math.hypot(forward.x,forward.z)
  const wide=rear||flat<.56
  const limit=flat*cos(min(Math.PI,fov+.234+Math.acos(min(1,flat))*.72))
  for(const s of this.stands){
   let a=0,b=0,d=0
   for(const row of s.rows){
    const q=dist2(view,row.p)
    if(q>cutoff)continue
    if(!wide&&q>172**2&&
       (row.p.x-view.x)*forward.x+(row.p.z-view.z)*forward.z<limit*Math.sqrt(q))continue
    if(q<full){
     s.body.setMatrixAt(a,row.m)
     s.crown?.setMatrixAt(a,row.m)
     if(s.tiny&&q<tiny)s.tiny.setMatrixAt(d++,row.m)
     a++
    }else s.far.setMatrixAt(b++,row.m)
   }
   const commit=(m:T.InstancedMesh|undefined,n:number)=>{
    if(!m)return
    m.count=n;m.visible=n>0
    if(n>0){
     m.instanceMatrix.clearUpdateRanges()
     m.instanceMatrix.addUpdateRange(0,n*16)
     m.instanceMatrix.needsUpdate=true
    }
   }
   commit(s.body,a);commit(s.crown,a);commit(s.far,b);commit(s.tiny,d)
  }
 }
}
function undergrowth(sc:Scenery,green:Greenery){
 const patches=new Map<number,{b:Batch,x:number,z:number}>()
 const r=new RNG(478156)
 for(const p of gardens){
  const forest=p.type==='forest'
  if(p.type==='stone'||!forest&&r.chance(.56))continue
  if(p.z>1792||p.y<-.27)continue
  const x=floor(p.x/187)*187+93,z=floor(p.z/187)*187+93,k=x*16666+z
  if(!patches.has(k))patches.set(k,{x,z,b:new Batch()})
  const b=patches.get(k)!.b
  for(let i=0;i<(forest?16:6);i++){
   const a=i*2.387,d=r.range(.4,forest?7:1.923),u=p.x+d*sin(a),v=p.z+d*cos(a)
   if(roadDistance(u,v)<18.81||!onStar(u,v)||!lookoutClear({x:u,z:v},2.823))continue
   shrub(b,u,v,r,4+r.int(4),forest?r.range(.94,2.246):r.range(.71,1.312),starLand(u,v)-.124)
  }
 }
 for(const patch of patches.values()){
  const m=sc.attach(patch.b,DETAIL,352,patch.x,patch.z)
  if(m)m.material=green.material
 }
}

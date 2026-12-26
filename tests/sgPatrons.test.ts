import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {type Place,roomLabel} from '../src/sg/doorways'
import {floorPlan,canStand} from '../src/sg/street/plan'
import {seating,wardrobe} from '../src/sg/street/seating'
import {makeDisplay,displayBuffers,assemble} from '../src/sg/street/fittings'
import {posePatron} from '../src/sg/street/patrons'
import {Performer} from '../src/sg/performer'
import {unpackFaces} from '../src/sg/facialMesh'
import {M} from '../src/sg/costume'
import {tailoring} from '../src/sg/attire'
import {B,C,Cut} from '../src/sg/cut'

function room(place:Place,i:number){
 return floorPlan({x:-44,y:0,z:612,yaw:1.995,kind:'retail',title:'RICE',interior:3,
  id:'room-'+i,span:[4.2,7.7,14,19][i%4],seed:(i*1746547439)>>>0,floor:5,height:30},place)
}
test('seats face their own table, stay off private sofas and leave the public aisle clear',()=>{
 const sides=new Set<number>(),models=new Set<number>()
 for(const place of Object.keys(roomLabel) as Place[])for(let i=0;i<160;i++){
  const p=room(place,i),people=seating(p),dining=place==='restaurant'||place==='cafe'
  sides.add(p.side)
  assert.equal(people.length,dining?3:place==='lobby'?1:place==='hotel'?2:0)
  const ids=new Set<number>()
  for(const seat of people){
   const q=p.parts[seat.index],x=q.x-seat.x,z=q.z-seat.z
   const dx=-Math.sin(seat.yaw),dz=-Math.cos(seat.yaw)
   assert.ok(['sofa','booth','table'].includes(q.id))
   if(q.id!=='sofa'){
    assert.ok(x*dx+z*dz>.61)
    assert.ok(Math.abs(x*dz-z*dx)<.145)
   }
   const {id}=wardrobe(p,seat)
   models.add(id);ids.add(id)
   assert.ok(!canStand(p,seat.x,seat.z))
   assert.ok(!canStand(p,seat.x+dx*.55,seat.z+dz*.55,.185))
  }
  assert.equal(ids.size,people.length)
  if(dining)assert.ok(people[0].index===people[1].index&&people[2].index!==people[0].index)
  for(let z=-.58;z> -4;z-=.144)assert.ok(canStand(p,0,z,.31))
 }
 assert.equal(sides.size,2);assert.equal(models.size,4)
})
test('transferred patrons have separate skeletons, feet planted and elbows clear of the table',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const f={standard:new T.MeshBasicMaterial(),d:{u:{},maps:{complexions:new T.Texture()}}} as any,w={map:new Map()} as any
 const s=new T.Vector3()
 for(const [place,i] of [['restaurant',0],['hotel',2],['cafe',7]] as const){
  const p=room(place,i),parcel=makeDisplay(p,data),parts=displayBuffers(parcel)
  const fit=assemble(structuredClone(parcel,{transfer:parts}))
  assert.ok(parts.every(b=>!b.byteLength))
  const seats=seating(p)
  assert.equal(fit.patrons.length,seats.length)
  for(const [j,seat] of seats.entries()){
   const {id,style}=wardrobe(p,seat)
   const m=new Performer(id,f,w,data,true,style,undefined,fit.patrons[j])
   const item=new T.Object3D()
   const first=new T.Vector3()
   let travel=0
   for(let frame=0;frame<=100;frame++){
    posePatron(m,seat,frame*.115,item)
    m.group.updateMatrixWorld(true)
    for(const bone of m.flex)assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
    const hand=m.flex[B.wristR].getWorldPosition(s)
    if(frame===0)first.copy(hand)
    travel=Math.max(travel,hand.distanceTo(first))
    if(seat.job!=='conversation'){
     const left=m.flex[B.wristL].getWorldPosition(new T.Vector3())
     assert.ok(hand.x-left.x>.123,'handheld prop crossed both wrists: '+(hand.x-left.x))
     assert.ok(Math.abs(hand.z-left.z)<.067)
    }
    for(const k of [0,1]){
     const foot=m.flex[B.ankleL+k*3].getWorldPosition(s)
     assert.ok(Math.abs(foot.y/m.scale-.107)<.008,JSON.stringify({id,foot}))
     const knee=m.flex[B.kneeL+k*3].getWorldPosition(s)
     assert.ok(knee.y>.43&&knee.y<.628)
     if(seat.kind!=='sofa')for(const j of [B.elbowL,B.wristL]){
      const joint=m.flex[j+k*4].getWorldPosition(s)
      if(joint.z<-(seat.edge-.056))assert.ok(joint.y>.841,JSON.stringify({seat,joint,id,j}))
     }
    }
   }
   assert.ok(travel>.009)
   m.dispose()
  }
 }
})
test('tied-back hair follows both guest hairlines and the shirt stops below the jaw',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const f={standard:new T.MeshBasicMaterial(),d:{u:{},maps:{complexions:new T.Texture()}}} as any,w={map:new Map()} as any
 const p=room('lobby',0),{style}=wardrobe(p,seating(p)[0])
 for(const id of [0,2])for(const n of [0,4]){
  const actor=new Performer(id,f,w,data,true,{...style,n})
  try{
   const model=actor.face.meshes[1].geometry,hair=model.getAttribute('position')
   const mat=model.getAttribute('surface')
   const spans=new Set<number>()
   let apex=0
   for(let i=0;i<hair.count;i++)if(mat.getX(i)===M.hair){
    const x=hair.getX(i),y=hair.getY(i),z=hair.getZ(i)
    if(Math.abs(x)<.03&&Math.abs(z)<.027)apex=Math.max(y,apex)
    if(Math.abs(x)<.051&&y>.151&&y<.181&&z<-.058)spans.add(Math.round(x*100))
   }
   assert.ok(apex>.219&&spans.size>8,JSON.stringify({apex,spans:spans.size,id,n}))
   const body=actor.body.geometry,point=body.getAttribute('position'),fabric=body.getAttribute('surface')
   let top=0
   for(let i=0;i<point.count;i++)if(fabric.getX(i)===C.skin)top=Math.max(point.getY(i),top)
   assert.ok(top<1.575&&top>=1.549,'jawline crossed by neck panel at '+top)
  }finally{actor.dispose()}
 }
})
test('short sleeves have a single mesh from fingertip to cuff and no open wrist seam',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const p=room('cafe',3),{style}=wardrobe(p,seating(p)[0])
 for(const id of [0,1]){
  const c=new Cut(id,true)
  tailoring(c,data,{...style,n:1})
  const gloves=c.parts.filter(t=>t.part==='glove')
  assert.equal(gloves.length,2)
  for(const {g} of gloves){
   const pos=g.getAttribute('position'),index=g.index!.array
   const seam=new Set<number>()
   for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
    const a=index[i+j],b=index[i+(j+1)%3]
    if(!seam.delete(b*pos.count+a))seam.add(a*pos.count+b)
   }
   assert.equal(seam.size,20)
   for(const key of seam)assert.ok(pos.getY(key%pos.count)>1.26,'open forearm seam')
   assert.ok([...pos.array].every(Number.isFinite))
  }
 }
})

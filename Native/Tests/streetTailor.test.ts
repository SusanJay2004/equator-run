import test from 'node:test'
import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {outfit} from '../Forge/outfit'

test('all sixteen close street patterns have an unbroken collar facing, bound fingers and adjustable luggage',()=>{
 for(let id=0;id<16;id++){
  const {bones,parts:[{mesh,binding}]}=outfit(id,2)
  const {coords,tags}=mesh
  assert.equal(bones.length,24)
  const facing=new Set<number>()
  let slider=0
  for(let i=0;i<tags.length/4;i++){
   const k=tags[4*i+3],j=i*5,x=coords[j],y=coords[j+1]-.877,z=coords[j+2]
   if(k===43){
    assert.ok(y>.45&&y<.53)
    assert.ok(Math.abs(x)<.149&&Math.abs(z)<.105)
    facing.add(Math.floor(16+Math.atan2(x,-z)*16/Math.PI)%32)
   }
   if(k===44)slider++
   let total=0
   for(let n=4*i;n<4*i+4;n++){
    total+=binding!.weights[n]
    assert.ok(binding!.joints[n]<bones.length)
   }
   assert.ok(Math.abs(total-1)<1e-5)
  }
  assert.ok(facing.size>=31,'open neckline '+id+' at '+facing.size+'/32 sectors')
  if([0,2,13].includes(id))assert.ok(slider>120,'unthreaded strap '+id)
  assert.ok(coords.every(Number.isFinite))
 }
})

test('tailored jacket overlaps its waistband without the skirt piercing its outer panels',()=>{
 const {parts:[{mesh:{coords:c,tags,indices}}]}=outfit(5,2)
 // At each cross-section cast a ring of radial rays into the exported
 // triangles. Compare the two fabrics, including the sides and back.
 const check=new Map<number,number[]>()
 const from=(i:number)=>new Vector3().fromArray(c,i*5)
 const point=new Vector3()
 for(const h of [-.031,-.012,.012,.043,.069]){
  const origin=new Vector3(0,.877+h,0)
  const rays=Array.from({length:48},(_,i)=>{
   const a=(i+.31)*Math.PI/24
   return new Ray(origin,new Vector3(Math.sin(a),0,-Math.cos(a)))
  })
  check.clear()
  for(let i=0;i<indices.length;i+=3){
   const kind=tags[4*indices[i]+3]
   if(kind!==30&&kind!==31)continue
   const a=from(indices[i]),b=from(indices[i+1]),d=from(indices[i+2])
   if(Math.min(a.y,b.y,d.y)>origin.y||Math.max(a.y,b.y,d.y)<origin.y)continue
   if(!check.has(kind))check.set(kind,rays.map(()=>0))
   const ring=check.get(kind)!
   for(let k=0;k<rays.length;k++)if(rays[k].intersectTriangle(a,b,d,false,point)){
    const reach=point.distanceTo(origin)
    if(reach<.196)ring[k]=Math.max(ring[k],reach)
   }
  }
  const outside=check.get(30)!,inside=check.get(31)!
  for(let k=0;k<48;k++){
   assert.ok(inside[k]>.085,'missing inner panel')
   assert.ok(outside[k]-inside[k]>.0025,'fabric clearance at '+h+' / '+k+' = '+(outside[k]-inside[k]))
  }
 }
})

import {Parade,type Walker} from '../../src/sg/parade'
import type {GroundContacts} from '../../src/sg/contacts'
import {npcLook} from '../../src/silhouette'

test('wrists clear the sewn front panels while bringing hands together or reaching for a strap',()=>{
 const rig=new Parade(),contact={put(){}} as unknown as GroundContacts
 const sector=(x:number,z:number)=>Math.round((Math.atan2(x,-z)+Math.PI)*108/Math.PI)
 let measured=0
 for(const [model,seed] of [[8,3406],[13,5410],[2,1001],[0,197],[15,6219],[6,2614],[7,3016],[3,1412],[4,1809]]){
  const p:Walker={speed:0,x:0,y:0,z:0,yaw:0,seed,style:model,look:0,phase:0}
  const {femme}=npcLook(model,2)
  const {mesh:{coords:c,tags},binding}=outfit(model,2).parts[0]
  const envelope=Array.from({length:57},()=>new Float32Array(216))
  // Cylindrical distance field in the joint's rest space. Sample the
  // shirt and coat surfaces, excluding the buckle, bag and accessories.
  for(let j=0;j<c.length/5;j++){
   if(binding!.joints[4*j]!==1)continue
   const x=c[j*5],y=c[5*j+1]-.877,z=c[5*j+2],k=tags[j*4+3]
   if(y<-.08||y>.458||![30,31,32,33,39,40,41,42].includes(k)||model===0&&k===31)continue
   const v=sector(x,z),h=Math.round(100*y)+9
   for(let a=-1;a<=1;a++)for(let b=-2;b<=2;b++){
    const w=(v+b+216)%216,d=envelope[h+a]
    d[w]=Math.max(d[w],Math.hypot(x,z))
   }
  }
  const a=rig.data
  for(let frame=0;frame<720;frame+=4){
   rig.pose(p,0,model,2,frame/60,contact,0)
   const scale=a[0]**2+a[4]**2+a[8]**2
   for(const j of [5,9]){
    const local=(i:number,d:number)=>{
     let r=0
     for(let n=0;n<=8;n+=4)r+=a[n+i]*(a[j*12+n+3]-d*a[j*12+n+1]-a[n+3])
     return r/scale
    }
    if(local(1,.303)<.045)continue
    for(let l=0;l<=25;l++){
     const d=l*.012,x=local(0,d),y=local(1,d),z=local(2,d)
     const rim=envelope[Math.round(100*y)+9]?.[sector(x,z)%216]
     if(!rim)continue
     const r=(l<2?.047:l<16?.041:l<21?.029:.034)*(femme?.91:1)
     const gap=Math.hypot(x,z)-rim-r
     assert.ok(gap>-.008,'sleeve through jacket '+[model,frame,l,gap])
     measured++
    }
   }
  }
 }
 assert.ok(measured>19000,'insufficient sleeve samples '+measured)
})

test('commuter bags have a sewn base and a closed zip below the shoulder strap',()=>{
 for(const style of [0,2,13]){
  const {mesh:{coords:c,tags,indices}}=outfit(style,2).parts[0]
  const h=.877+(style===0?.157:.134),side=style===13?1:-1
  const p=new Vector3(),v=(n:number)=>new Vector3(c[5*n],c[5*n+1],c[5*n+2])
  for(const dx of [-.029,0,.029]){
   const ray=new Ray(new Vector3(side*(.12+dx),h+.17,-.101),new Vector3(0,-1,0))
   let lid=false,base=false
   for(let i=0;i<indices.length;i+=3){
    if(tags[4*indices[i]+3]!==31)continue
    if(!ray.intersectTriangle(v(indices[i]),v(indices[i+1]),v(indices[i+2]),false,p))continue
    if(p.y-h>.042&&p.y-h<.097)lid=true
    if(h-p.y>.041&&h-p.y<.098)base=true
   }
   assert.ok(lid&&base,'open satchel '+[style,dx,lid,base])
  }
 }
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Cut,C} from '../src/sg/cut'
import {unpackFaces} from '../src/sg/facialMesh'
import {jacket} from '../src/sg/jacket'
import {trousers} from '../src/sg/trousers'
import type {Lettering} from '../src/sg/wordmarks'
const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const words={map:new Map()} as unknown as Lettering

test('The folded hood, sling, high boot and split tail have separate silhouettes at both distances',()=>{
 for(const fine of [false,true]){
  for(let id=0;id<4;id++){
   const cut=new Cut(id,fine)
   jacket(cut,words,data);trousers(cut)
   const g=cut.bind(),p=g.getAttribute('position'),code=g.getAttribute('surface')
   const weights=g.getAttribute('skinWeight'),bone=g.getAttribute('skinIndex')
   let hood=0,pouch=0,calf=0,tail=0,clasp=0
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j),k=code.getX(j)
    assert.ok(Number.isFinite(x+y+z)&&Math.abs(x)<.305&&z<.245&&z>-.244)
    assert.ok(Math.abs(weights.getX(j)+weights.getY(j)-1)<.0001&&bone.getX(j)<cut.rig.length&&bone.getY(j)<cut.rig.length)
    if(y>1.35&&y<1.54&&z>.165&&Math.abs(x)<.095)hood++
    if(y>1.111&&y<1.265&&z>.177&&Math.abs(x)<.108)pouch++
    if(y>.211&&y<.444&&k===C.leather&&Math.abs(x)>.14)calf++
    if(y<.848&&[19,20].includes(bone.getX(j)))tail++
    if(y<.85&&y>.694&&Math.abs(x)>.174&&k===C.glow)clasp++
   }
   if(id===0)assert.ok(clasp>3,'light on the outside thigh pocket')
   if(id===1)assert.ok(hood>75&&pouch>131,'folded hood and sling '+[hood,pouch])
   if(id===2)assert.ok(calf>236,'leather shaft '+calf)
   assert.equal(tail>340,id===3)
   g.dispose()
  }
 }
})
import * as T from 'three'
import {Performer} from '../src/sg/performer'
import type {Fabric} from '../src/sg/fabric'
const material={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric

test('The four showroom poses keep hands outside clothing and away from the eyes while orbiting',()=>{
 for(let id=0;id<4;id++){
  const actor=new Performer(id,material,words,data)
  for(const look of [-.8,-.4,0,.4,.8])for(const pitch of [-.19,0,.25])for(const clock of [.1,1.7,4.4]){
   actor.pose({clock,phase:0,speed:0,portrait:.87,look,pitch})
   actor.group.updateMatrixWorld(true)
   const chest=actor.flex[2].matrixWorld.clone().invert()
   const skull=actor.flex[4].matrixWorld.clone().invert()
   const palm=(s:number)=>new T.Vector3(-s*.026,-.089,-.005).applyMatrix4(actor.flex[s<0?7:11].matrixWorld)
   const l=palm(-1).applyMatrix4(chest),r=palm(1).applyMatrix4(chest)
   const label=JSON.stringify({id,look,pitch,l:l.toArray(),r:r.toArray()})
   if(id===0){
    const ear=palm(-1).applyMatrix4(skull)
    assert.ok(ear.x<-.099&&ear.x>-.165&&ear.y>.003&&ear.y<.097,JSON.stringify({look,pitch,ear}))
   }else if(id===1){
    assert.ok(r.z<-.155&&r.y>.043&&r.y<.179&&Math.abs(r.x)<.192,label)
   }else if(id===2){
    const hip=palm(1).applyMatrix4(actor.flex[0].matrixWorld.clone().invert())
    assert.ok(hip.x>.162&&hip.x<.244&&hip.z<.014,label)
   }else{
    assert.ok(l.x>.114&&r.x<-.114&&l.y>r.y+.054,label)
    assert.ok(l.z<-.089&&r.z<-.089,label)
   }
  }
  actor.dispose()
 }
})

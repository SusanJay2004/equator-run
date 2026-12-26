import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {Performer} from '../src/sg/performer'
import {SuperSport} from '../src/sg/superSport'
import {unpackFaces} from '../src/sg/facialMesh'
import {detailTable,showDetail} from '../src/sg/screenDetail'

const words={map:{get:()=>[.2,.3,.4,.5]}} as any
const mat={standard:new T.MeshBasicMaterial(),d:{u:{}}} as any
const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
function validate(g:T.BufferGeometry,key:number){
 const old=g.index!.count
 const before=g.index!.array.slice()
 const total=showDetail(g,key,true)
 assert.ok(total>96&&total<old*.55,'detail row '+key+' / '+total+' of '+old)
 const {start,count}=g.drawRange
 assert.equal(count,total)
 const idx=g.index!.array
 const p=g.getAttribute('position'),surface=g.getAttribute('surface')
 let mixed=0
 for(let j=start;j<start+count;j+=3){
  const a=idx[j],b=idx[j+1],c=idx[j+2]
  assert.ok(a<p.count&&b<p.count&&c<p.count)
  if(surface&&!(surface.getX(a)===surface.getX(b)&&surface.getX(a)===surface.getX(c)))mixed++
 }
 assert.equal(mixed,0,'material boundary on '+key)
 showDetail(g,key,false)
 assert.deepEqual(idx.slice(0,old),before)
 assert.equal(g.drawRange.start,0)
 assert.equal(g.drawRange.count,old)
 return total
}
test('street detail / screen-size indices respect whole triangles, materials and original close-ups',()=>{
 detailTable(readFileSync('assets/sg/distance.mesh'))
 for(let id=0;id<4;id++){
  const a=new Performer(id,mat,words,data)
  const count=validate(a.body.geometry,id*4)+validate(a.face.meshes[0].geometry,id*4+1)+validate(a.face.meshes[1].geometry,id*4+2)
  assert.ok(count/3<55200,'driver triangles '+count/3)
  a.dispose()
 }
 for(const id of [0,3]){
  const c=new SuperSport(mat.d,words,id,0xffaa00)
  validate(c.shell.geometry,20+id*2)
  validate(c.cabin.geometry,21+id*2)
  c.dispose()
 }
})

import {Touring} from '../src/sg/touring'
import {forging} from '../src/sg/rims'

test('Road cars use compact trim, rim and cabin indices at distance without dropping material boundaries',()=>{
 detailTable(readFileSync('assets/sg/distance.mesh'))
 for(const id of [1,2,4,5,6,7,12]){
  const car=new Touring(mat.d,words,id,0xaa3377)
  if(id!==5)validate(car.shell.geometry,42+id*2)
  validate(car.cabin.geometry,43+id*2)
  if(id!==12)validate(car.helm.geometry,72)
  car.dispose()
 }
 for(const r of [.318,.39])for(const side of [-1,1])for(let rim=0;rim<4;rim++){
  const part=forging({r,z:1.266,track:.782,width:.231,arch:r+.07},side,rim,false)
  validate(part.rim,90+rim*2+(side>0?1:0))
  part.rim.dispose();part.caliper.dispose()
 }
})

import {compactAt} from '../src/sg/screenDetail'
test('Orbiting a parked vehicle stays in one mesh tier around the switch point',()=>{
 const g=new T.BufferGeometry()
 assert.equal(compactAt(g,100,104),true)
 g.setDrawRange(100,28)
 assert.equal(compactAt(g,106,104),true)
 assert.equal(compactAt(g,121,104),false)
 g.setDrawRange(0,100)
 assert.equal(compactAt(g,100,104),false)
 assert.equal(compactAt(g,88,104),true)
})

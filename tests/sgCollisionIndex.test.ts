import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Pavement} from '../src/sg/pavement'

// Same faces in the same order, split below the acceleration threshold on
// the reference path. Cover overlapping decks, ramps and thin side walls.
function block(size:number){
 const a:number[]=[],index:number[]=[]
 function face(...xyz:number[]){
  for(let k=0;k<9;k+=3){
   index.push(a.length/5)
   a.push(xyz[k],xyz[k+1],xyz[k+2],0,0)
  }
 }
 for(let level=0;level<5;level++){
  const y=3.14*level-.173
  for(let i=-2;i<13;i++)for(let j=-3;j<12;j++){
   const x=i*.533,z=j*.559
   const slope=(i+j)%3?.087:0
   face(x,y,z,x+.533,y+slope,z,x,y,z+.559)
   face(x+.533,y+slope,z,x+.533,y+slope,z+.559,x,y,z+.559)
   if((i+3*j+level)%5===0){
    face(x,y,z,x+.015,y+1.679,z,x+.03,y,z+.77)
    face(x+.03,y,z+.77,x+.015,y+1.679,z,x+.015,y+1.23,z+.77)
   }
  }
 }
 const floor=new Pavement(),points=new Float32Array(a),tag=new Uint8Array(index.length*4)
 const clear:(()=>void)[]=[]
 for(let k=0;k<index.length;k+=size*3){
  clear.push(floor.packed({a:points,index:new Uint32Array(index.slice(k,k+size*3)),tag,
   x0:-2,z0:-2,x1:7,z1:7,road:false,custom:true}))
 }
 floor.update({x:0,z:0})
 return {floor,clear:()=>clear.forEach(fn=>fn())}
}

test('dense collision pages agree with exhaustive street, balcony and sightline queries',()=>{
 const {floor,clear}=block(30000),reference=block(19).floor
 let walls=0,ground=0,blocked=0
 for(let k=0;k<721;k++){
  const x=k%8===0?0:k%8===1?6:((k*37)%773)/100-.95
  const z=k%7===0?0:k%7===1?6:((k*23)%787)/100-1
  const y=k%5*3.14-.173+(k%9===4?.47:0)
  const start={x,y:y+.812,z},end={x:x+1.55,y:y+.871,z:z-.773}
  const h=reference.surface(x,z,y,.34,1.6)
  assert.equal(floor.surface(x,z,y,.34,1.6),h)
  if(Number.isFinite(h))ground++
  const push=reference.bump(x,y,z,.284,.163,1.66,k%2===0)
  assert.deepEqual(floor.bump(x,y,z,.284,.163,1.66,k%2===0),push)
  if(push.push>0)walls++
  const d=reference.trace(start,end)
  assert.equal(floor.trace(start,end),d)
  if(d<1.7)blocked++
 }
 assert.ok(ground>400 && walls>80 && blocked>90)
 clear()
 assert.equal(floor.surface(2,2,10),-Infinity)
 assert.equal(floor.bump(2,0,2,.442).push,0)
 assert.equal(floor.trace({x:0,y:1,z:0},{x:6,y:1,z:0}),6)
})

import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Mesh,Group,type BufferGeometry} from 'three'
import {cityShell} from '../../src/sg/streetBody'
import type {Lettering} from '../../src/sg/wordmarks'
import {K} from '../../src/sg/lacquer'
import {hinge} from '../../src/sg/hinge'

function taxi(){
 const spec=cityShell(5,{map:new Map([['TAXI',[0,0,1,1]]])} as unknown as Lettering)
 const car=new Mesh(spec.body),windows=new Mesh(spec.glass)
 const open=hinge(car,windows,new Mesh(),spec.mounts)
 open(1)
 const pivot=car.children.find(n=>n instanceof Group)!
 assert.ok(Math.abs(pivot.rotation.y+1.19)<1e-6)
 const door=pivot.children[0] as Mesh
 return {car:car.geometry,stationary:windows.geometry,leaf:door.geometry,pane:(door.children[0] as Mesh).geometry}
}

function count(g:BufferGeometry,hit:(x:number,y:number,z:number,m:number)=>boolean){
 const p=g.getAttribute('position'),m=g.getAttribute('surface')
 let n=0
 for(const j of g.index!.array)if(hit(p.getX(j),p.getY(j),p.getZ(j),m.getX(j)))n++
 return n
}

test('the near-side taxi mirror stays whole as the front door opens',()=>{
 const {car,leaf}=taxi()
 const mirror=(s:number)=>(x:number,y:number,z:number)=>s*x>.954&&y>.941&&y<1.119&&z>-.98&&z<-.64
 const reference=count(car,mirror(1))
 assert.ok(reference>200)
 assert.equal(count(car,mirror(-1)),0,'piece of mirror left behind on the fixed car')
 assert.equal(count(leaf,mirror(-1)),reference,'incomplete mirror')
})

test('the windscreen and its A pillars stay on the car, with a separate moving side window',()=>{
 const {car,leaf,stationary,pane}=taxi()
 assert.equal(count(leaf,(_x,y)=>y>1.112),0,'detached upper trim on the open door')
 assert.equal(count(pane,(_x,_y,_z,m)=>m===K.screen),0,'shard of windscreen went with the door')
 assert.ok(count(pane,(x,y)=>x<-.59&&y>1.19)>48,'missing frameless glass')
 assert.ok(count(stationary,(x,y,z)=>x<-.5&&y>1.164&&z>.43)>20,'missing back window')
 assert.ok(count(leaf,(_x,_y,_z,m)=>m===K.label)>100,'missing taxi livery')
 assert.equal(count(car,(x,_y,_z,m)=>x<-.7&&m===K.label),0,'service mark split at seam')
})

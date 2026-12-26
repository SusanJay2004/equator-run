import {sin,cos} from '../../math'
import type {Passenger} from '../attire'
import type {Piece,FloorPlan} from './plan'

export type Seat={
 index:number;kind:'sofa'|'booth'|'table';job:'conversation'|'drink'|'reader'
 side:number;slot:number;phase:number;x:number;z:number;yaw:number;height:number;edge:number
}
export const stoolOffset=.711
export const clerkIndex=(seed:number)=>[0,1,0,3,2,1][seed%6]

// Derive the poses in the same local frame as the joinery. A reflected lot
// can swap left/right or reverse the whole dining room.
export function seating(p:FloorPlan){
 const seats:Seat[]=[],seed=p.door.seed
 const add=(q:Piece,k:number,job:Seat['job'])=>{
  if(q.id!=='sofa'&&q.id!=='booth'&&q.id!=='table')return
  const booth=q.id==='booth',sofa=q.id==='sofa'
  const x=sofa?0:k*(booth?.057:.009)
  const z=sofa?.148:k*(booth?q.d*.5-.344:stoolOffset)
  const c=cos(q.yaw),s=sin(q.yaw)
  seats.push({index:q.index,kind:q.id,job,side:k,slot:seats.length,
   phase:seed%259*.647+(job==='reader'?seats.length*2.39:0),
   x:q.x+x*c-z*s,z:q.z+x*s+z*c,yaw:(k===1?0:Math.PI)-q.yaw,
   height:sofa?.462:booth?.502:.476,edge:sofa?2:Math.abs(z)-(booth?.472:.4125)})
 }
 if(p.place==='hotel'||p.place==='lobby'){
  const sofas=p.parts.filter(q=>q.id==='sofa')
  add(sofas[seed%2],-1,'reader')
  if(p.place==='hotel')add(sofas[1-seed%2],-1,'reader')
 }else if(p.place==='restaurant'||p.place==='cafe'){
  const benches=p.parts.filter(q=>q.id==='booth'),stools=p.parts.filter(q=>q.id==='table')
  const near=benches.length-1-(seed>>3&1),k=seed&1?-1:1
  add(benches[near],k,'conversation')
  add(benches[near],-k,'drink')
  add(stools.length?stools[seed%stools.length]:benches[(near+1)%benches.length],-1,'reader')
 }
 return seats
}

const looks=[
 [0xf4eade,0x363536,0x954d33,0x653624],
 [0xad7440,0x302221,0xe5be8a,0x2c2426],
 [0x2e4843,0x162025,0xfd8753,0xd2c3af],
 [0x471c40,0x2f2834,0xe5af5f,0x261922],
 [0xd7c9a5,0x3e4049,0xbc6224,0x635647],
 [0x3d5374,0x2c2830,0xcf8751,0x8c5724]
]
export function wardrobe(p:FloorPlan,s:Seat):{id:number;style:Passenger}{
 const n=(p.door.seed>>>5)+23*s.slot
 const id=(clerkIndex(p.door.seed)+(1+s.slot)*(p.side>0?3:1))%4
 const skin=[0xd19d7c,0xb66f43,0xbc825f,0xca956d][id]
 const hair=[0x251c20,0x1a1416,0x632b1a,0x463431,0x241819,0x36242a][(n>>>2)%6]
 return {id,style:{n:n%6,palette:looks[n%6],hair,skin,age:n%9===6?.68:0}}
}

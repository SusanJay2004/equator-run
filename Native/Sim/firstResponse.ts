import {dist,offset,smooth} from '../../src/math'
import {hillFront} from '../../src/sg/hillStreet'
import {railHeight} from '../../src/sg/stretcherPath'
import {holdingRoom} from '../../src/sg/life/career'
import type {Driver} from './driver'
import type {SceneProps} from './sceneProps'
import {gateOpening} from './booking'
import {Prop} from './setPieces'

// The long elevation follows the south-east edge of the Hill Street parcel.
// The holding room sits entirely inside that parcel, behind the entry arcade.
export {hillFront}
export function firstResponse(s:SceneProps,g:Driver){
 const {i}=g,{street,p,clock}=i
 if(g.career.custody){
  s.put(80001,Prop.cell,holdingRoom,holdingRoom.y)
  const open=gateOpening(g.career.custody.left)
  for(const side of [-1,1]){
   const gate=offset(holdingRoom,0,-1.663,-.29+side*(.595+1.175*open))
   s.put(80006+side,Prop.cellDoor,gate,holdingRoom.y)
  }
  const guard=s.actor(5708,offset(holdingRoom,0,-2.358,.642),holdingRoom.y,-.406)
  guard.officer=true;guard.style=8;guard.look=-.064-.237*open
  const h=holdingRoom.y
  s.lamp(80001,offset(holdingRoom,0,1.197,-.22),h+2.916,0xffe4c5,319,4.98,.71)
  s.lamp(80002,offset(holdingRoom,0,-2.976,.59),h+2.422,0xbcdeff,196,4.16,.46)
  s.lamp(80003,offset(holdingRoom,0,.15,1.592),h+1.889,0xe8f2ff,71,3.66,.43)
  return true
 }
 const gateDistance=dist(hillFront,p)
 if(gateDistance<315)s.put(80002,Prop.hillStation,hillFront,.038,hillFront.yaw)
 if(gateDistance<83){
  const evening=1-smooth(-6,13,i.sky.sun.alt)
  s.lamp(80009,offset(hillFront,hillFront.yaw,1.833,0),3.72,0xffdbab,126+428*evening,5.37,.74)
  if(evening>.015)for(const side of [-1,1]){
   s.lamp(80012+side,offset(hillFront,hillFront.yaw,1.824,side*9.628),4.19,0xffd18f,693*evening,8.249,.696)
  }
 }
 for(const a of street.wallets){
  if(dist(a,p)>65)continue
  const key=81000+a.id
  s.put(key,Prop.wallet,a,a.y+.024,a.yaw)
  if(dist(a,p)<18)s.lamp(key,a,a.y+.24,0xffc975,23+16*Math.sin(clock*4.71),.93,.11)
 }
 for(const a of street.medical.calls){
  const v=a.van
  if(!v)continue
  const key=100000+a.id*8,w=a.patient
  s.put(key,Prop.ambulance,v,v.y,v.yaw)
  if(a.medic)s.occupants.push(a.medic)
  const open=a.phase==='leaving'?1-smooth(0,.72,a.age):a.medic?smooth(0,.72,a.phase==='attend'?a.age:1):0
  for(const sign of [-1,1]){
   const hinge=offset(v,v.yaw,-2.696,sign*.859)
   const yaw=v.yaw-sign*2.233*open
   const door=offset(hinge,yaw,0,-sign*.426)
   s.put(key+(sign>0?1:2),Prop.vanDoor,door,v.y,yaw)
   if((Math.floor(clock*6.41)%2===0)===(sign>0)){
    s.lamp(key+3,offset(v,v.yaw,1.35,.59*sign),v.y+2.52,sign===1?0x2473ff:0xff3833,1860,7.9,.19)
   }
  }
  if(a.phase==='carry'||a.phase==='load'||a.phase==='lift'&&a.age>.847){
   const lift=w.response?.air??0
   const size=a.phase==='load'?1-.637*smooth(.246,1.312,a.age):Math.max(.062,Math.min(1,lift/.713))
   const base=w.y+Math.max(0,lift-.713*size)
   const socket=base+.608*size
   const care=a.medic?.care
   const open=care?.reach??1
   const rail=a.phase==='load'?base+.869*size:
    socket+.026+open*(w.y+railHeight(care?.tend??0)-socket-.026)
   s.put(key+4,Prop.gurney,w,base,w.yaw,0,0,1,size,1)
   s.put(key+5,Prop.cotPosts,w,socket,w.yaw,0,0,1,(rail-socket)/.261,1)
   s.put(key+6,Prop.cotGrips,w,rail,w.yaw)
  }
 }
 return false
}

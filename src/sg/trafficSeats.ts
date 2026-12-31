import {dimensions,type Envelope} from './vehicleSize'

// Metres in vehicle space, with the bonnet towards negative Z. Geometry,
// glass, hit tests and the two deck levels all use a single seat index.
export type Seat={index:number;x:number;y:number;z:number;style:number}
// Both the static seated mesh and its moving counterpart must keep the
// same portrait, wardrobe and swatch. A boarding change is not a recast.
const portraits=[2,13,4,7,3,12,0,1,14,9,11,6,15,10,8,5]
export const seatId=(id:number,passenger:boolean)=>portraits[((id*7+(passenger?5:0))%16+16)%16]
export const passengerCoat=(id:number)=>[0x426861,0x7e383e,0xdfce9a,0xbcd9e1,0x252c36,0x314c79,0xb25c39,
 0x8e8a86,0x584869,0x247581,0x9e7641,0xe4ddcf,0x38463b][(id*5+1)%13]
export const frontCoat=(model:number,id:number)=>model===8?0x5793a5:model===6?0x21324d:
 [0x244959,0x914540,0xd3c89c,0xb5d1dd,0x202539,0x49537b,0x9f6236][(id*3+1)%7]
// The cap belongs to the uniform, independently of the portrait index.
// The scooter's head is always articulated. Pick a garment without a hat,
// headphones or a hood, matching the portrait and the original proportions.
const ridingGear=[0,1,2,3,4,5,2,11,4,1,0,11,2,13,14,3]
export const seatOutfit=(model:number,portrait:number)=>model===6?(portrait%2?15:8):
 model===9?ridingGear[portrait]:portrait
export function passengerLook(model:number,seat:Seat,vehicle?:number){
 const busRider=model===8&&seat.index>0
 const style=model===9&&vehicle!==undefined?Math.abs(vehicle):seat.style
 const face=seatId(style,busRider)
 const coat=busRider?passengerCoat(style):frontCoat(model,style)
 return {face,coat}
}
export const frontAxis=(d:Envelope)=>d.model===8?[.683,-4.918]:[d.beam*([1,7,16].includes(d.model)?.485:.443),d.roof0+.152]
// Axis in the same convention as the built shell and the seated figures.
// On the van the lower edge clears the tyre directly below the driver.
export function frontHinge(d:Envelope){
 const van=d.model===7
 return {x:d.model===8?0:d.beam*.944,z:van?-2.154:Math.max(d.front+d.radius+.076,d.glass0+.055),
  back:van?-.816:Math.max(.065,d.roof0+.543),bottom:van?.821:d.sill+.062,top:d.height-.094}
}
export function frontLatch(d:Envelope,inside=false){
 const {z,back}=frontHinge(d)
 const van=d.model===7
 return inside?{x:d.beam*.756,y:d.belt-(van?.114:.197),z:back-(back-z)*.412}:
  {x:d.beam+.014,y:d.belt-(van?.147:.184),z:back-.193}
}
export const frontGuest=(id:number)=>id===5||id%3===1
export function busRows(d:Envelope,visit:(top:boolean,k:number,i:number,z:number,style:number,x:number,index:number)=>void){
 let j=0,index=1
 for(const top of [false,true])for(const k of [-1,1])for(let i=-6;i<=6;i++){
  const z=i*.817+.142
  if(!top&&(z>4.16||z< -4.124||k===-1&&z> -1.858&&z<.171||
     z>d.front-.97&&z<d.front+1.217||z>d.back-.946&&z<d.back+1.177)||
     k>0&&z> -3.715&&z<-.21)continue
  const x=j%5<3||!top&&i===3&&k<0?.951*k:j%7<2?.566*k:0
  visit(top,k,i,z,j,x,x?index++:-1)
  j++
 }
}
function seats(model:number){
 if(model===9)return [{index:0,x:0,y:.948,z:.227,style:model}]
 const d=dimensions(model),[x,z]=frontAxis(d)
 const y=model===8?.906:d.belt-.366+(model===7?.232:0)
 const seats:Seat[]=[{index:0,x,y,z,style:model}]
 if(model===8){
  busRows(d,(top,k,i,z,style,x,index)=>{
   if(x)seats.push({index,x,y:(top?2.793:.479)+.291,z,style})
  })
 }else if(frontGuest(model))seats.push({index:1,x:-x,y,z,style:model+29})
 if(seats.length>32)throw Error('Fleet seat limit')
 return seats
}
export const seatChart=Array.from({length:18},(_,i)=>seats(i))
export type GlassHit={side:number;height:number;along:number}
export type CabinDamage={glass?:GlassHit;chips?:GlassHit[];slump?:number;left?:number;right?:number;paid?:number;wounded:number;killed:number;empty:number}
export function recordGlass(cabin:CabinDamage,hit:GlassHit){
 const marks=cabin.chips??=[]
 const same=marks.findIndex(g=>g.side===hit.side&&Math.hypot(hit.along-g.along,hit.height-g.height)<.06)
 if(same>=0)marks.splice(same,1)
 else if(marks.length>=4)marks.shift()
 marks.push(hit)
 cabin.glass=hit
}

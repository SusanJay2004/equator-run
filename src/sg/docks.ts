import {Batch,V,add} from '../geometry'
import {Atlas,cellSide} from './atlas'
import {Fabric,F} from './fabric'
import {L} from './optics'
import {Streams} from './stream'
import {ceiling,edges} from './buildings'

const steel=0xb8b9b9,dark=0x202a33,gun=0x414f5b,wall=0x737478
export function jetties(stream:Streams,f:Fabric,a:Atlas){
 const piers=a.areas.filter(s=>s.kind===8)
 // Render structural edges on the same outlines used for embarkation.
 stream.layer(2*cellSide,[526,911,1426,1861],(chunk,tile)=>{
  const b=new Batch()
  for(const t of piers){
   const x=(t.left+t.right)*.5,z=(t.top+t.bottom)*.5
   if(x<tile.x||x>=tile.x+tile.side||z<tile.z||z>=tile.z+tile.side)continue
   const stage=x>598&&x<697&&z>136&&z<231
   const base=a.height.y(x,z)+.068
   ceiling(b,t,base,stage?gun:0x978b7a,stage?F.perforated:F.wood)
   edges(t,(x,z,c,s,len)=>{
    const place=(d:number,h:number,right=0):V=>[x+d*c+right*s,base+h,z+d*s-right*c]
    const yaw=Math.atan2(s,c)
    const plank=(y:number,w:number,h:number,col:number,ink:number,off=0)=>
     b.box(...place(len*.5,y,off),len+.061,h,w,col,ink,yaw)
    plank(-.314,.263,.528,stage?gun:wall,F.stone)
    plank(-.137,.341,.123,dark,F.rubber)
    plank(-.041,.253,.11,steel,F.silver)
    plank(-.087,.053,.047,stage?0x61edff:0xffcf83,F.strip,.161)
    const sections=Math.ceil(len/6.147)
    for(let k=0;k<sections;k++){
     const d=(k+.18)*len/sections
     const p=place(d,-.494,-.172)
     b.tube([p[0],-2.381,p[2]],p,stage?.178:.246,gun,F.steel,8)
     if(stage||len<3.42)continue
     b.box(...place(d,-.728,.173),.472,1.226,.227,dark,F.rubber,yaw)
     b.box(...place(d,-.364,.178),.479,.11,.244,0xfb9712,F.paint,yaw)
     if(k%2===0){
      const u=place(d,.096,-.484)
      b.cyl(...u,.159,.231,dark,F.steel,9,.112)
      b.cyl(...add(u,[0,.137,0]),.183,.104,steel,F.silver,10)
     }
    }
   })
  }
  chunk.static(b,f.standard,L.solid)
 },1.697,'pier')
}

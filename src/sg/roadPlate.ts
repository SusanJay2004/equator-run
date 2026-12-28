import {Batch,type V} from '../geometry'

/** One continuous registration sheet, with a narrow lip, rubber isolation
 * pads, lamp housing and bolts outside the legible strip. */
export function roadPlate(b:Batch,[x,y,z]:V,sign:number,coach=false,slim=false){
 const frame=coach?214:3,steel=coach?217:4,rubber=coach?215:5
 const w=coach?.442:.482,h=.123
 b.box(x,y,z,w+.01,h+.012,.025,0x141924,frame)
 b.box(x,y,z+sign*.013,w+.003,h+.003,.006,0x686e72,steel)
 b.panel(x,y,z+sign*.0167,w,h,sign>0?Math.PI:0,0xffffff,sign>0?250:249)
 if(slim)return
 for(const side of [-1,1]){
  const x0=x+side*(w*.5-.014),y0=y
  const pin=(d:number):V=>[x0,y0,z+sign*d]
  b.tube(pin(.0161),pin(.0184),.0063,0x272936,rubber,11)
  b.tube(pin(.0182),pin(.0204),.00468,0xb5b7b9,steel,8,.00416)
  b.beam([x0-.0027,y0+.001,z+sign*.0205],[x0+.0027,y0-.001,z+sign*.0205],.0013,0x282732,frame)
 }
 if(sign>0){
  b.box(x,y+.067,z+.019,.222,.012,.025,0x252930,frame)
  for(const side of [-1,1])b.box(x+.067*side,y+.0612,z+.019,.042,.003,.017,0xfff2de,coach?224:9)
 }
}

import {type V} from '../geometry'
import {clamp,lerp,cos,sin,smooth} from '../math'
import {drape,softGroove,type Sample} from './garment'

// The inside endpoints on either leg become two common edges at this
// ring. Below it each leg is closed. Above it they meet at the fly and
// back seam. Heights passed to a garment pattern are in millimetres.
export const gusset=824
const pi=Math.PI

export function waist(male:boolean,loose:boolean):Sample{
 const w=male?loose?9:5:0
 const cut=drape([[809,181+w,103,8],[855,181+w,117,10],[912,173+w,122,10],
  [963,164+w*.6,115,7],[1017,146+w*.24,110,7],[1062,142,109,7],
  [1082,139,106,9],[1094,115,96,5]],0,(a,y)=>{
   const back=smooth(.01,1,-cos(a))
   const dart=softGroove(sin(a),0,.149)
   return 3.69*cos(a*2.)*softGroove(y,991,51)-
    back*softGroove(y,891,67)*(6.05*dart-4.66)+
    1.68*sin(4*a+y*.058)*softGroove(y,947,34)
  },.926)
 return cut
}

export function trouserSide(dir:number,panel:Sample,band:Sample):Sample{
 const inner=-dir*pi*.5
 return (a,y,rise=0):V=>{
  if(y<722)return panel(a,y,rise)
  // Wrap tape and pocket samples as well. Keep the two endpoints of the
  // main pattern distinct above the crotch, including on the left leg.
  let u=dir*a+pi*.5
  if(u<-.00001)u+=2*pi
  if(u>2*pi+.00001)u-=2*pi
  const angle=clamp(u*.5,0,pi)
  const target=()=>band(dir*angle,y,rise)
  if(y>=928)return target()
  const side=smooth(.289,.999,-dir*sin(a))
  const h=lerp(y,Math.min(gusset,y),side)
  const medial=side*smooth(722,gusset,h)
  const p=panel(a,h,rise*(1-medial))
  if(medial>0){
   const edge=panel(inner,h)
   const gap=Math.max(0,gusset-h)*.000418
   p[0]+=(dir*gap-edge[0])*medial
  }
  p[0]=dir*Math.max(0,dir*p[0])
  const v=Math.max(0,(y-gusset)/(928-gusset))
  const blend=lerp(smooth(758,928,y),1-(1-v)**3.18,side)
  if(blend<=0)return p
  const q=target()
  return [lerp(p[0],q[0],blend),y*.001,lerp(p[2],q[2],blend)]
 }
}

// A common seam cannot follow two thighs moving in opposite directions.
// Fade it onto the pelvis before the two halves meet. Keep the outer leg
// free to follow the hip joint much further up.
export function seatWeight(x:number,y:number){
 const inner=smooth(gusset*.001-.071,gusset*.001,y)*(1-smooth(.004,.088,Math.abs(x)))
 return Math.max(inner,smooth(.838,.978,y))
}

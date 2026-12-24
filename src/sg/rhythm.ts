import {cos,sin,TAU} from '../math'

// Half a stride on each side. The same cadence drives pelvis displacement,
// individual toe lifts and arm follow-through for the crowd and the player.
export function steps(t:number,style:number,seed=0){
 const phase=t*TAU*(109/120)+.184*sin(seed)+.223*cos(seed*47)
 const drift=sin(.5*phase+.087*seed),slide=sin(phase)
 const lean=style===2?.092:.053,high=style===3
 const sway=lean*slide
 const drop=(.5-.5*cos(2*phase-.223))*(style===1?.094:.068)+.022
 const angle=(style===2?.204:.116)*cos(phase)
 const reach=high?.65+.35*cos(phase*.5):0
 const nod=.126*sin(phase*2-.416)
 return {sway,drop,angle,nod,foot:(k:number)=>{
  const weight=Math.max(0,slide*k)
  return {lift:weight*weight*(style===1?.11:.051),step:(.042+.143*weight*cos(phase))*k}
 },arm:(k:number)=>{
  const a=phase+.139*k,b=cos(a)
  const side=style===2?.691+.331*b*k:.37+.182*sin(a+.68)
  const left=high?reach*(.836+.164*k*b):0
  return {
   forward:(style===2?.63+.461*drift*k:.383-.47*k*b)+.697*left,
   elbow:.682+.25*cos(a+.721)*k+.207*drift-.331*left,
   out:(side+left*1.55)*k,
   roll:(.221+.047*drift)*k+.176*b
  }
 }}
}

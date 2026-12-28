import type {V} from '../geometry'

/** Convert rigid coach spacing to distance along a surveyed track.
 * On a curved or sparsely sampled track, endpoint chord and arc differ.
 * A pair is symmetric around the requested mid-point; a three-car unit
 * uses its middle car as the origin for both connections. */
export function coachDistance(at:(s:number)=>V,centre:number,spacing:number,pair=false){
 if(!spacing)return centre
 const sign=Math.sign(spacing),chord=Math.abs(spacing)
 const origin=at(centre)
 const measure=(travel:number)=>{
  const a=pair?at(centre-travel*.5):origin
  const b=at(centre+(pair?travel*.5:travel*sign))
  return Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
 }
 let lo=chord*.66,hi=chord*1.52,t=chord
 for(let i=0;i<15;i++){
  const delta=measure(t)-chord
  if(Math.abs(delta)<.0006)break
  if(delta>0)hi=t
  else lo=t
  t=i<3?Math.min(hi,Math.max(lo,t-delta)):(lo+hi)*.5
 }
 return centre+sign*t*(pair?.5:1)
}

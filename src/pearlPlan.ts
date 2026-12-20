import type {Place} from './eastLots'

export const slots=[-13.564,-4.693,4.693,13.564]
export const seats=Array.from({length:5},(_,row)=>-15.326-row*1.453)
export const archEnds=[10.42,18.19]
export const trussLines=[-10.14,-1.96,5.264,13.321]
export const chairWidth=.764
export const blocks=slots.flatMap((x,h)=>seats.map((z,row)=>({x,z,h,row})))
export const orchestra={x:0,z:-7.928,y:5.438,half:8.374,low:1.628,high:9.273}
export function stageVolumes(q:Place){
 // Raised performance deck on trestles, with a passage through both wings.
 q(0,.834,21.14,23.18,1.64)
 q(0,6.189,21.055,13.209,11.615)
 q(0,-2.132,18.77,3.724,10.22)
 q(0,2.05,37.559,25.316,14.73,9.77)
 q(0,-8.861,22.14,4.589,14.71,9.263)
 q(0,-10.743,18.36,.551,2.07)
 for(const s of [-1,1]){
  q(9.535*s,-7.644,2.298,6.344,11.488)
  q(s*14.306,12.737,7.667,.762,9.913)
  q(s*14.284,7.856,5.147,1.779,2.278)
  q(s*14.237,3.475,4.899,.961,1.61)
  q(s*14.316,-4.771,1.913,1.932,2.433)
  q(s*11.85,-10.026,2.362,2.271,4.217)
  for(const x of archEnds)for(const z of trussLines)q(x*s,z,.562,.562,10.135)
  q(s*18.21,-20.37,.284,.284,6.21)
  q(s*18.21,-13.7,.284,.284,6.21)
  q(s*17.591,-25.966,2.671,1.642,2.45)
  q(s*14.081,-26.283,.91,.91,1.177)
 }
 for(const p of blocks)q(p.x,p.z,5.352,.581,1.017)
}

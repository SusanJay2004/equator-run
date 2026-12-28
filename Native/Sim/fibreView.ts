import {cuts} from '../../src/wardrobe'
// A brim leaves hair visible. Only the closed hood hides it outright.
export const uncovered=cuts.flatMap(([,style],n)=>style===9?[]:[n])
export const budgets=[0,1,3,5] as const
export function nearLimit(quality:number,vertical:number){
 // Project a 22 cm head instead of assuming a fixed distance for a portrait.
 const radians=Math.min(118,Math.max(3,vertical||54))*Math.PI/360
 return Math.min(15,[0,1.31,1.758,2.215][quality]/Math.tan(radians))
}

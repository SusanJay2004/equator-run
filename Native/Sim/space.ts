/** Singapore's local survey grid uses metres, east +X, up +Y, south +Z.
 * Unreal points north along +X, east along +Y, up along +Z. Bake only
 * local offsets as floats. World origins always travel as doubles. */
export type Triplet=[number,number,number]
export type Position={x:number;y:number;z:number}
export const meshFrame=([x,y,z]:readonly number[]):Triplet=>[z===0?0:-z,x,y]
export const uePoint=(p:Position):Triplet=>[p.z===0?0:-p.z*100,p.x*100,p.y*100]
export const sgPoint=([x,y,z]:readonly number[]):Position=>({x:y*.01,y:z*.01,z:x===0?0:-x*.01})
export const dirToRot=(yaw:number)=>yaw*180/Math.PI
export const localMetres=(p:Position,o:Position):Triplet=>[o.z-p.z,p.x-o.x,p.y-o.y]

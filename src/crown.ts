// The same silhouette envelope is used by the mesh builder, camera and pilots.
export function profileOf(h:number,seed:number){
 const kind=seed%7
 const high=h>136
 const shell=h*[.233,.28,.138,.067,.16,.206,.088][kind]
 const mast=high&&kind===0?29:high&&kind===6?13:0
 return {kind,high,shell,mast,top:h+shell+mast}
}

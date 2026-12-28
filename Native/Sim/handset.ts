/** Resolve from the moving forearm, using the same 23.2 cm wrist pivot
 * as the skinned hand. All scene coordinates here are still relative to
 * the pedestrian, before world scale, camera interpolation and packing. */
export function alignMobile(a:Float32Array,small:boolean){
 const x=small?-.0863302:-.0985
 const y=small?.0375491:.0457416
 const z=small?-.0366429:-.0443205
 for(let i=0;i<12;i+=4){
  const wrist=a[111+i]-.232*a[109+i]
  const row=144+i
  a[row+3]=wrist+x*a[row]+y*a[row+1]+z*a[row+2]
 }
}

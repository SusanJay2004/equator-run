import {Batch,add,between,cross,scale,sub,unit,type V} from './geometry'
import {cos,max,min,sin,TAU} from './math'
import {coat} from './animalRig'

// Ring [depth, centre height, width radius, vertical radius, centre x].
// Normals use both the radial slope and the curve through the ring centres.
export type Ring=[number,number,number,number,number?]
type Paint=number|((x:number,y:number,z:number,band:number)=>number)
export function loft(b:Batch,rings:Ring[],ink:Paint,s:number,res=16){
 const vertex=(j:number,i:number):V=>{
  const [z,y,w,h,x=0]=rings[j],u=i*TAU/res
  return [x+w*cos(u),y+h*sin(u),z]
 }
 const normal=(j:number,i:number):V=>{
  const v=rings[j],u=i*TAU/res
  const radial:V=[-v[2]*sin(u),v[3]*cos(u),0]
  const tangent=sub(vertex(min(j+1,rings.length-1),i),vertex(max(0,j-1),i))
  return unit(cross(radial,tangent))
 }
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<res;k++){
  const u=(k+.5)*TAU/res
  const tint=typeof ink==='number'?ink:ink(cos(u),sin(u),(rings[j][0]+rings[j+1][0])*.5,j)
  b.quad(vertex(j,k),vertex(j,k+1),vertex(j+1,k+1),vertex(j+1,k),tint,s,[k/res,j/rings.length,(k+1)/res,(j+1)/rings.length],
   [normal(j,k),normal(j,k+1),normal(j+1,k+1),normal(j+1,k)])
 }
}
export function quill(b:Batch,root:V,tip:V,side:V,width:number,color:number,tipColor=color,material:number=coat.plume,curve=0){
 const lateral=unit(side)
 const along=sub(tip,root),arc=unit(cross(lateral,along))
 const at=(t:number,k:number)=>add(between(root,tip,t),add(scale(lateral,width*k*Math.pow(max(0,sin(Math.PI*t)),.536)),scale(arc,(curve+width*.13*(1-Math.abs(k)))*sin(Math.PI*t))))
 const samples=[.004,.28,.66,.87,.964,.999]
 for(let j=0;j<samples.length-1;j++){
  const u=samples[j],v=samples[j+1]
  const c=j>=3?tipColor:color
  b.quad(at(u,-1),at(v,-1),at(v,0),at(u,0),c,material)
  b.quad(at(u,0),at(v,0),at(v,1),at(u,1),c,material)
 }
}
export function catchFish(b:Batch,x:number,y:number,z:number,d=.114){
 const s=coat.fish
 b.oval(x,y,z,d,d*.22,d*.196,0xbadadd,s,14,7)
 b.oval(x,y+d*.074,z,d*.91,d*.169,d*.193,0x397978,s,12,6)
 for(const side of [-1,1]){
  b.tri([x-d*.823,y,z],[x-d*1.461,y+.331*d*side,z+.056*d],[x-d*1.238,y,z],0x57adab,s)
  b.oval(x+d*.749,y+.036*d,z+side*d*.13,d*.063,d*.064,d*.047,0x061622,s,8,4)
  for(let i=0;i<6;i++){
   const t=(i-3)*.212
   b.oval(x+t*d,y-d*.006,z+side*d*(.194-.086*t*t),.031*d,.031*d,.014*d,0xe9fdff,s,6,3)
  }
 }
}

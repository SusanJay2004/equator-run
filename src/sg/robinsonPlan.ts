// Pitched city geometry shares the projected OSM datum. Measured heights
// and the two inferred podium steps are distinguished in the credits.
export const louvers=47345029,agency=47345028,shaft=325793733,stepBlock=-71077
export const storey=3.77,gallery=8.434,podium=4.9+4*storey+.68
export const crest=175.6
export const isExchange=(id:number)=>id===louvers||id===agency||id===shaft||id===stepBlock
export const arcadeLevel=(id:number,h:number)=>id===louvers?gallery:h

// The original massing at 77 consists of a 35-storey tower, a low block
// and a stepped roof. The smaller seventh-level garden is set back from
// Robinson and the service lane. The main shaft has its own mapped ring.
export function setbackRoof(){
 const c=Math.cos(.555),s=Math.sin(.555)
 const polygon=[[14.1,-10],[18.36,-13.51],[40.81,-13.5],[40.81,27.9],[28.21,27.9],[18.73,21.92],[14.1,12.11]]
 const points=Float32Array.from(polygon.flatMap(([u,v])=>[-412.46+c*u+s*v,887.1+s*u-c*v]))
 return {id:stepBlock,base:podium-.025,h:podium+2*storey,points}
}

export function underBlade(x:number,z:number){
 const a=x+412.46,b=z-887.1
 if(Math.abs(a)>84||Math.abs(b)>104)return 0
 const c=Math.cos(.555),s=Math.sin(.555)
 const u=c*a+s*b,v=s*a-c*b
 if(u<7.15||u>9.46||v< -13.92||v>100.73)return 0
 return v<32.41?agency:louvers
}

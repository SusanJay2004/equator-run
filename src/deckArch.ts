import type {Batch,V} from './geometry'

// One sweep through the two vertical tangents. An illuminated sleeve can share this path.
export function deckArch(b:Batch,x:number,y:number,r:number,colour:number,surface:number){
 const n=32,sides=12,height=1.374,radius=.824
 const section=(j:number)=>{
  const theta=Math.PI*Math.min(n,Math.max(0,j))/n
  const z=Math.cos(theta),h=Math.sin(theta)
  const a=y+(j<0||j>n?-.044:height)
  return Array.from({length:sides},(_,i)=>{
   const v=Math.PI*2*i/sides,c=Math.cos(v)
   const normal:V=[Math.sin(v),h*c,z*c]
   const p:V=[x+r*normal[0],a+(radius+r*c)*h,(radius+r*c)*z]
   return {p,normal}
  })
 }
 let prev=section(-1)
 for(let j=0;j<=n+1;j++){
  const next=section(j)
  for(let i=0;i<sides;i++){
   const k=(i+1)%sides,a=prev[i],e=prev[k],c=next[k],d=next[i]
   b.quad(a.p,e.p,c.p,d.p,colour,surface,[0,0,1,1],[a.normal,e.normal,c.normal,d.normal])
  }
  prev=next
 }
}

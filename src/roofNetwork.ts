import {dist,dist2,P} from './math'
type Way='跳板'|'滑索'|'栈桥'|'屋脊'
export type Stop=P&{way:Way}
type Node=P&{id:number,zone:number,links:{next:number,way:Way}[]}

export function roofNetwork(roofZone:(p:P)=>number){
 const nodes:Node[]=[]
 const make=(p:P):Node=>{
  const zone=roofZone(p),id=nodes.length
  const n:Node={x:p.x,z:p.z,zone,id,links:[]}
  for(const a of nodes)if(a.zone===zone){
   a.links.push({next:id,way:'屋脊'})
   n.links.push({next:a.id,way:'屋脊'})
  }
  nodes.push(n);return n
 }
 function join(a:P,b:P,way:Way){
  const u=make(a),v=make(b)
  u.links.push({next:v.id,way});v.links.push({next:u.id,way})
 }

 function roofPath(start:P,end:P):Stop[]{
  const a=roofZone(start),b=roofZone(end)
  const route:Stop[]=[{x:end.x,z:end.z,way:'屋脊'}]
  if(a===b)return route
  const cost=nodes.map(n=>n.zone===a?dist(n,start):Infinity)
  const before=nodes.map(()=>-1)
  const how:Way[]=nodes.map(()=>'屋脊')
  const marked=new Uint8Array(nodes.length)
  let dest=-1,best=Infinity
  for(;;){
   let j=-1,lo=best
   for(let i=0;i<nodes.length;i++)if(!marked[i]&&cost[i]<lo){lo=cost[i];j=i}
   if(j<0)break
   const n=nodes[j];marked[j]=1
   if(n.zone===b){
    const delta=dist(n,end)+lo
    if(delta<best){best=delta;dest=j}
   }
   for(const {next,way} of n.links){
    const k=lo+dist(n,nodes[next])*(way==='滑索'?.638:1)+(way==='跳板'?3:way==='滑索'?6:0)
    if(k<cost[next]){before[next]=j;cost[next]=k;how[next]=way}
   }
  }
  while(dest>=0){
   const q=nodes[dest]
   route.unshift({x:q.x,z:q.z,way:how[dest]})
   dest=before[dest]
  }
  for(let i=route.length-1;i>0;i--){
   if(dist2(route[i],route[i-1])<.01&&route[i].way==='屋脊')route.splice(i,1)
  }
  while(route.length>1){
   const [p,q]=route
   if(q.way==='滑索')break
   const x=q.x-p.x,z=q.z-p.z,u=start.x-p.x,v=start.z-p.z
   const side=x*v-z*u
   const linedUp=x*u+z*v>0&&side*side<2.67**2*(x*x+z*z)
   if(dist2(start,p)>1.91**2&&!linedUp)break
   route.shift()
  }
  return route
 }

 return {roofPath,join}
}

import {loadCity} from './read'
import {Network} from '../../src/sg/network'
import {Roadbed} from '../../src/sg/roadbed'
import {AccessPoint} from '../../src/sg/access'
import {Footing} from '../../src/sg/footing'
import {createInterface} from 'node:readline'
import {dist,Pose} from '../../src/math'

const a=loadCity(),r=new Roadbed(a),n=new Network(r),f=new Footing(r),access=new AccessPoint(n,f)
const fix=(x:number)=>+x.toFixed(2)
const pos=(p:Pose)=>[fix(p.x),fix(p.z),Math.round(p.yaw*180/Math.PI),fix(p.y)]
const rows=(s:any)=>{
 const p=s.points
 return [s.index,s.kind,s.flags,s.width,Math.round(r.length(s)),Math.round(p[0]),Math.round(p[1]),Math.round(p[p.length-2]),Math.round(p[p.length-1])]
}
function survey(request:any){
 const {type,data}=request
 switch(type){
 case 'roads':
  return (data as string[]).map(name=>{
   const segments=a.streets.filter(s=>s.name===name&&s.kind<6)
   if(request.sort!==false)segments.sort((a,b)=>r.length(b)-r.length(a))
   return [name,segments.length,...segments.slice(0,request.top||7).map(rows)]
  })
 case 'rect':{
  const [x,z,radius,kind=4]=data
  return a.streets.filter(s=>s.left<x+radius&&s.top<z+radius&&s.right>x-radius&&s.bottom>z-radius&&s.kind<=kind&&!(s.flags&32)&&(!request.named||s.name)&&(!request.len||r.length(s)>request.len)).map(s=>[s.name,...rows(s)])
 }
 case 'line':
  return data.map(([id,q=0,lateral=0]:any)=>{
   const s=a.streets[id]
   const p=r.at(s,q<0?r.length(s)+q:q,lateral)
   return [s.name,Math.round(r.length(s)),...pos(p)]
  })
 case 'closest':
  return data.map(([x,z,d=8,service=false]:any)=>{
   return n.near({x,z},{avoidService:!service,tunnel:request.tunnel,heading:d===8?undefined:d*Math.PI/180}).slice(0,request.top||4).map(q=>{
    const p=n.position(q.e,Math.abs(n.start[q.e]-q.chain),0)
    const s=n.street(q.e)
    return [s.name,q.e,s.index,...pos(p),fix(q.distance)]
   })
  })
 case 'lane':
  return data.map(([x,z,h,model]:any)=>{
   const p=access.lane({x,z},{heading:h==null?undefined:h*Math.PI/180,model,service:!!request.service,freeway:true})
   if(!p)return null
   const e=n.near(p,{heading:p.yaw})[0]?.e
   return [...pos(p),e!==undefined?n.street(e).name:'',fix(dist(p,{x,z}))]
  })
 case 'chain':{
  const result=[]
  for(let i=0;i<data.length-1;i++){
   const [x,z,h]=data[i],[u,v]=data[i+1],q=n.route({x,z},{x:u,z:v},{heading:h==null?undefined:h*Math.PI/180,tunnel:request.tunnel})
   if(!q){result.push(null);continue}
   const record:any[]=[]
   for(const l of q.legs){
    const name=n.street(l.e).name||'-',len=Math.abs(l.end-l.start)
    if(len<.001)continue
    if(record.length&&record[record.length-1][0]===name)record[record.length-1][1]+=len
    else record.push([name,len,fix(q.start.x),fix(q.start.z)])
   }
   result.push([Math.round(q.length),Math.round(q.seconds),fix(q.walkIn),fix(q.walkOut),record.map(([n,m])=>n+' '+Math.round(m)).join(' / ')])
  }
  return result
 }
 case 'wet':{
  const result=[]
  for(let i=0;i<data.length-1;i++){
   const [x,z]=data[i],[u,v]=data[i+1],len=Math.hypot(x-u,z-v)
   let good=0,bad=0,first
   for(let j=0;j<=len;j+=1){
    const t=j/len,px=x+t*(u-x),pz=z+t*(v-z)
    const span=request.span||3
    for(const side of [0,-span,span]){
     const xx=px+side*(z-v)/len,zz=pz+side*(u-x)/len
     if(!f.wet(xx,zz,-1.35,true)){
      first||=[fix(xx),fix(zz)]
      bad++
     }else good++
    }
   }
   result.push([Math.round(len),good,bad,first])
  }
  return result
 }
 default:throw Error('Unknown inspection')
 }
}
if(process.argv[2]==='--console'){
 const reader=createInterface({input:process.stdin,terminal:false})
 console.log('Atlas ready')
 for await (const line of reader){
  if(!line||line==='exit')break
  try{
   const result=survey(JSON.parse(line))
   console.log(JSON.stringify(result))
  }catch(e){console.log(String(e))}
  console.log('Atlas ready')
 }
}else if(process.argv[2])console.log(JSON.stringify(survey(JSON.parse(process.argv[2]))))

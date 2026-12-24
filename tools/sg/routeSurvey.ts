import type {Waypoint} from '../../src/sg/places'
import type {Island} from '../../src/sg/island'
import {RoadLine,Entry} from '../../src/sg/life/roadLine'
import {readFileSync} from 'node:fs'
import {inShape} from '../../src/sg/atlas'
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
 case 'shape':
  return data.map((id:number)=>{
   const t=a.towers.find(b=>b.id===id)
   return t?[id,fix(t.h),fix(t.x),fix(t.z),t.form,fix(a.height.y(t.x,t.z)),...Array.from(t.points).map(fix)]:[id]
  })
 case 'parcels':{
  const [x,z,radius=32]=data
  const names=JSON.parse(readFileSync('output/sg2070/buildings.json','utf8'))
  return a.towers.filter(t=>t.left<x+radius&&t.right>x-radius&&t.top<z+radius&&t.bottom>z-radius)
   .sort((t,v)=>dist(t,{x,z})-dist(v,{x,z})).slice(0,request.top||28)
   .map(t=>[t.id,names[t.id]||'-',t.form,fix(t.h),fix(t.x),fix(t.z),fix(t.right-t.left),fix(t.bottom-t.top)])
 }
 case 'tower':{
  const names=JSON.parse(readFileSync('output/sg2070/buildings.json','utf8'))
  const rows=a.towers.filter(t=>typeof data==='string'?new RegExp(data,'i').test(names[t.id]||''):data.includes(t.id))
  return rows.slice(0,request.top||32).map(t=>[names[t.id],t.id,Math.round(t.x),Math.round(t.z),Math.round(t.left),Math.round(t.top),Math.round(t.right),Math.round(t.bottom),fix(t.h)])
 }
 case 'ground':
  return data.map(([x,z]:number[])=>{
   const c=a.cell(x,z),v=c.towers.find(t=>inShape(x,z,t))
   const s=a.distanceToStreet(x,z,100)
   return [x,z,fix(a.height.y(x,z)),fix(f.at(x,z)),v?.id??'',v?.h??'',s.road?.name||'',fix(s.d),a.water(x,z)]
  })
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
 case 'survey':
  return data.map(([x,z,w,h,step=2,by=15]:any)=>{
   const result=[]
   for(let v=z;v<=z+h;v+=by){
    const row=[v]
    let last=false
    for(let u=x;u<=x+w;u+=step){
     const wet=f.wet(u,v,-1.35,true)
     if(wet!==last)row.push(wet?u:u-step)
     last=wet
    }
    if(last)row.push(x+w)
    result.push(row)
   }
   return result
  })
 case 'plaza':
  return data.map(([x,z,h=0,y]:any)=>{
   const p=access.plaza({x,z},h*Math.PI/180,y,24)
   return p?[...pos(p),fix(dist(p,{x,z}))]:[]
  })
 case 'route':
  return data.map(([[x,z,h],[u,v],step=220]:any)=>{
   const q=n.route({x,z},{x:u,z:v},{heading:h==null?undefined:h*Math.PI/180,tunnel:request.tunnel})
   if(!q)return []
   let chain=0,next=0,last=''
   const result:any[]=[]
   for(const l of q.legs){
    const name=n.street(l.e).name||'-',len=Math.abs(l.end-l.start)
    if(len<.001)continue
    if(name!==last&&!request.flat)next=chain
    while(next<=chain+len){
     const p=n.position(l.e,Math.abs(l.start-n.start[l.e])+next-chain,0)
     result.push([Math.round(next),name,...pos(p)])
     next+=step
    }
    last=name;chain+=len
   }
   return result
  })
 case 'league':{
  const pins:Waypoint[]=data.map(([x,z,h,y]:number[],k:number)=>({x,z,y,yaw:h==null?undefined:h*Math.PI/180,mode:'car',group:'',id:String(k),title:'',en:''}))
  const line=RoadLine.join({n,atlas:a} as Island,pins,request.lane??.5)
  if(!line)return [['no route']]
  const run=new Entry(line,-1,.84,1,2,0xffffff)
  while(!run.done&&run.time<3600)run.tick(1/30)
  const result:any[][]=[['length',fix(line.length),fix(run.time)]]
  let prev=0
  for(let j=0;j<line.stations.length;j++){
   const station=line.stations[j],route=line.routes[j],a=line.sample(station)
   const streets:string[]=[]
   for(const m of route.legs){
    const name=n.street(m.e).name||'*'
    if(name!==streets.at(-1)&&Math.abs(m.end-m.start)>2)streets.push(name)
   }
   result.push([j,Math.round(station-prev),fix(route.walkIn),fix(route.walkOut),fix(dist(a,pins[j+1])),fix(a.y-(pins[j+1].y??a.y)),streets.join(' → ')])
   prev=station
  }
  if(request.spacing)for(let j=0;j<=line.length;j+=request.spacing){
   const q=line.sample(j)
   result.push([j,...pos(q)])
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
 reader.close();process.stdin.unref()
}else if(process.argv[2])console.log(JSON.stringify(survey(JSON.parse(process.argv[2]))))

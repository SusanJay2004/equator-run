import {at,abs,cos,sin,dist,dist2,heading,lerp,mix,mod,offset,smooth,TAU,wrap,type P} from './math'
import {bridges,riverFloor,reed,deskSpot,tables} from './riverPlan'
import {ferries,type Launch} from './boatPath'
import type {Walker,Activity} from './promenade'

type Put=(a:Walker)=>void
type Route={nodes:P[];stops:number[];span:number;crowd:number;v:number;seed:number}
const routes:Route[]=[]
const PI=Math.PI
function lane(nodes:number[][],crowd:number,v:number,seed:number,back=false){
 const path=nodes.map(([x,z])=>at(x,z))
 if(back)path.push(...path.slice(1,-1).reverse())
 path.push(path[0])
 const stops=[0]
 for(let i=1;i<path.length;i++)stops.push(stops[i-1]+dist(path[i-1],path[i]))
 routes.push({nodes:path,stops,span:stops.at(-1)!,crowd,v,seed})
}
// The bridge decks and ramps are used by the same walkers as the doorways.
// Routes follow the narrow passages between real tables, walls and planters.
lane([[-116.628,-223.818],[-64.197,-223.818],[-64.32,-163.216],[-116.517,-163.216]],20,1.4,113)
lane([[-116.058,-222.172],[-116.058,-164.87],[-64.751,-164.87],[-64.676,-222.172]],19,1.224,217)
lane([[-157.424,-223.467],[-43.29,-223.467],[-42.621,-164.399],[-158.91,-164.399]],26,1.575,313)
lane([[-40.144,-270.1],[-40.733,-208.541],[-40.079,-171.301],[-39.091,-126.266]],18,1.334,419,true)
lane([[-37.915,-128.844],[-37.874,-173.871],[-38.442,-220.82],[-38.101,-266.728]],22,1.188,513,true)
lane([[-42.876,-264.884],[-42.061,-201.125],[-42.875,-130.847]],19,1.458,617,true)
lane([[-70.434,-256.533],[-70.619,-228.492],[-64.59,-228.316],[-64.211,-217.316],
 [-70.532,-217.29],[-70.404,-170.744],[-64.211,-170.722],[-64.287,-158.315],[-70.434,-158.125],[-70.619,-138.75]],17,1.303,719,true)
lane([[-116.425,-260.116],[-116.423,-227.68],[-117.049,-218.7],[-116.399,-200.124],[-116.617,-131.746]],16,1.48,827,true)
lane([[-14.281,-221.662],[-62.199,-221.804],[-115.174,-221.766]],10,1.215,941,true)
lane([[-115.911,-165.645],[-32.408,-165.703],[-14.473,-165.613]],11,1.196,1037,true)
lane([[-119.745,-259.115],[-120.034,-238.492],[-120.125,-231.637]],4,1.19,1157,true)
lane([[-108.217,-253.447],[-108.154,-228.489],[-114.423,-228.118],[-116.716,-228.669]],6,1.16,1249,true)
lane([[-31.865,-157.927],[-40.687,-159.284],[-62.077,-158.711]],5,1.373,1357,true)
lane([[-155.955,-267.712],[-114.884,-267.074],[-115.443,-255.373]],6,1.561,1463,true)

function moving(route:Route,i:number,time:number,night:boolean,damp:boolean){
 const {nodes,span,seed,crowd,v,stops}=route
 const n=i+seed*97
 const pace=v+.071*sin(n*24.74)
 const s=mod((time*pace+(i+.113*sin(n*133.91))*span/crowd+seed*3.173),span)
 let j=1
 while(s>=stops[j])j++
 const a=nodes[j-1],b=nodes[j],dist=s-stops[j-1]
 const t=dist/(stops[j]-stops[j-1])
 const yaw=heading(a,b)
 const d=sin(.287*time+seed+i*117)*.088+(i%2?.117:-.118)
 const p=offset(mix(a,b,t),yaw,0,d)
 const last=nodes[j-2]??nodes[nodes.length-2],next=nodes[j+1]??nodes[1]
 const left=wrap(heading(last,a)-yaw),right=wrap(heading(b,next)-yaw)
 const start=1-smooth(.012,.401,dist),end=1-smooth(.012,.401,stops[j]-s)
 // Small steering anticipation; the soles follow the analytical deck profile.
 const dir=yaw+.5*start*left+.5*end*right
 const cover=abs(p.x+40)<7.362&&abs(p.z+197)<64.238||abs(p.x+64.114)<1.23||abs(p.x+120)<1.083
 const w:Walker={...p,y:riverFloor(p)+.023,yaw:dir,step:time*pace*3.74+n,speed:pace,seed:n,skin:n%12,
  cover,panic:0,bag:n%7===0}
 if(n%17===2)w.activity=night?'call':'text'
 return w
}
const activities:Activity[]=['sip','chat','eat','text','chat','sip','wave']
function atRest(q:P,dir:number,n:number,activity?:Activity,sit=0,cover=true):Walker{
 const seed=7143+n*233
 return {...q,y:riverFloor(q)+.021,yaw:dir,step:seed*.661,speed:0,seed,skin:seed%12,cover,panic:0,activity,sit}
}
function aboard(p:Launch,k:number,put:Put,empty:boolean){
 const place=(n:number,x:number,z:number,dir:number,activity:Activity|undefined,height:number)=>{
  const a=atRest(offset(p,p.yaw,-z,x),dir+p.yaw,n+181+131*k,activity,height)
  a.y=p.y+1.012+x*p.roll-z*p.pitch
  put(a)
 }
 place(0,0,-1.999,0,undefined,.526)
 for(const s of [-1,1])for(const [i,z] of [-2.652,-1.112,.436,1.969,3.121].entries()){
  if(empty&&i!==3||s<0&&i===0||s>0&&i===2)continue
  const n=i+2+(s>0?5:0)
  place(n,s*1.274,z,-s*1.563,n%3===1?'camera':n%3===2?'chat':'text',.552)
 }
}
function shore(time:number,eye:P,range:number,night:boolean,rain:number,put:Put){
 for(const [i,p] of tables.entries()){
  if(dist2(eye,p)>(range*.831)**2)continue
  for(let j=0;j<4;j++){
   const id=i*4+j
   if((j===1||j===3)&&(!night||id%3===1)||!night&&i===3||rain>.57&&i%3===0)continue
   const a=j*TAU*.25+(i%2?.216:.092)
   const q=at(p.x+cos(a)*1.164,p.z+sin(a)*1.164)
   put(atRest(q,a-PI*.5+.054*sin(time+i),id,activities[(id*3+1)%7],.462))
  }
 }
 // A couple at the rail, a launch ticket agent, photo stops and an
 // orderly queue on the landing. Nobody appears in the middle of a ramp.
 const q=at(deskSpot.x+.017,deskSpot.z-.536)
 const clerk=atRest(q,PI*.926,62,'serve')
 put(clerk)
 for(let i=0;i<4;i++){
  const p=at(-104.363-.051*(i%2),-195.635+i*1.224)
  put(atRest(p,1.627+.077*sin(time*.371+i),66+i,i===3?'camera':i===0?'text':i===2?'wave':undefined,0,false))
 }
 for(const [i,b] of bridges.entries()){
  for(const s of [-1,1]){
   const spot=at(reed.x+s*(3.71+4.12*i),b.z+s*(b.wide-.927))
   put(atRest(spot,s>0?PI:0,100+i*4+s,'camera',0,false))
   const partner=at(spot.x+1.223,spot.z+s*.122)
   put(atRest(partner,s>0?PI+.62:-.437,120+i*4+s,'chat',0,false))
  }
 }
 for(let j=0;j<9;j++){
  const x=j%2?-36.717:-43.61,z=-249.412+j*12.9
  const a=at(x,z),b=at(x+(j%2?.387:-.625),z+.863)
  put(atRest(a,heading(a,b),300+2*j,j%3===1?'text':'chat'))
  put(atRest(b,heading(b,a),301+2*j,j%4===0?'sip':'chat'))
 }
}
export function riversideLife(eye:P,range:number,time:number,hour:number,rain:number,put:Put,boats?:Launch[]){
 if(dist2(eye,reed)>(range+113)**2)return
 const night=hour>=17.7||hour<2.4,quiet=hour>=2.4&&hour<8.442
 if(!quiet)shore(time,eye,range,night,rain,put)
 for(const [k,p] of (boats??ferries(time)).entries())if(dist2(p,eye)<(range*.893)**2)aboard(p,k,put,!k&&!p.pace)
 for(const route of routes)for(let i=0;i<route.crowd;i++){
  if(quiet&&i%4!==1||!night&&i%5===0||rain>.48&&i%5===2)continue
  const a=moving(route,i,time,night,rain>.46)
  if(dist2(eye,a)<range*range)put(a)
 }
}

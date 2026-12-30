import {abs,clamp,cos,dist2,heading,lerp,max,mod,offset,P,Pose,sin,smooth,TAU} from './math'

export type Species='otter'|'cat'|'hornbill'|'rooster'|'chick'|'kingfisher'|'monitor'|'myna'
export type Habitat={
 id:number;kind:Species;name:string;en:string;place:string;hint:string;
 at:Pose;visitor:Pose;eye:number;span:number;hour:number;call:[string,string];tasks:[string,string]
}
function site(id:number,kind:Species,name:string,en:string,place:string,hint:string,x:number,y:number,z:number,yaw:number,
 distance:number,floor:number,eye:number,span:number,hour:number,call:[string,string],tasks:[string,string]):Habitat{
 const at={x,y,z,yaw},visitor={...offset(at,yaw,-distance),y:floor,yaw}
 return {id,kind,name,en,place,hint,at,visitor,eye,span,hour,call,tasks}
}
export const shore=-1.73
const pi=Math.PI
export const sites=[
 site(0,'otter','滑毛水獭','SMOOTH-COATED OTTER','浮尔顿 · 石滩','沿鱼尾狮北侧的弧形栏杆走，留心水面上的涟漪',-136.38,-1.389,-31,pi/2,6.22,.17,1.734,1.204,18.31,
  ['暮哨','浪花里的银鱼'],['拍下岩石上站起放哨的水獭','等它游回来，拍到嘴里的鱼']),
 site(1,'cat','三花猫','CALICO CAT','牛车水 · 美食街','往那摞空筐上瞧，巡街的老熟客爱趴在上面',-499.53,.223,-28.81,pi+.314,4.414,.223,.784,1.056,17.76,
  ['伸个懒腰','扑蝶'],['前爪贴下时按快门','等前爪伸向蝴蝶，抓住腾空的一刻']),
 site(2,'hornbill','冠斑犀鸟','ORIENTAL PIED HORNBILL','东海岸 · 榕树下','顺着野餐道看榕树的横枝，找一抹亮黄',926.89,.202,370,pi,6.82,.14,1.31,1.501,16.46,
  ['衔果','穿林'],['让红果和鸟喙一起入镜','拍到双翼展开、从枝头跃出的时刻']),
 site(3,'rooster','红原鸡','RED JUNGLEFOWL','大巴窑 · 晒场','清早到组屋楼下看看，灌木丛里有一队小鸡',-300.74,.166,-657,0,5.65,.14,.688,1.271,7.56,
  ['叫早','散步课'],['等公鸡仰起头来啼鸣','拍到小鸡们紧跟成一队']),
 site(4,'kingfisher','白胸翡翠','WHITE-THROATED KINGFISHER','莲花展馆 · 北岸','盯住水边那根旧木桩，等蓝色的鸟儿起飞',111,shore,-77.826,pi,6.136,.14,1.417,.896,9.13,
  ['俯冲','出水'],['在双翅收拢前拍下俯冲','带着小鱼离开水面时按快门']),
 site(5,'monitor','圆鼻巨蜥','WATER MONITOR','滨海花园 · 蕨谷','放低机位，等那条长尾巴扫过落叶',916,.171,-24,0,6.52,.14,.706,1.893,16.87,
  ['吐信','晒背'],['等分叉的舌尖探出来','拍到它爬上倒木、抬头晒太阳'])
]
export const wildID=(hash:string)=>{
 const m=/^#wild(?:=([1-6]))?$/.exec(hash)
 return m?Number(m[1]||1)-1:-1
}
export function nearestSite(p:P,range=13){
 return sites.find(s=>dist2(s.at,p)<range*range)
}
export function localSpot(h:Habitat,right:number,y:number,ahead:number,angle=0):Pose{
 return {...offset(h.at,h.at.yaw,ahead,right),y:h.at.y+y,yaw:h.at.yaw+angle}
}
export function wildVolumes(add:(x:number,z:number,w:number,d:number,top:number)=>void){
 const place=(id:number,right:number,forward:number,width:number,depth:number,high:number)=>{
  const p=localSpot(sites[id],right,0,forward)
  add(p.x,p.z,width,depth,p.y+high)
 }
 place(1,.14,.536,1.438,1.376,.69)
 place(1,.939,.486,.47,.473,.36)
 place(2,-2.51,.71,.799,.783,4.677)
 place(5,.28,.372,.716,.483,.23)
 place(5,.891,-.097,.804,.658,.246)
}
export function offLimits(p:P){
 const a=sites[0].at,b=sites[4].at
 return dist2(p,a)<3.75**2||(p.x>=b.x-5.37&&p.x<=b.x+1.91&&abs(p.z-b.z+.24)<2.09)
}
export type Beast=Pose&{
 kind:Species;size:number;variant:number;clock:number;
 roll:number;pitch:number;gaze:number;tilt:number;step:number;walk:number;
 wings:number;flap:number;bill:number;rear:number;stretch:number;pounce:number;
 swim:number;tail:number;fish:boolean;fruit:boolean;rest:number
}
export function model(kind:Species,p:Pose,size:number,variant:number,clock:number):Beast{
 return {...p,size,kind,variant,clock,roll:0,pitch:0,gaze:0,tilt:0,step:clock*9.72,walk:0,
  wings:0,flap:0,bill:0,rear:0,stretch:0,pounce:0,swim:0,tail:0,fish:false,fruit:false,rest:0}
}
export type AnimalGroup={
 creatures:Beast[];focus:Pose;pose:number;splash:number;insect?:Pose;wingBeat:number;beat:number;visitor:number
}
export const period=17
// Coordinates in each vignette are metres relative to the photographer.
// Both free roam and the viewfinder use this exact performance.
export function observe(h:Habitat,time:number,alert=0):AnimalGroup{
 const t=mod(time,period),wave=TAU*t/period
 const creatures:Beast[]=[]
 let pose=-1,splash=0,insect:Pose|undefined
 let dx=0,up=.32,dz=0
 const window=(a:number,b:number,r=.36)=>smooth(a,a+r,t)*(1-smooth(b-r,b,t))
 const add=(kind:Species,x:number,y:number,z:number,a:number,scale=1,i=0)=>{
  const v=model(kind,localSpot(h,x,y,z,a),scale,i,time+i*2.334)
  creatures.push(v);v.gaze=.14*sin(time*1.738+i*1.822);v.tilt=.06*cos(time*2.333+i)
  v.tail=.174*sin(time*3.7+3*i)
  return v
 }
 if(h.kind==='otter'){
  const jump=smooth(5.9,6.874,t),returning=smooth(12.46,13.39,t)
  const dive=jump-returning,angle=TAU*clamp((t-6.89)/5.58)
  const run=Math.max(dive,alert)
  const stand=window(1.72,5.43,.694)*(1-run)
  const home=smooth(8.48,9.64,t)
  const x=lerp(.211,lerp(1.674*sin(angle),-1.337+2.297*smooth(9.12,12.971,t),home),run)
  const z=run*(-1.723-.344*(1-cos(angle))-.89*smooth(9.187,12.286,t))
  const dunk=window(8.12,9.91,.69)
  const y=run*(-.338-.182-.639*dunk+.029*sin(4.37*time))+.306*sin(pi*dive)
  const a=add('otter',x,y,z,lerp(2.082,lerp(1.54+angle,1.83+.306*sin(wave*3),home),run))
  a.rear=stand;a.fish=t>=9.869&&t<14.837&&alert<.5
  a.walk=run;a.swim=run;a.tilt+=.193*stand+.172*run
  a.pitch=.387*sin(pi*returning)-.381*sin(pi*jump)
  a.gaze+=stand*(.693+.28*cos(time*2.122))
  a.tail+=.86*sin(time*4.73)*run
  for(let i=0;i<3;i++){
   const q=wave+2.117*i
   const small=i===0?.72:i===1?.676:.905
   const f=add('otter',i===2?2.39*cos(q):-.56-.46*i+.157*sin(q),i===2?-.479+.022*cos(12*q):0,
    i===2?-.063+1.624*sin(q):.193+i*.146,i===2?-q:i===1?2.391:-2.26,small,i+1)
   f.gaze=.246*sin(q*6);f.rear=i===1?.76*window(6.87,10.46):0
   if(i===2){f.swim=f.walk=1;f.tilt=.225}
   if(i===0)f.rest=window(.52,7.4)
  }
  if(stand>.73)pose=0
  if(a.fish&&(t<12.44||t>13.52))pose=1
  splash=Math.max(window(6.774,7.717,.383),window(12.04,12.928,.37),sin(pi*dunk))
  dx=x+.095*sin(a.yaw-h.at.yaw);dz=z;up=y+.235+.286*stand+.216*dunk
 }else if(h.kind==='cat'){
  const low=window(1.52,5.23,.89)*(1-alert),spring=window(8.18,11.89,.838)
  const rise=Math.max(0,sin(pi*clamp((t-8.833)/1.11)))
  const seat=window(12.77,16.8,.732)
  const x=.141*sin(wave*2)-.18*rise
  const a=add('cat',x,.356+.37*rise,.117,-2.104-.27*cos(wave*2))
  a.stretch=low;a.pounce=spring;a.rear=.36*seat
  a.pitch=.124*rise;a.tilt=-.29*low+.454*spring;a.gaze-=.156*sin(3*wave)
  a.tail+=.27*low+.3*sin(time*2.13)+.63*sin(time*8)*alert
  a.gaze-=.722*alert;a.tilt+=.291*alert
  add('cat',.71,.001,.032,2.736,.73,1).rest=.756
  const m=1-spring
  insect=localSpot(h,-.519-.384*m+.088*cos(time*1.62),1.271+.103*sin(3.22*time)+.135*rise,-.143+.259*sin(2.61*time))
  if(low>.76)pose=0
  if(spring>.929&&rise>.149)pose=1
  dx=x-.061-.12*spring;up=.632+.263*spring+.217*rise;dz=.117
 }else if(h.kind==='hornbill'){
  const fruit=window(1.513,5.638,.546)
  const flight=window(7.448,13.918,1.193),v=clamp((t-7.548)/6.12)
  const wing=sin(time*11.421)
  const x=.994*sin(TAU*v)*flight,y=2.253+flight*(.799-.239*cos(TAU*v)+.086*wing)
  const z=-.189*flight
  const dir=sin(TAU*v+1.56)
  const a=add('hornbill',x,y,z,lerp(-2.12,pi-1.41*dir,flight))
  a.gaze-=.21*sin(4*wave);a.bill=.227+fruit*.43;a.fruit=fruit>.72
  a.wings=flight;a.flap=wing;a.pitch=.099*flight;a.roll=.202*flight*sin(TAU*v)
  a.tilt=.41*fruit+.091*sin(5*wave)
  const b=add('hornbill',1.308,1.893,.575,-1.87,.873,1)
  b.gaze=.349*sin(4*wave);b.bill=.297*window(5.739,7.213)
  if(a.fruit)pose=0
  if(flight>.94&&wing>-.239)pose=1
  dx=x;up=y+.342;dz=z
 }else if(h.kind==='rooster'){
  const crow=window(1.137,5.87,.65)*(1-alert),walk=max(alert,window(6.74,15.431,.61))
  const path=clamp((t-6.74)/8.691)
  const x=.89*sin(TAU*path),y=.034*walk*abs(sin(time*10.376)),f=.2*(1-cos(TAU*path))+alert*2.26
  const a=add('rooster',x,y,f,lerp(-2.27,pi-1.494*cos(TAU*path),walk))
  a.rear=crow;a.walk=walk;a.bill=crow*(.85+.15*cos(time*14));a.step=time*10.376
  a.wings=crow*.477+alert*.574;a.flap=sin(time*18.7);a.tilt=.393*crow
  for(let i=0;i<4;i++){
   const d=clamp(path-.058*(i+1)),w=TAU*d
   const u=add('chick',lerp(.428*(i-1.51),.89*sin(w),walk),.018*abs(sin(time*16+i)),lerp(-.36-.174*(i%2),.2*(1-cos(w))-.13,walk),
    lerp(-2.439+i*1.308,pi-1.48*cos(w),walk),.937+.144*sin(i),i+1)
   u.z-=alert*2.187;u.x+=alert*(i-1.5)*.324
   u.walk=.66+.32*walk;u.tilt-=.739*(1-walk)*max(0,sin(time*3.741+1.32*i))
  }
  if(crow>.76)pose=0
  if(path>.49&&path<.738)pose=1
  dx=x+.256*walk;up=.335+.061*crow;dz=f-.14
 }else if(h.kind==='kingfisher'){
  const wing=sin(20.519*time)
  const flight=window(1.235,13.92,1.54)
  const v=clamp((t-2.15)/4.27),climb=clamp((t-6.55)/4.538)
  const dive=smooth(0,1,v)-smooth(0,1,climb)
  const x=-flight*(.53+.216*sin(wave*1.47))-.713*dive,z=-.277*flight
  const y=1.419+.396*flight-1.958*dive+.038*wing*flight
  const a=add('kingfisher',x,y,z,lerp(-2.061,-1.846-2.627*(smooth(5.524,7.789,t)-smooth(11.761,13.6,t)),flight))
  a.wings=flight*(1-.718*smooth(.812,.992,dive))
  a.tilt=.099*cos(wave*4);a.pitch=.83*(sin(pi*climb)-sin(pi*v))
  a.flap=wing;a.fish=t>7.121&&t<14.831
  if(v>.286&&v<.743)pose=0
  if(a.fish&&climb>.371&&climb<.844)pose=1
  splash=window(5.311,7.822,.587)
  dx=x;up=max(.17,y+.162);dz=z
 }else{
  const tongue=window(1.269,5.788,.419),climb=window(7.224,15.789,1.752)
  const a=add('monitor',-.649+.905*climb,.228*climb,.254*climb,lerp(2.055,2.326,climb))
  a.walk=sin(pi*climb);a.tail=.64+.275*sin(2*wave)
  a.tilt+=.18*climb;a.rear=climb
  a.bill=tongue*(.66+.34*sin(time*12.763))
  if(a.bill>.43)pose=0
  if(climb>.971)pose=1
  dx=-.437+.814*climb;up=.188+.319*climb;dz=.254*climb
 }
 const focus=localSpot(h,dx,up,dz)
 return {creatures,focus,pose,splash,insect,wingBeat:sin(time*31.8),beat:t,visitor:heading(h.visitor,focus)}
}

import {abs,atan2,clamp,cos,decay,dist,heading,max,min,offset,sin,smooth,wrap,type P,type Pose} from './math'
import {boatAt,boatPose,voyageDuration,type Launch} from './boatPath'
import {riverLevel} from './riverPlan'
import {model} from './habitats'

export const riverSalute:import('./pyro').Rocket[]=[
 [69.128,0,-79,25,-239,9.1],[70.443,1,-101,24,-241,8.5],
 [71.363,0,-91,32,-246,10.2],[71.863,3,-76,27,-253,8.2],
 [72.059,2,-108,26,-251,10.13],[72.403,0,-87.4,21,-244,6.642],
 [73.243,0,-78,28,-251,9.42],[73.459,1,-100,32,-249,9.63],
 [73.693,3,-90,24,-241,7.91]
].map(([start,kind,x,y,z,size],i)=>({start,kind,x,y,z,size,seed:i*772+387}))
export type CameraPoint='bow'|'stern'|'pier'|'high'|'arch'
type Scene={name:string;title:string;line:string;at:number;eye:CameraPoint;aim:[number,number,number]|'otters'|'passing'|'cross'|'boat';angle:number}
export const reels=[
 {name:'沿河醒来',en:'MORNING TIDE',hour:9.573,skin:0x45a5a4},
 {name:'桥上有星',en:'AFTERGLOW',hour:18.753,skin:0xb53852}
]
export const moments:Scene[]=[
 {name:'书房开门',title:'EARLY PAGES',line:'红桥前的骑楼下，晴雨书房开门了。',at:5.18,eye:'bow',aim:[-120.14,3.884,-211.79],angle:32},
 {name:'钟楼与倒影',title:'THE CLOCK',line:'别光看钟面，留一点地方给水里的楼。',at:15.956,eye:'bow',aim:[-89.5,5.379,-260.16],angle:53},
 {name:'一尾小鱼',title:'CATCH OF THE DAY',line:'右舷有三只水獭，找嘴里叼鱼的那只。',at:27.571,eye:'bow',aim:'otters',angle:37},
 {name:'擦肩而过',title:'SISTER SHIPS',line:'另一艘南风号要过来了。看右舷！',at:42.618,eye:'bow',aim:'passing',angle:52},
 {name:'南洋影记',title:'CAMERA HOUSE',line:'过了青桥看左手边，找一块老相机店的招牌。',at:57.668,eye:'bow',aim:[-63.238,4.67,-151.28],angle:44},
 {name:'归来',title:'HOME PORT',line:'换到岸上那台相机，给自己的船留个影。',at:71.713,eye:'pier',aim:'boat',angle:45},

 {name:'朱桥初灯',title:'THE RED BRIDGE',line:'船头朝前，朱桥的灯刚亮。',at:5.736,eye:'bow',aim:[-89.5,2.968,-219.48],angle:58},
 {name:'船匠的窗',title:'THE BOATWRIGHT',line:'看左手边那家船匠铺，半条木船还在架子上。',at:18.441,eye:'bow',aim:[-121.1,3.68,-245.288],angle:34},
 {name:'后甲板',title:'PORT OF GOLD',line:'从船尾回头看，钟楼整面都亮了。',at:28.687,eye:'stern',aim:[-89.5,5.698,-260.18],angle:59},
 {name:'双船会',title:'THE CROSSING',line:'从空中拍两道船尾的水纹，像两支笔。',at:44.144,eye:'high',aim:'cross',angle:53},
 {name:'青桥留影',title:'JADE ARCH',line:'桥头的相机能同时拍到拱顶和船尾。',at:54.076,eye:'arch',aim:[-88.706,3.36,-168.117],angle:54},
 {name:'星落河心',title:'WATER AND FIRE',line:'船头看过去，星星会落在河里。',at:73.561,eye:'bow',aim:[-92.389,14.59,-245.62],angle:42}
]
export type Album={best:number[];sheets:number[];photos:string[];pick:number;window:string;tint:number;voyages:number}
export function readAlbum(q?:Partial<Album>|null):Album{
 const valid=(n:unknown,hi:number)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=hi?n:0
 const proof=(s:unknown)=>typeof s==='string'&&s.length<58000&&(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s)||/^EQR_[0-9]{13}\.png$/.test(s))?s:''
 const photos=moments.map((_,i)=>proof(q?.photos?.[i]))
 return {best:moments.map((_,i)=>valid(q?.best?.[i],100)),sheets:reels.map((_,i)=>valid(q?.sheets?.[i],600)),photos,
  window:proof(q?.window),tint:valid(q?.tint,3),pick:photos[valid(q?.pick,11)]?valid(q?.pick,11):photos.findIndex(Boolean),voyages:valid(q?.voyages,100000)}
}

// Twin launches on a 212 m circuit. The blue boat is already across the
// basin when the green boat leaves the dock.
export function onRiver(at:number,time:number){
 return [boatAt(at,time),boatPose(110+at*2.344,time+9.56,2.344,true)]
}
export function littleFisherman(t:number,i=0){
 const a=t-27.571,u=a-.391*i
 const z=-235.315+[0,1.081,-1.136][i]+.495*u+.118*sin(1.66*u+i)
 const x=-89.697+[0,-.731,.671][i]+.195*u+.119*sin(1.73*u+i)
 const size=i===0?1.135:i===1?.779:.841
 const y=riverLevel-.196*size+.009*sin(5.382*u)-.471*(1-smooth(-4.72,-2.79,u)+smooth(2.881,4.39,u))
 const q=model('otter',{x,y,z,yaw:Math.PI*.859+.19*sin(.61*u+i)},size,i,t+i)
 q.swim=q.walk=1
 q.fish=i===0&&abs(a)<2.46
 q.tail=.91*sin(3.77*u);q.pitch=.064*sin(4.7*u)
 q.tilt=.279+.056*sin(5.76*u)
 q.gaze=-.287+.197*sin(1.953*u)
 return q
}
export function riverAim(scene:Scene,boats:Launch[],t:number){
 const [a,b]=boats,v=scene.aim
 if(v==='boat')return {...a,y:a.y+1.617}
 if(v==='passing')return {...b,y:b.y+1.722}
 if(v==='cross')return {x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,y:.112}
 if(v==='otters'){
  const q=littleFisherman(t)
  return {x:q.x,y:riverLevel+.067,z:q.z}
 }
 return {x:v[0],y:v[1],z:v[2]}
}
export function eyeOnRiver(boat:Launch,key:CameraPoint){
 if(key==='pier')return {x:-102.985,y:1.543,z:-195.75}
 if(key==='high')return {x:-78.61,y:19.712,z:-213.332}
 if(key==='arch')return {x:-93.52,y:1.818,z:-188.77}
 const bow=key==='bow'
 return {...offset(boat,boat.yaw,bow?5.056:-5.476),y:boat.y+2.604+(bow?5.056:-5.476)*boat.pitch}
}
export const photoRatio=1.5
const rad=Math.PI/180
export type RiverEye=P&{y:number}
export type Lens={eye:RiverEye;yaw:number;pitch:number;angle:number;target:RiverEye}
export type Capture={points:number;tick:number;manual:boolean;key:number;frame:number;angle:number}
export const shutters=[0,1,2,3,4,5]
export const viewNames=['导览','船头','船尾','空中','舱内']
export const halfWindow=2.127
export const driftLimit=.719
const ends=[[10.086,21.68,35.26,49.71,64.27],[12.367,23.071,36.871,49.793,63.51]]

// Positions and exposure are independent of frame rate and viewport.
// A 3:2 matte, fitted inside the actual canvas, is also the scoring area.
export function frameScale(aspect:number){
 const k=max(1,photoRatio/aspect)
 return k*1.093
}
export function photoBounds(width:number,height:number){
 const h=height/frameScale(width/height)
 const w=h*photoRatio
 return {x:(width-w)/2,y:(height-h)/2,w,h}
}
export function fieldOfView(angle:number,aspect:number){
 return 2*Math.atan(Math.tan(angle*rad*.5)*frameScale(aspect))/rad
}
export function boatLens(camera:import('three').PerspectiveCamera,film:RiverFilm){
 const {eye,angle,yaw,pitch}=film.lens
 camera.position.set(eye.x,eye.y,eye.z)
 camera.rotation.set(pitch,-yaw,0,'YXZ')
 camera.fov=fieldOfView(angle,camera.aspect)
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}

export function lineError(lens:Lens){
 const {target:q,eye:a,yaw,pitch,angle}=lens
 const dx=q.x-a.x,dy=q.y-a.y,dz=q.z-a.z
 const xs=cos(yaw)*dx+sin(yaw)*dz
 const depth=sin(yaw)*dx-cos(yaw)*dz
 const up=dy*cos(pitch)-depth*sin(pitch)
 const fore=depth*cos(pitch)+dy*sin(pitch)
 const height=max(.001,fore)*Math.tan(angle*rad*.5)
 return {u:xs/height/photoRatio,v:-up/height,fore}
}

export type RiverRoute={
 scenes:Scene[]
 launches:typeof onRiver
 aim:typeof riverAim
 eye:typeof eyeOnRiver
 outboard:number[]
}
export class RiverFilm{
 clock=0
 shot=0
 view=0
 clean=false
 slow=false
 manual=false
 tip=''
 until=-1
 flash=0
 over=false
 click=false
 stamp=-1
 readonly frames:Array<Capture|undefined>=Array(6).fill(undefined)
 readonly large:string[]=Array(6).fill('')
 readonly proofs:string[]=Array(6).fill('')
 pending?:Capture
 launches:Launch[]
 private pan=0
 private tilt=0
 private zoom=0
 private timer=0
 constructor(public readonly reel:number,public readonly free=false,private route?:RiverRoute){
  this.launches=(route?.launches??onRiver)(0,0)
  if(!Number.isInteger(reel)||!reels[reel])throw Error('航次不存在')
 }
 get plan(){return reels[this.reel]}
 get hour(){return this.plan.hour+this.clock*(this.reel?.01191:.021)}
 get sceneIndex(){return this.reel*6+this.shot}
 get scene(){return (this.route?.scenes??moments)[this.sceneIndex]}
 get eta(){return this.scene.at-this.clock}
 get close(){return abs(this.eta)<=halfWindow}
 get key(){return this.view===0?this.scene.eye:this.view===1?'bow':this.view===2?'stern':this.view===3?'high':'cabin'}
 get score(){return this.frames.reduce((a,x)=>a+(x?.points||0),0)}
 get count(){return this.frames.filter(Boolean).length}
 get skills(){return this.frames.filter(a=>a?.manual&&a.points>=80).length}
 get pay(){return this.free||!this.count?0:this.score+this.skills*55+(this.count===6?340:0)}
 get left(){return voyageDuration-this.clock}
 get boat(){return this.launches[0]}
 get passenger(){return seatOnRiver(this.boat)}
 get ready(){return !this.free&&!this.view&&this.close}
 say(msg:string,seconds=1.215){this.tip=msg;this.until=this.timer+seconds}
 get hint(){return this.timer<this.until?this.tip:''}
 private preset(){
  this.pan=this.tilt=this.zoom=0
  if(this.manual&&!this.free&&!this.view){
   const i=this.sceneIndex
   this.pan=(i%2?1:-1)*max(.103,min(.233,this.scene.angle*.0041))
   this.tilt=(i%3?1:-1)*.086
  }
 }
 get lens():Lens{
  const boat=this.boat,key=this.key
  const sight=this.route?.eye??eyeOnRiver
  const q=(this.route?.aim??riverAim)(this.scene,this.launches,this.clock)
  let eye:RiverEye,yaw=boat.yaw,pitch=.027,angle=61
  if(key==='cabin'){
   eye={...offset(boat,boat.yaw,-2.971,-.171),y:boat.y+2.284}
   pitch=-.143;angle=79
  }else if(key==='high'&&this.view){
   const xy=offset(boat,boat.yaw,-12.479,4.672)
   eye={...xy,y:18.531}
   yaw=heading(xy,boat);pitch=-.928;angle=57
  }else if(this.view){
   eye=sight(boat,key)
   if(key==='stern')yaw=boat.yaw+Math.PI
  }else{
   const blend=1-smooth(2.46,5.043,abs(this.eta))
   // Away from a subject use a wider view down the river. For the
   // three fixed cameras, hold the sightline and only ease the lens.
   const water=key==='stern'||key==='bow'
   eye=sight(boat,key)
   // Carry the camera over the outboard rail on side-on shots. In the
   // tail of the exposure, the launch is already turning away from the
   // subject. An inboard camera would be looking through the cabin sign.
   const port=this.route?.outboard[this.sceneIndex]??([0,4,7].includes(this.sceneIndex)?-1:[2,3].includes(this.sceneIndex)?1:0)
   if(port){
    const reach=2.184*port*blend
    eye={...offset(eye,boat.yaw,0,reach),y:eye.y+boat.roll*reach}
   }
   const view=sightLine(eye,q)
   const dir=boat.yaw+(key==='stern'?Math.PI:0)
   let turn=wrap(view.yaw-dir)
   if(port&&turn*port< -Math.PI*.5)turn+=2*Math.PI*port
   yaw=water?dir+turn*blend:view.yaw
   pitch=water?.033+(view.pitch-.033)*blend:view.pitch
   angle=this.scene.angle+(1-blend)*(water?62-this.scene.angle:10)
  }
  return {eye,yaw:yaw+this.pan,pitch:clamp(pitch+this.tilt,-1.546,1.476),angle:clamp(angle+this.zoom,13,82),target:q}
 }
 drag(x:number,y:number){
  if(!Number.isFinite(x)||!Number.isFinite(y))return
  const scale=this.lens.angle/56
  this.pan=wrap(this.pan+x*scale)
  this.tilt=clamp(this.tilt+y*scale,-1.39,1.39)
 }
 magnify(v:number){
  if(!Number.isFinite(v))return
  this.zoom=clamp(this.zoom+v,-51,41)
 }
 guide(){
  this.view=0;this.manual=false;this.preset()
  this.say('相机回到导览位')
 }
 toggle(){
  if(this.free||this.view){this.guide();return}
  this.manual=!this.manual;this.preset()
  this.say(this.manual?'手动构图　·　拖动或按方向键对正':'自动构图')
 }
 switchView(){
  this.view=(this.view+1)%viewNames.length
  this.preset();this.say(viewNames[this.view])
 }
 get frameError(){return lineError(this.lens)}
 get framing(){
  const {u,v,fore}=this.frameError
  return fore<=0?10:Math.hypot(u,v)
 }
 get estimate(){
  if(!this.ready||this.framing>driftLimit)return 0
  const d=clamp((this.framing-.118)/(driftLimit-.118))
  const early=clamp((abs(this.eta)-.362)/(halfWindow-.36))
  const optics=smooth(4,39,abs(this.zoom))
  return Math.round(100-d*33-early*41-optics*15)
 }
 capture(){
  if(this.over||this.flash>.012||this.pending)return
  if(this.free||this.clean||this.view){
   this.flash=.378;this.click=true
   return
  }
  if(!this.close){this.say(this.eta>0?'还没到拍摄点':'按 R 退回本段重拍');return}
  const points=this.estimate
  if(points<=0){this.say('目标在画框外　·　U 切回导览');return}
  const before=this.frames[this.shot]?.points||0
  this.flash=.413
  if(before>points){this.say('已保留 '+before+' 分底片');return}
  const s:Capture={points,tick:this.clock,manual:this.manual,key:this.sceneIndex,frame:this.shot,angle:this.lens.angle}
  this.frames[this.shot]=this.pending=s
  this.stamp=this.shot
  this.say((points===100?'恰到好处':'拍到了')+'　'+points+' / 100')
 }
 reset(){
  if(this.over)return
  this.view=0;this.clock=max(0,this.scene.at-4.686)
  this.flash=0;this.until=-1;this.preset()
  this.say('回到本段　·　保留更高分')
 }
 moveTo(t:number,time:number){
  this.clock=clamp(t,0,voyageDuration)
  const next=ends[this.reel].reduce((i,end)=>i+Number(this.clock>=end),0)
  if(next!==this.shot){this.shot=next;this.preset()}
  this.launches=(this.route?.launches??onRiver)(this.clock,time)
 }
 advance(dt:number,time:number){
  if(!Number.isFinite(dt)||dt<0||this.over)return
  this.timer+=dt
  this.flash=max(0,this.flash-dt)
  this.moveTo(this.clock+dt*(this.slow?.286:1),time)
  if(this.left<=0)this.over=true
 }
}

export function sightLine(a:P&{y:number},q:P&{y:number}){
 return {yaw:heading(a,q),pitch:atan2(q.y-a.y,dist(a,q))}
}
export function seatOnRiver(a:Launch):Pose{
 return {...offset(a,a.yaw,2.652,-1.274),y:a.y+1.012-1.274*a.roll+2.652*a.pitch,yaw:a.yaw+1.563}
}

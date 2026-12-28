import {type Habitat,observe,period,sites} from './habitats'
import {abs,atan2,clamp,cos,dist,hypot,max,min,mod,offset,P,round,sin,smooth} from './math'

export type Entry={photo:string;score:number;time:number;lens:number;f:number;view:number}
export type Journal=(Entry|null)[]
export const assignmentCount=sites.length*2
export const filmAspect=1.5
export const apertures=[1.4,2.8,5.6,16]
export const exposureTitles=['ƒ1.4','ƒ2.8','ƒ5.6','ƒ16']
export const rating=(v:number)=>v>=90?3:v>=74?2:v>0?1:0
export function readJournal(data?:unknown):Journal{
 return Array.from({length:assignmentCount},(_,i)=>{
  if(!Array.isArray(data))return null
  const o=data[i]
  if(!o||typeof o.photo!=='string'||o.photo.length>58240||!/^EQR_\d{12,16}\.png$/.test(o.photo)&&!/^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(o.photo))return null
  if(!Number.isInteger(o.score)||o.score<1||o.score>100)return null
  const number=(v:unknown,d:number,top:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=top?v:d
  return {photo:o.photo,score:o.score,time:number(o.time,0,period),lens:round(number(o.lens,110,1200)),f:Math.floor(number(o.f,1,3)),view:o.view===1?1:0}
 })
}
export const counts=(book:Journal)=>book.filter(Boolean).length
export const nextSite=(book:Journal,current=-1)=>{
 for(let i=0;i<sites.length;i++){
  const a=(i+current+1)%sites.length
  if(!book[a*2]||!book[a*2+1])return a
 }
 return (current+1)%sites.length
}
// The journal is proofed at 3:2. Aperture, field of view and camera position
// are independent of the size of the device around that negative.
export function gate(aspect:number){
 const height=min(.822,aspect/filmAspect*.967)
 return {width:height*filmAspect/aspect,height}
}
export type Eye={x:number;y:number;z:number}
export type Verdict={reason:string;index:number;score:number;stars:number;pay:number;improved:boolean;first:boolean;published:boolean}
export type Sightline={eye:Eye;target:Eye;focal:number;aperture:number;mm:number;angle:number;ratio:number}
export type Shot=Entry&{index:number;verdict:Verdict}
const peak=[[3.43,11.141],[3.26,9.39],[3.316,9.519],[3.171,12.01],[4.361,9.36],[3.13,11.457]]
const seek=[[1.263,9.083],[1.348,8.151],[1.033,7.641],[.781,10.345],[2.891,7.58],[.813,8.089]]
export const tips=[
 ['昂起头时，给视线方向留一点空间。','水里有气泡。等鱼露出水面，向前留出一点余地。'],
 ['爪尖压到筐沿，尾巴会慢慢翘高。','观察蝴蝶下落的方向，可以长按 Shift 减速。'],
 ['鸟喙之间的红果是这张照片的主角。','留出天空，等翅膀展开。'],
 ['镜头贴近地面，鸡冠会落在蓝色的外墙上。','别把最后一只小鸡留在画面外。'],
 ['离开木桩时，留意喙尖指向水面的角度。','浪花落下，等它再一次张开双翅。'],
 ['舌尖的蓝紫色一闪而过。','把倒木和背后的擎天树一起拍进去。']
]
export const captions=[
 '最后一束光还挂在桥拱上，一家四口挤上了潮湿的石头。','小鱼划开水面，涟漪碰到石滩又折回来。',
 '筐是空的，坐席已经有人了。','隔壁桌还在等餐，它盯上了一只橘色的蝴蝶。',
 '一颗果实，给长长的鸟喙添了一个红色的句号。','只听见风从两片翅膀中间穿过去。',
 '整栋楼里，最早响的闹钟住在楼下。','小小的队伍摇摇摆摆，正从一片树叶走向下一片。',
 '一截旧木桩，就是它的跳台。','桥下有一阵细雨，从一双蓝色的翅膀上掉下来。',
 '落叶发出轻响，分叉的舌尖在空气里一探。','一根倒木，一寸太阳，刚好够它把身子摊开。'
]
export class Fieldwork{
 site:Habitat
 elapsed=0
 time=0
 zoom=1
 panX=0
 panY=0
 view=0
 aperture=1
 filter=0
 slow=false
 frozen=false
 guides=false
 lock=true
 private anchor?:Eye
 private _frame?:ReturnType<typeof observe>
 last?:Shot
 logbook=false
 card=-1
 cooldown=0
 reveal=0
 get group(){return this._frame??=observe(this.site,this.time)}
 get action(){return this.group.pose}
 get beat(){return this.group.beat}
 constructor(id:number,readonly book:Journal,private locations=sites){
  this.site=locations[id]||locations[0]
 }
 choose(id:number,task=-1){
  this.site=this.locations[mod(id,this.locations.length)]
  this.time=task>=0?seek[this.site.id][task]:0;this._frame=undefined
  this.view=0;this.cooldown=this.reveal=0
  this.logbook=this.slow=this.frozen=false;this.card=-1
  this.reframe()
 }
 expected(){
  const start=this.site.id*2
  if(this.action>=0)return this.action
  const a=this.beat<peak[this.site.id][0]+2.4||this.beat>14.5?0:1
  return this.book[start+a]&&!this.book[start+1-a]?1-a:a
 }
 skip(){
  const id=this.site.id,a=this.book[id*2],b=this.book[id*2+1],t=this.beat
  const action=a&&!b?1:b&&!a?0:t>=seek[id][0]&&t<seek[id][1]?1:0
  this.time=seek[id][action];this._frame=undefined;this.frozen=this.logbook=false;this.reveal=0
  this.reframe()
 }
 reframe(){this.zoom=1;this.panX=this.panY=0;this.lock=true;this.anchor=undefined}
 toggleLock(){
  if(this.lock)this.anchor={...this.group.focus}
  this.lock=!this.lock
 }
 move(dx:number,dy:number){
  this.panX=clamp(this.panX+dx,-.937,.937)
  this.panY=clamp(this.panY+dy,-.931,.931)
 }
 zoomBy(amount:number){this.zoom=clamp(this.zoom*Math.exp(amount),.472,2.419)}
 update(dt:number,dx=0,dy=0,z=0,hold=false){
  this.elapsed+=dt
  this.cooldown=max(0,this.cooldown-dt)
  if(this.logbook)return
  this.reveal=max(0,this.reveal-dt)
  if(!this.frozen){
   this.time+=dt*(hold||this.slow?.211:1)
   this._frame=undefined
  }
  this.move(dx*dt*.442,dy*dt*.473)
  this.zoomBy(z*dt*.746)
 }
 lens():Sightline{
  const h=this.site,v=h.visitor,aim=this.group.focus
  const approach=h.id===0?smooth(5,7.12,this.beat)-smooth(13.48,15.425,this.beat):0
  const [step,right,y]=[
   [2.58-1.53*approach,0,-.91-.152*approach],[.14,.107,.953],[2.44,-.052,1.644],
   [1.668,.13,.449],[3.006,0,-.739],[2.59,.35,.424]
  ][h.id]
  const high=h.id===0&&h!==sites[0]?offset(v,v.yaw,3.109):v
  const eye=this.view?{...high,y:v.y+h.eye}:{...offset(h.at,h.at.yaw,step-dist(sites[h.id].at,sites[h.id].visitor),right),y:y+h.at.y-sites[h.id].at.y}
  const delta=hypot(dist(eye,aim),eye.y-aim.y)
  const anchor=this.lock||!this.anchor?aim:this.anchor
  const width=h.span*(h.id===4?1.529:1.748)/this.zoom
  const height=width/filmAspect
  const u=anchor.x-eye.x,w=anchor.z-eye.z
  const distance=hypot(u,w)||1,tilt=atan2(anchor.y-eye.y,distance)
  const vx=this.panX*width,vy=this.panY*height
  const target={x:anchor.x-(w*vx+u*vy*sin(tilt))/distance,
   y:anchor.y+vy*cos(tilt),z:anchor.z+(u*vx-w*vy*sin(tilt))/distance}
  const length=hypot(dist(eye,target),eye.y-target.y)||1
  const along=((aim.x-eye.x)*(target.x-eye.x)+(aim.y-eye.y)*(target.y-eye.y)+(aim.z-eye.z)*(target.z-eye.z))/length
  const focal=this.lock?max(.21,along):hypot(dist(eye,anchor),eye.y-anchor.y)
  const angle=atan2(height*.5,delta)*2
  const aperture=[1.15,.783,.316,0][this.aperture]
  const mm=round(36*delta/width)
  return {eye,target,focal,aperture,mm,angle,ratio:along/delta}
 }
 framing(lens=this.lens()){
  const a=this.group.focus,{eye:e,target:t}=lens
  const direction=(p:P)=>({x:p.x-e.x,z:p.z-e.z})
  const w=direction(t),v=direction(a),d=hypot(w.x,w.z)||1,dy=t.y-e.y
  const len=hypot(d,dy)||1,along=(w.x*v.x+w.z*v.z)/d
  const depth=((a.y-e.y)*dy+along*d)/len
  const height=max(.001,2*depth*Math.tan(lens.angle*.5))
  const x=(v.z*w.x-v.x*w.z)/(d*height*filmAspect)
  const y=((a.y-e.y)*d-along*dy)/(len*height)
  return {x,y,depth,clarity:clamp(1-abs(lens.focal-depth)/max(.1,depth)*lens.aperture*2.83)}
 }
 evaluate():Verdict{
  const h=this.site,a=this.action,id=h.id*2+a
  const {x,y,depth,clarity}=this.framing()
  const miss=(reason:string):Verdict=>({reason,score:0,index:-1,stars:0,pay:0,improved:false,first:false,published:false})
  if(this.logbook)return miss('先合上手记')
  if(depth<.16||abs(x)>.431||abs(y)>.408)return miss('主角出框了，按 T 重新取景')
  if(this.zoom<.657)return miss('主体太小，按 E 拉近一点')
  if(this.zoom>1.783||abs(x)+this.zoom*.199>.528||abs(y)+this.zoom*.233>.553)return miss('画面太满，按 Q 拉远一点')
  if(clarity<.633)return miss('焦点偏了，按 T 重新追焦')
  if(a<0)return miss('再等一等，绿色取景框亮起时按快门')
  const aim=peak[h.id][a]
  const time=smooth(0,1,clamp(1-abs(this.beat-aim)/(h.id===1&&a?.79:h.id===4?1.32:2.387)))
  const fill=clamp(1-abs(this.zoom-1.091)*1.42)
  const composition=clamp(1-abs(abs(x)-.091)*1.553-abs(y-.011)*1.7)
  const score=round(21+time*29+fill*17+composition*20+clarity*13)
  const best=this.book[id]?.score||0,improved=score>best,first=!best,published=first&&counts(this.book)===assignmentCount-1
  const stars=rating(score)
  const pay=(first?175:0)+(Math.max(0,stars-rating(best))*54)+(published?1250:0)
  return {score,index:id,reason:published?'十二张齐了 · 全册付印':first?'新收录':improved?'刷新纪录':'已保留高分底片',stars,pay,first,improved,published}
 }
 expose(photo:string){
  if(this.logbook||this.cooldown>0)return
  const v=this.evaluate()
  this.cooldown=.193
  this.reveal=v.published?4:v.index<0?1.61:2.41
  this.last={photo,index:v.index,score:v.score,view:this.view,lens:this.lens().mm,time:this.beat,f:this.aperture,verdict:v}
  if(v.improved){
   const {score,lens,time,f,view}=this.last
   this.book[v.index]={score,lens,time,f,view,photo}
  }
  return this.last
 }
}

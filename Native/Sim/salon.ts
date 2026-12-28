import {offset,clamp,mod} from '../../src/math'
import {cars,bikeModel,modelsForSale,paint} from '../../src/motion'
import {decodeFinish,updateFinish,alloys,liveries,finishes,pinstripe} from '../../src/finish'
import {castStyles} from '../../src/sg/costume'
import {collection} from '../../src/wardrobe'
import {Traveller} from '../../src/sg/traveller'
import {Reaction} from './sightline'
import {fitCoach} from './framing'
import {chamber} from './pavilion'
import type {Line} from './settings'
import type {Frame} from './desk'
import type {Driver} from './driver'
import type {Command} from './wire'

export const fleet=[0,3,bikeModel,2,1,4,5,7,12,10,11,6,8,13]
const title=['柑橘','霓虹青','电光黄','云白','玫瑰红','靛蓝','曜石黑','樱粉','月银','沙金','深蓝','浅蓝']
const accents=['象牙白','碧海','琥珀','夕橙','玫红','淡紫','青柠','玄黑']
const price=(n:number)=>'S$ '+n.toLocaleString('en-US')
const acceleration=['I','II','III','IV']
const swatch=(c:string)=>parseInt(c.slice(1),16)
const step=(n:number,d:number,a:number)=>mod(n+d,a)


export class Salon{
 readonly stand:Traveller
 readonly info
 readonly total:number
 readonly actors=castStyles
 private mesh?:Buffer
 index=0
 color=0
 power=0
 trim=0
 kit=0
 option=0
 spin=.6
 pitch=.117
 magnify=1
 closer=false
 touched=0
 steer=0
 door=false
 private span=0
 private gaze=new Reaction()
 private elapsed=0
 constructor(readonly g:Driver,readonly motor:boolean){
  const hall=chamber(motor)
  const {p,access}=g.i
  this.stand=new Traveller(access,{x:p.x,y:655,z:p.z,yaw:0})
  this.total=motor?fleet.length:castStyles.length
  this.info={key:hall.key,title:'赤道',label:'展示',kind:hall.key,stage:true,floor:1,menu:0,suite:false,arcade:false,
   pos:[-(p.z+hall.half)*100,p.x*100,65500,0],size:[hall.half*200,hall.half*200,hall.height*100],
   tint:0xfff5ec,pips:[],glow:[],inside:false,action:''}
  this.mesh=hall.payload
  this.select(motor?Math.max(0,fleet.indexOf(this.db.model)):g.i.active)
  this.kit=this.db.kit
  this.spin=motor?.707:.209
  this.pitch=motor?.171:.005
 }
 describe(){return {...this.info,length:this.mesh?.length||0}}
 take(){const q=this.mesh;this.mesh=undefined;return q}
 get db(){return this.g.save.profile}
 get model(){return fleet[this.index]}
 get purchasable(){return modelsForSale.includes(this.model)}
 get owned(){return this.db.unlocked.includes(this.model)}
 get cost(){
  if(!this.motor)return this.db.closet.includes(this.kit)?0:collection[this.kit].price
  let sum=this.owned?0:cars[this.model].cost
  for(let j=this.db.tune[this.model];j<this.power;j++)sum+=[650,1200,2100][j]||0
  return sum
 }
 select(index:number){
  this.index=mod(index,this.total)
  if(this.motor){
   const id=this.model,{db}=this
   this.color=db.colors[id]??cars[id].color
   this.power=db.tune[id]||0;this.trim=db.finishes[id]||0
   this.stand.model=id
   this.stand.mode='car'
   this.door=false
  }
  this.magnify=1
  this.closer=false
  this.option=0
  this.g.warp++
 }
 change(id:string,d:number){
  const {model}=this,t=decodeFinish(this.trim)
  if(id==='actor'||id==='model'){this.select(this.index+d);return}
  if(id==='kit'){this.kit=step(this.kit,d,collection.length);this.g.warp++;return}
  if(!this.motor||!this.purchasable)return
  switch(id){
   case 'color':this.color=step(this.color,d,paint.length);return
   case 'power':{
    const min=this.db.tune[model]||0
    this.power=min+step(this.power-min,d,4-min);return
   }
   case 'coat':case 'decal':case 'accent':case 'rim':this.trim=updateFinish(this.trim,{[id]:step(t[id],d,id==='rim'||id==='coat'?4:8)});return
   case 'neon':this.trim=updateFinish(this.trim,{neon:!t.neon});return
  }
 }
 options():Line[]{
  if(!this.motor){
   const p=castStyles[this.index],look=collection[this.kit]
   return [
    {id:'actor',head:'角色',tag:p.name,note:p.tag+'     /     '+p.series},
    {id:'kit',head:'穿搭',tag:look.name,swatch:this.kit?look.swatch[0]:p.base,note:look.en}]
  }
  const {model,purchasable}=this,t=decodeFinish(this.trim)
  const a:Line[]=[{id:'model',head:'车型',tag:cars[model].cn,note:cars[model].name}]
  if(!purchasable)return a
  a.push({id:'color',head:'车身颜色',tag:title[this.color],swatch:swatch(paint[this.color])},
    {id:'power',head:'动力等级',tag:acceleration[this.power]})
  if(model===bikeModel)return a
  return [...a,
   {id:'coat',head:'表面工艺',tag:finishes[t.coat]},
   {id:'decal',head:'图案',tag:liveries[t.decal]},
   {id:'accent',head:'饰线',tag:accents[t.accent],swatch:swatch(pinstripe[t.accent])},
   {id:'rim',head:'轮圈',tag:alloys[t.rim]},
   {id:'neon',head:'底盘光',tag:t.neon?'开':'关'}]
 }
 panel(){
  const {motor,model}=this
  const cast=castStyles[this.index],car=cars[model]
  const can=!motor||this.purchasable
  const label=can?(this.cost?price(this.cost):motor?'交车':'选用'):'仅展示'
  const title=motor?'车库':'人物'
  const rows=this.options()
  return {title,latin:motor?'MOTOR HALL':'WARDROBE',rows,pick:this.option,
   tip:motor?'拖动环视   空格近看   V 转向   Tab 调整':'拖动环视   空格近看   V 转向   Tab 换装',
   action:label,locked:!can||this.db.money<this.cost,
   name:motor?car.cn:cast.name,subtitle:motor?car.name:cast.tag+'    /    '+cast.series,
   selected:this.index,number:this.total,cost:this.cost,
   swatches:motor?this.purchasable?paint.map(swatch):[]:collection.map((item,j)=>j?item.swatch[0]:cast.base),
   current:motor?this.color:this.kit,
   owned:motor?this.owned:this.db.closet.includes(this.kit),
   stats:motor?[car.power/17,car.limit/75,car.grip/1.6]:[],
   outfit:motor?'':collection[this.kit].name,
   names:motor?fleet.map(j=>cars[j].cn):castStyles.map(p=>p.name)}
 }
 apply(){
  const {g,db,kit,model,cost}=this
  if(this.motor&&!this.purchasable)return '这辆车只供展示'
  if(db.money<cost)return '余额还差  '+price(cost-db.money)
  if(!this.motor){
   if(!db.closet.includes(kit)){db.money-=cost;db.closet.push(kit)}
   db.kit=kit
   g.key(String(this.index+1))
   return ''
  }
  if(g.career.live||g.shifts.run)return '请在自由探索时提车'
  if(db.tune[model]>this.power)return '不能降低已有动力等级'
  const before=[db.colors[model],db.tune[model],db.finishes[model]]
  db.colors[model]=this.color
  db.tune[model]=this.power
  db.finishes[model]=model===bikeModel?0:this.trim
  const result=g.i.recall(model)
  if(!result.effect){
   ;[db.colors[model],db.tune[model],db.finishes[model]]=before
   return result.message||'附近没有安全位置'
  }
  db.model=model;db.money-=cost
  if(!this.owned)db.unlocked.push(model)
  g.room=undefined;g.planted.reset();g.jump.reset();g.log.reset()
  g.warp++;g.changes++
  g.notify(cars[model].name+'   /   '+acceleration[this.power])
  return ''
 }
 key(k:string){
  const options=this.options()
  if(k==='Up'||k==='W')this.select(this.index-1)
  if(k==='Down'||k==='S')this.select(this.index+1)
  if(k==='Tab')this.option=step(this.option,1,options.length)
  if(k==='V'){this.spin+=Math.PI;this.g.warp++}
  if(k==='Space'){this.closer=!this.closer;this.magnify=1;this.g.warp++}
  if(k==='R'){this.magnify=1;this.closer=false;this.spin=this.motor?.707:.209;this.pitch=this.motor?.171:.005}
  if(k==='F'&&this.motor)this.door=!this.door
  if(k==='Left'||k==='A'||k==='Minus')this.change(options[this.option].id!, -1)
  if(k==='Right'||k==='D'||k==='Plus')this.change(options[this.option].id!, 1)
  if(/^Row\d+$/.test(k))this.option=clamp(Number(k.slice(3)),0,options.length-1)
  if(/^(Inc|Dec)\d+$/.test(k)){
   this.option=clamp(Number(k.slice(3)),0,options.length-1)
   this.change(options[this.option].id!,k.startsWith('Inc')?1:-1)
  }
  if(/^Pick\d+$/.test(k)&&Number(k.slice(4))<this.total)this.select(Number(k.slice(4)))
  if(/^Hue\d+$/.test(k)){
   const hue=Number(k.slice(3))
   if(this.motor&&hue<paint.length)this.color=hue
   if(!this.motor&&hue<collection.length){this.kit=hue;this.g.warp++}
  }
  if(/^[1-4]$/.test(k))this.select(Number(k)-1)
 }
 look(c:Command){
  this.elapsed+=c.dt
  this.spin-=c.dx*.84
  this.pitch=clamp(this.pitch+c.dy*.73,this.motor?-.032:-.41,.783)
  this.magnify=clamp(this.magnify*Math.exp((c.scroll||0)*.000927),this.motor?.63:.59,1.48)
  this.span+=(Number(this.door)-this.span)*(1-Math.exp(-7*c.dt))
  if(!this.motor){
   const below=this.closer?.024:.217
   this.gaze.follow(this.spin+.026*Math.sin(.226*this.elapsed),this.pitch-below/this.magnify,c.dt)
  }
 }
 compose(a:Frame,clock=this.elapsed){
  const {stand:p,g,motor,closer}=this
  const style=motor?undefined:g.resolve(this.index)
  const scale=style?.actor.scale??1
  const az=this.spin+(!motor?.026:.073)*sin01(clock*.226)
  if(motor){
   const {x,y,z,yaw,fov}=fitCoach(this.model,g.camera.aspect,az,this.pitch,this.magnify,closer,this.span>.22)
   a.lens.set([(x-p.z)*100,(y+p.x)*100,100*(z+p.y),yaw,-this.pitch,0,fov])
  }else{
   const focus=scale*(closer?1.561:.899)
   const fov=closer?28:39
   const r=(closer?1.114:3.177)*scale*this.magnify
   const reach=Math.cos(this.pitch)*r
   const viewpoint=offset(p,az,reach)
   const lensShift=Math.atan((closer?.288:.331)*g.camera.aspect*Math.tan(fov*Math.PI/360))
   const yaw=az+Math.PI-lensShift
   const height=focus+r*Math.sin(this.pitch)
   a.lens.set([-viewpoint.z*100,viewpoint.x*100,100*(height+p.y),yaw,-Math.atan(Math.tan(this.pitch)/Math.cos(lensShift)),0,fov])
  }
  a.place.set([-p.z*100,p.x*100,100*p.y,0,0,0,1,scale])
  a.foot=!motor;a.helmet=false;a.hide=motor;a.cockpit=false
  if(style){
   style.stand()
   const {look,pitch,x,y,fixate,grin}=this.gaze.pose(clock,.73,this.index)
   style.sample({clock:clock+2,phase:0,speed:0,look,pitch,street:true})
   style.expr.y=clamp(x+(1-fixate)*style.expr.y,-3.541,3.541)
   style.expr.z=clamp(y+(1-fixate)*style.expr.z,-2.289,2.289)
   style.gesture.x=clamp(style.gesture.x+grin,0,.638)
   a.rig.set(style.pack())
   a.motor=undefined
   return
  }
  p.color=this.color;p.power=this.power;p.finish=this.trim
  p.steering=this.model===bikeModel?.074:-.117
  a.view=p
  a.motor=g.cars.variant(this.model)
  a.motor.move(p,clock,0,this.span)
 }
}
const sin01=Math.sin

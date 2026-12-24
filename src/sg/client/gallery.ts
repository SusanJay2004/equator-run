import {collection} from '../../wardrobe'
import {castStyles} from '../costume'
import {Rotunda} from '../rotunda'
import {cars,paint,modelsForSale,bikeModel} from '../../motion'
import {alloys,decodeFinish,finishes,liveries,pinstripe,updateFinish} from '../../finish'
import {mod} from '../../math'
import {el,toast} from './dom'
import {drawer,primary,button,precise,sub,slim,segmented,money,setFlag} from './ui'
import type {Session} from './main'
import {kind} from './hud'
const fleet=[0,3,bikeModel,2,1,4,5,7,12,10,11,6,8,13]
const hue=(code:number)=>'#'+code.toString(16).padStart(6,'0')
const tags=['蓝白短夹克 · 烟蓝挑染','熔岩红机能服 · 铜色护目镜','绛紫短装 · 荧粉饰线','石墨灰长袖 · 铂银短发']
const paintTitles=['柑橘','霓虹青','电光黄','云白','玫瑰红','靛蓝','曜石黑','樱粉','月银','沙金','深蓝','浅蓝']
const value=(power:number)=>[650,1200,2100][power]||0
const body:Record<string,string>={coupe:'双门轿跑',suv:'四驱越野车',hatch:'掀背跑车',exotic:'超级跑车',retro:'经典轿跑',taxi:'出租车',van:'货车',bus:'双层巴士',bike:'运动摩托车',bicycle:'公路自行车',sidecar:'边车摩托',roadster:'敞篷跑车',patrol:'巡逻车',ladder:'消防车'}
const bar=(label:string,level:number)=>'<div class="data-bars row"><span>'+label+'</span><i><em style="width:'+Math.min(100,level*100)+'%"></em></i></div>'
const colorRow=(prefix:string,colors:readonly string[],now:number,names?:string[])=>
 '<div class="pigment">'+colors.map((color,id)=>'<button class="'+(now===id?'chosen':'')+'" data-cmd="shop|'+prefix+'|'+id+'" style="--paint:'+color+'" aria-label="'+(names?.[id]||color)+'" title="'+(names?.[id]||color)+'"></button>').join('')+'</div>'
export class Gallery{
 private room?:Rotunda
 private actor=0
 private kit=0
 private index=0
 private tab=0
 private color=0
 private power=0
 private trim=0
 private vehicle=false
 private zoomed=false
 private shift=0
 private lift=0
 private viewport?:ResizeObserver
 constructor(private a:Session){}
 get model(){return fleet[this.index]}
 get showing(){return this.a.panel==='garage'||this.a.panel==='actor'}
 private get stage(){return this.room??=new Rotunda(this.a.r.v,this.a.r.d)}
 private dimensions=()=>{
  const n=el('panel').querySelector<HTMLElement>('.gallery')
  if(!n)return
  this.shift=n.getBoundingClientRect().width/innerWidth
  this.lift=0
  if(this.shift>.83){
   this.shift=0;this.lift=n.getBoundingClientRect().height/innerHeight
  }
 }
 private totals(){
  const db=this.a.db,id=this.model
  const canOwn=modelsForSale.includes(id)
  const owned=db.unlocked.includes(id)
  let cost=owned?0:cars[id].cost
  for(let j=db.tune[id];j<this.power;j++)cost+=value(j)
  return {canOwn,owned,cost,afford:db.money>=cost}
 }
 open(car:boolean){
  this.vehicle=car
  this.zoomed=false
  this.tab=0
  this.actor=this.a.i.active
  this.kit=this.a.db.kit
  this.stage.open(car)
  if(car)this.select(Math.max(0,fleet.indexOf(this.a.db.model)))
  else this.paint()
 }
 displayModel(id:number){this.select(Math.max(0,fleet.indexOf(id)))}
 private select(j:number){
  const {db}=this.a
  this.index=mod(j,fleet.length)
  const id=this.model
  this.color=db.colors[id]??cars[id].color
  this.power=db.tune[id]||0;this.trim=db.finishes[id]||0
  if(!modelsForSale.includes(id))this.tab=0
  if(id===bikeModel&&this.tab===2)this.tab=1
  this.paint()
 }
 private carPage(){
  const id=this.model,s=cars[id],a=this.a,profile=a.db
  const {canOwn,owned,cost,afford}=this.totals()
  const catalog=this.tab===0
  let rows=''
  if(catalog){
   rows=fleet.map((id,j)=>{
    const car=cars[id],home=profile.model===id,got=profile.unlocked.includes(id),retail=modelsForSale.includes(id)
    return '<button class="choice-car row'+(j===this.index?' marked':'')+'" data-cmd="shop|car|'+j+'">'+
     '<i style="--paint:'+paint[profile.colors[id]??car.color]+'"></i><span><b>'+car.name+'</b><small>'+car.cn+'</small></span><em>'+
     (home?'已选':got?'拥有':retail?money(car.cost):'展示')+'</em></button>'
   }).join('')
  }else if(this.tab===1){
   const f=decodeFinish(this.trim)
   rows=sub('车身色',paintTitles[this.color])+colorRow('color',paint,this.color,paintTitles)+
    (id!==bikeModel?sub('漆面')+segmented('shop|coat',finishes,f.coat)+
     sub('轮毂')+segmented('shop|rim',alloys,f.rim):'')+
    sub('动力等级','当前 '+(profile.tune[id]+1)+' 级')+segmented('shop|power',['I','II','III','IV'],this.power)+
    '<p class="fine">升级费用按等级累加，已购等级永久保留。</p>'
  }else{
   const f=decodeFinish(this.trim)
   rows=sub('图案')+'<div class="chips decals">'+liveries.map((label,n)=>button('shop|decal|'+n,label,'',n===f.decal?'marked':'')).join('')+'</div>'+
    sub('饰线颜色')+colorRow('accent',pinstripe,f.accent)+setFlag('neon','底盘氛围灯',f.neon)
  }
  const head='<div class="hero-name"><small>'+body[s.body]+' &nbsp;/&nbsp; '+s.cn+'</small><b>'+s.name+'</b></div>'+
   '<div class="bar-area">'+bar('极速',(s.limit+this.power*3)/84)+bar('加速',(s.power+this.power*1.3)/21)+bar('抓地',s.grip/1.36)+'</div>'
  const cta=owned?'使用座驾':'购入并使用'
  const foot=canOwn?'<div class="buy-price"><small>余额 &nbsp;'+money(profile.money)+'</small><b class="'+(afford?'acid':'orange')+'">'+(cost?money(cost):'免费')+'</b></div>'+
   primary('shop|accept',afford?cta:'余额不足','check',!afford):'<small class="dim">专用车辆 · 仅展示</small>'+button('close','返回')
  drawer('车库','EQUATOR   /   '+String(this.index+1).padStart(2,'0')+' OF '+fleet.length,rows,foot,
   head+(canOwn?segmented('shop|tab',id===bikeModel?['车型','外观']:['车型','外观','涂装'],this.tab):''),'gallery garage-rail')
  this.stage.model(id,this.color,this.trim)
  if(catalog)el('sheet').querySelector('.marked')?.scrollIntoView({block:'nearest'})
 }
 private castPage(){
  const a=castStyles[this.actor],db=this.a.db
  const owned=(i:number)=>db.closet.includes(i)
  const cost=owned(this.kit)?0:collection[this.kit].price
  const body=this.tab===1?sub('配色方案',money(db.money))+collection.map((q,j)=>{
   const shade=j?q.swatch[0]:a.base,trim=j?q.swatch[2]:a.lit
   return '<button class="cast-item row swatch'+(j===this.kit?' marked':'')+'" data-cmd="shop|kit|'+j+
    '" style="--stripe:'+hue(trim)+';--coat:'+hue(shade)+'"><i></i><span><b>'+q.name+'</b><small>'+(j?q.en:a.series+'   /   本色')+
    '</small></span><em>'+(j===db.kit?'已选用':owned(j)?'已拥有':money(q.price))+'</em></button>'
  }).join(''):castStyles.map((r,j)=>'<button class="cast-item row '+(j===this.actor?'marked':'')+'" data-cmd="shop|actor|'+j+'" style="--stripe:'+hue(r.lit)+';--coat:'+hue(r.base)+'">'+
   '<i><em>0'+(j+1)+'</em></i><span><b>'+r.name+'</b><small>'+r.tag+' &nbsp; / &nbsp; '+r.series+'</small></span><em>'+r.title+'</em></button>').join('')
  const cta=cost?cost>db.money?'余额不足':'购买 '+money(cost):this.kit!==db.kit?'换上衣装':this.actor===this.a.i.active?'继续':'换为'+a.name
  const footer=slim('shop|spin','看背面','rewind')+primary('shop|accept',cta,'check',cost>db.money)
  drawer('角色','CREW   /   SINGAPORE',body,footer,
   '<div class="hero-name"><small>0'+(this.actor+1)+' &nbsp; / &nbsp; '+(this.kit?collection[this.kit].name+' · '+a.name:tags[this.actor])+'</small><b>'+a.series+'</b></div>'+segmented('shop|tab',['角色','衣装'],this.tab),'gallery crew-rail')
  this.stage.hero(this.actor,this.kit)
 }
 private paint(scroll?:number){
  this.viewport?.disconnect()
  const n=el('panel')
  n.dataset.rotate='true'
  if(this.vehicle)this.carPage()
  else this.castPage()
  if(scroll!==undefined)el('sheet').scrollTop=scroll
  n.insertAdjacentHTML('beforeend','<div id="orbit-tools"><div class="studio-controls row">'+precise('shop|previous','上一个','back')+
   button('shop|focus',this.zoomed?'全景':'特写','zoom')+precise('shop|reset','还原角度','target')+precise('shop|next','下一个','next')+
   (this.vehicle&&modelsForSale.includes(this.model)&&!this.a.title&&!this.a.career.live&&!this.a.agenda.active?
    button('shop|trial','402m 试驾 J','','try-car'):'')+
   '</div><span>拖动环视 &nbsp; / &nbsp; 滚轮缩放</span></div>')
  this.dimensions()
  this.viewport=new ResizeObserver(this.dimensions)
  this.viewport.observe(n.querySelector('.gallery')!)
 }
 command(action:string,arg=''){
  const stage=this.stage,n=Number(arg),id=this.model
  const a=this.a,db=a.db
  let scroll:number|undefined=el('sheet').scrollTop
  if(action==='trial'&&this.vehicle&&modelsForSale.includes(id)){
   if(a.title||a.career.live||a.agenda.active){toast('在自由漫游中可免费试驾');return}
   const order={model:id,power:this.power,finish:id===bikeModel?0:this.trim,color:this.color}
   a.close(true);a.rooms.openDash(order);return
  }
  if(action==='car'){this.select(n);return}
  if(action==='next'||action==='previous'){
   const k=action==='next'?1:-1
   if(this.vehicle){this.select(this.index+k);return}
   this.actor=mod(this.actor+k,castStyles.length)
  }else if(action==='actor')this.actor=n
  else if(action==='kit'&&collection[n])this.kit=n
  else if(action==='tab'){this.tab=n;scroll=0}
  else if(action==='focus'){this.zoomed=!this.zoomed;stage.focus(this.zoomed)}
  else if(action==='spin'){stage.spin(Math.PI/.007,0);return}
  else if(action==='reset'){this.zoomed=false;stage.reset()}
  else if(action==='color')this.color=n
  else if(action==='power')this.power=Math.max(n,db.tune[id])
  else if(action==='coat'||action==='decal'||action==='accent'||action==='rim')this.trim=updateFinish(this.trim,{[action]:n})
  else if(action==='neon')this.trim=updateFinish(this.trim,{neon:!decodeFinish(this.trim).neon})
  else if(action==='accept'){
   if(!this.vehicle){
    if(!db.closet.includes(this.kit)){
     const item=collection[this.kit]
     if(!item||db.money<item.price)return
     db.money-=item.price;db.closet.push(this.kit)
    }
    db.kit=this.kit
    a.close(true);a.command('face|'+this.actor)
   }else{
    const {canOwn,owned,cost,afford}=this.totals()
    if(!canOwn||!afford||this.power<db.tune[id])return
    const before=[db.colors[id],db.tune[id],db.finishes[id]]
    db.colors[id]=this.color;db.tune[id]=this.power;db.finishes[id]=id===bikeModel?0:this.trim
    const ready=a.i.recall(id)
    if(!ready.effect){
     ;[db.colors[id],db.tune[id],db.finishes[id]]=before
     toast(ready.message||'附近没有可用的道路')
     return
    }
    db.model=id;db.money-=cost
    if(!owned)db.unlocked.push(id)
    a.close(true);a.save()
    a.hud.note(kind(a.r)+'  /  '+a.point.name+'   ·   Lv.'+(this.power+1))
   }
   return
  }
  this.paint(scroll)
 }
 key(k:string){
  if(k==='ArrowLeft'||k==='ArrowUp')this.command('previous')
  else if(k==='ArrowDown'||k==='ArrowRight')this.command('next')
  else if(k==='KeyJ')this.command('trial')
  else if(k==='Enter')this.command('accept')
  else if(k==='Space')this.command('focus')
  else if(k==='KeyV')this.command('spin')
  else if(!this.vehicle&&/^Digit[1-4]$/.test(k))this.command('actor',String(+k.slice(-1)-1))
  else if(this.vehicle?k==='KeyG':k==='KeyC')this.a.close()
  else if(k==='Tab'&&!this.vehicle)this.command('tab',String(1-this.tab))
  else if(k==='Tab'&&this.vehicle&&modelsForSale.includes(this.model))this.command('tab',String((this.tab+1)%(this.model===bikeModel?2:3)))
 }
 drag(x:number,y:number){this.stage.spin(x,y)}
 zoom(amount:number){this.stage.zoom(amount)}
 render(dt:number){
  const a=this.a,r=a.r
  r.reflow()
  this.stage.render(dt,a.g.reduced,this.shift,this.lift)
 }
 close(){
  this.viewport?.disconnect()
  this.a.r.d.invalidate()
 }
}

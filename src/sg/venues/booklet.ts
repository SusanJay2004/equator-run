import {bazaarMenus,postcards,filled,imprint,supper} from '../islandGuide'
import {bell,views} from '../outlook'
import {monsoon,terraces} from '../airspace'
import {liftDoors} from '../lineRide'
import {byId,type Waypoint} from '../places'
import {resource} from '../media'
import {el,fill,visible} from '../client/dom'
import {icon} from '../client/icons'
import type {Session} from '../client/main'
import type {Interior} from './stage'

// Each rubber stamp has its own die. Shapes use a common 48 mm grid.
const cuts=[
 'M6 36h35M9 30h10V13H9zM24 30h15V8H24zM28 13v4m6-4v4m-6 5v4m6-4v4M3 33l8 8h22l10-8z',
 'M10 34l9-7v-7m4 20V16m5 23-1-22M9 32l10-3m18 5-9-6M14 7l1 5h18l2-5M12 14l3 5h17l3-5M17 32l9-10m-8 4 9 7',
 'M4 15l40-8M23 13v6m-9 1q9-6 20 0l3 6-1 8q-12 8-24 0l-1-8zM12 28h24m-17-9-1 9m11-9 1 9',
 'M10 35V10m28 25V10M5 29h38M10 12Q24 36 38 12M14 18v11m6-5v5m8-5v5m6-11v11M5 38q5-3 10 0t10 0 10 0 8 0',
 'M24 5l5 13 14 1-11 10 3 13-11-7-11 7 3-13L5 19l14-1zM24 15l3 7 7 1-6 4 1 7-5-4-5 4 1-7-6-4 7-1z',
 'M12 40q7-10 7-23m6 23h15V19H27m-2 6h8m-8 5h8M18 17Q6 11 5 24q5-5 13-7Q10 5 5 12q6 0 13 5Q19 2 32 9q-7 0-14 8 12-5 15 3-9-4-15-3',
 'M9 37V16h12v21M6 16l9-9 9 9zM26 37V22h13v15M23 22l10-10 9 10zM6 37h36M10 27h27M12 31l7-8m10 9 8-8',
 'M10 23a14 14 0 1 1 28 0 14 14 0 1 1-28 0M24 9q-14 14 0 28 14-14 0-28M11 17h26M11 29h26M3 28q4 3 23-3 18-6 18-10',
 'M5 33h37l-6 6H13zM15 32V8l11 20H15M29 30V14l11 16zM6 30h6V15zM22 7h8'
]
function mark(j:number,on:boolean){
 const color=['#10615e','#9f4327','#164c6b','#28654d','#c13923','#8c4d1a','#0a5266','#264e77','#b23d2e'][j]
 return '<svg viewBox="0 0 66 66" aria-hidden="true" style="color:'+(on?color:'#758985')+';transform:rotate('+((j*7)%17-8)+'deg)" fill="none" stroke="currentColor">'+
  '<circle cx="33" cy="33" r="30" stroke-width="2.5" stroke-dasharray="1 1.25"/><circle cx="33" cy="33" r="27" stroke-width="1.7"/>'+
  '<path d="'+cuts[j]+'" stroke-width="2.27" transform="translate(9 9)" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}
const pages=['旅行护照','海星街市','乘车与滑翔']
export class Booklet implements Interior{
 readonly id='island'
 private tab=0
 private picked=-1
 private title=''
 private credit=''
 private recently=false
 constructor(readonly a:Session,t:Waypoint){
  const book=el('booklet')
  book.style.setProperty('--cuisine','url("'+resource('sg/taste.webp')+'")')
  book.style.setProperty('--bay','url("'+resource('isleprint.webp')+'")')
  const [kind,n]=t.id.split('='),j=+n-1
  if(kind==='post'){
   const amount=imprint(a.db,j)
   this.picked=j
   if(amount){
    this.title=amount===1280?'九枚邮戳齐了':postcards[j].name+' · 已盖章'
    this.credit='+ S$ '+amount
    this.recently=true
   }
  }else if(kind==='taste'){
   this.tab=1;this.picked=j
   const v=supper(a.db,j)
   if(v){
    a.rooms.nourished=218
    this.title=v.reward?'八味全齐  + S$ '+v.reward:v.t.dish
    this.credit='− S$ '+v.t.price
    this.recently=true
   }else this.title='余额不足，先去红邮筒盖章吧'
  }
  this.paint()
  visible('booklet',true)
  a.save()
 }
 get yaw(){return this.a.point.yaw}
 private flip(next:number){
  this.title=this.credit='';this.tab=(next+pages.length)%pages.length
  this.picked=-1;this.recently=false
  this.paint()
 }
 private stamps(){
  const log=this.a.db.passport
  return '<div class="seal-grid">'+postcards.map(({name,index:j,tip})=>{
   const done=!!(log&(1<<j))
   return '<button class="round-stamp'+(done?' stamped':'')+(this.picked===j?' picked':'')+(this.recently&&this.picked===j?' fresh':'')+
    '" data-cmd="is-see|'+j+'" title="'+tip+'"><sup>0'+(j+1)+'</sup>'+mark(j,done)+'<b>'+name+'</b></button>'
  }).join('')+'</div>'
 }
 private foods(){
  return '<div class="taste-row">'+bazaarMenus.map(({price,dish,name,index:j})=>{
   const yes=!!(this.a.db.flavors&(1<<j))
   return '<button data-cmd="is-see|'+j+'" class="'+(this.picked===j?'bought':'')+'">'+
    '<i style="background-position:'+(j%4)*100/3+'% '+(j>=4?'100%':'0%')+'">'+(yes?icon('check'):'')+'</i>'+
    '<span><small>'+name+'</small><b>'+dish+'</b><em>S$ '+price+'</em></span></button>'
  }).join('')+'</div>'
 }
 private routes(){
  const trip=(id:string,k:string,name:string,tag:string)=>'<button data-cmd="is-go|'+id+'">'+icon(k)+'<span><b>'+name+'</b><small>'+tag+
   '</small></span>'+icon('next')+'</button>'
  return '<div class="coast-list">'+trip('sentosa-air','heli','圣淘沙上空','驾驶直升机俯瞰全岛')+
   trip('wake','waves','破浪俱乐部','西乐索海滩 · 水上摩托')+
   monsoon.map((m,i)=>trip(m.id,'wing',m.name,m.en+'  /  '+[8,10,14][i]+' 环')).join('')+
   terraces.map((v,j)=>trip(v.id,j===1?'waves':'camera',v.title,v.en)).join('')+
   trip(bell.id,'spot',bell.title,'英比奥山观景台')+
   views.map(v=>trip(v.spot.id,'zoom',v.spot.title,(v.deck===0?'英比奥山':'巴拉湾')+'  /  '+v.spot.en)).join('')+
   liftDoors.map((d,i)=>trip(d.id,'cable',d.title,(i<3?'花柏山线':'圣淘沙线')+'  /  '+d.en)).join('')+
   trip('palawan','waves','巴拉湾海滩','越过吊桥，去南端双塔')+
   trip('sentosa','waves','西乐索海滩','海滩步道与泳区')+trip('uss','globe','新加坡环球影城','海滨站附近的球形喷泉')+
   '</div>'
 }
 private paint(){
  const v=this.a.db,j=this.tab,k=this.picked
  const idx=j===0?postcards.findIndex((_,i)=>!(v.passport&(1<<i))):bazaarMenus.findIndex((_,i)=>!(v.flavors&(1<<i)))
  const item=k>=0?(j?bazaarMenus[k]?.spot:postcards[k]?.spot):undefined
  const count=j===0?filled(v.passport)+' / 9':j===1?filled(v.flavors)+' / 8':'SENTOSA'
  const info=this.title||item?.title||['找到红邮筒','沿海滩站向南','来自海峡的风'][j]
  const hint=j===2?'选一个起点，或从空中浏览。':j===0?
   (item?postcards[k].tip:'选一枚邮戳前往，走到邮筒前按 E 盖章。'):
   (this.recently?'已用餐，漫游驾驶时氮气回复加快。':item?'在摊位前按 E 点餐。':'点菜后走到摊前按 E 付款，集齐八味可获 S$ 760。')
  const visit=item&&!this.recently?item.id:idx>=0?(j===0?'post=':'taste=')+(idx+1):j?'island':'post=5'
  const go=j===2?'':(j===0?'<button data-cmd="is-map|'+visit+'">'+icon('map')+'导航</button>':'')+
   '<button data-cmd="is-go|'+visit+'">'+(item&&!this.recently?'前往这里':idx<0?'回到街市':j?'下一摊':'下一枚')+icon('next')+'</button>'
  fill('booklet','<article><header><span>SG　/　01° N</span><h2>圣淘沙</h2><p>ISLAND GUIDE</p><button aria-label="收起手册" data-cmd="is-close">'+icon('close')+'</button></header>'+
   '<nav>'+pages.map((s,i)=>'<button class="'+(i===j?'on':'')+'" data-cmd="is-tab|'+i+'">'+s+'</button>').join('')+'</nav>'+
   '<section data-wheel>'+(j===0?this.stamps():j===1?this.foods():this.routes())+'</section>'+
   '<aside><div><b>'+info+'</b><strong>'+count+'</strong></div><p>'+hint+'</p></aside>'+
   '<footer><div><small>'+(this.credit||'账户余额')+'</small><b>S$ '+Math.floor(v.money).toLocaleString('en-US')+'</b></div>'+go+
   '<button data-cmd="is-close">收起</button></footer></article>')
 }
 command(cmd:string){
  const [key,arg]=cmd.split('|')
  if(key==='is-close'){this.a.rooms.exit();return}
  if(key==='is-tab')this.flip(+arg)
  if(key==='is-see'){
   const root=el('booklet')
   const top=root.querySelector('section')?.scrollTop||0
   this.title=this.credit=''
   this.picked=+arg
   this.recently=false
   this.paint()
   root.querySelector('section')!.scrollTop=top
  }
  if(key==='is-go'||key==='is-map'){
   const p=byId(arg)
   if(p)void this.a.go(p,key==='is-map')
  }
 }
 key(k:string,e?:KeyboardEvent){
  if(k==='Escape'||k==='KeyE'||k==='KeyF'||k==='Backspace')this.command('is-close')
  if(k==='Tab'||k==='ArrowLeft'||k==='ArrowRight')this.flip(this.tab+(k==='ArrowLeft'||e?.shiftKey?-1:1))
  if(k==='Enter'||k==='Space')el('booklet').querySelector<HTMLButtonElement>('footer [data-cmd^=is-go]')?.click()
  if(/^Digit[1-9]$/.test(k)){
   const n=Number(k.at(-1))-1
   if(this.tab===0||this.tab===1&&n<8)this.command('is-see|'+n)
  }
 }
 tick(){}
 draw(dt:number){this.a.r.render(dt,{steady:true})}
 close(){
  const panel=el('booklet')
  visible('booklet',false);fill('booklet','')
  panel.style.removeProperty('--bay');panel.style.removeProperty('--cuisine')
 }
}

import * as T from 'three'
import {Batch,S} from './geometry'
import {abs,clamp,cos,dist,heading,lerp,max,min,mix,mod,P,sin,TAU,wrap} from './math'
import type {Game as Original} from './game'
import type {Motor} from './motion'
import type {TideRaid} from './tide'
export type OnDeck={p:Motor;profile:{sleeves:number[]};tide?:TideRaid|null}
type Game=OnDeck&Pick<Original,'deckPin'|'sleeve'|'playAt'|'touring'|'guide'|'lead'|'deckSelect'|'t'>
type City={cam:{yaw:number};display:{scene:T.Object3D};arrowLayer?:number;bow?:string}
import {FX} from './layers'
import {chartY,DeckRoute,routeLength,Step,storey} from './deckRoute'
import {berth,decks,flights,landing,opening,partitions,plates,roomName} from './liner'
import {destinations,sleeves} from './vinyl'
import atlas from '../assets/tideline.webp'

const beige='#ffde9a',sea='#61ebd8'
const sleeve=(i:number)=>'<b class="jacket" style="background-position:'+i%3*50+'% '+(i>=3?100:0)+'%"></b>'
const id=(s:string)=>document.getElementById(s)!
const grade=(k:number)=>'ABC'[k]
const sections=['星潮大堂','环景甲板','玻璃舞厅']
const mark=[['舷 侧 步 道','星 潮 大 堂','观 潮 甲 板'],['飞 行 甲 板','环 景 步 道','天 际 泳 池'],['烟 囱 平 台','舞 厅','驾 驶 台']]

export class ArrowTrail{
 private mesh:T.InstancedMesh
 private o=new T.Object3D()
 private tint=new T.Color()
 constructor(city:City){
  const b=new Batch()
  for(const s of [-1,1])b.beam([0,0,-.288],[s*.283,0,.063],.143,0xffffff,S.guide,.016)
  const m=this.mesh=new T.InstancedMesh(b.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffffff}),160)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  m.layers.set(city.arrowLayer??FX);m.visible=false;city.display.scene.add(m)
 }
 hide(){this.mesh.visible=false}
 update(path:Step[],t:number){
  const m=this.mesh,a=this.o;m.count=0
  let length=0,x=.914+mod(t*1.737,1.697)
  for(let i=1;i<path.length&&length<44;i++){
   const u=path[i-1],v=path[i],headingTo=heading(u,v),d=dist(u,v)
   const k=Math.min(storey(u),storey(v))
   if(!d)continue
   while(x<length+d&&x<44){
    const p=mix(u,v,(x-length)/d)
    const sample=(f:number)=>chartY(p.x+sin(headingTo)*f,p.z-cos(headingTo)*f,k)
    const h=sample(0)
    const delta=sample(.325)-sample(-.325)
    a.position.set(p.x,h+(abs(delta)>.146?.258:.135),p.z)
    a.rotation.set(Math.atan(delta/.65),-headingTo,0,'YXZ')
    a.scale.setScalar(.732+.179*min(1,x*.17));a.updateMatrix()
    const c=1.21+.43*cos(x*.236-t*3)
    m.setMatrixAt(m.count,a.matrix);m.setColorAt(m.count++,this.tint.setRGB(.98*c,.66*c,.211*c))
    x+=1.697
   }
   length+=d
  }
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
  m.visible=m.count>0
 }
}

type Ctx=CanvasRenderingContext2D
function trace(ctx:Ctx,path:Step[],level:number){
 ctx.strokeStyle=beige;ctx.lineCap='round';ctx.lineWidth=.78
 ctx.beginPath()
 for(let i=1;i<path.length;i++){
  const m=path[i-1],n=path[i]
  if(storey(m)!==level&&storey(n)!==level)continue
  ctx.moveTo(m.x-berth.x,max(-23,m.z-berth.z));ctx.lineTo(n.x-berth.x,max(-23,n.z-berth.z))
 }
 ctx.stroke()
}
export function overview(canvas:HTMLCanvasElement,g:OnDeck,route:Step[],slot:number){
 const ctx=canvas.getContext('2d')!,p=g.p
 const floor=storey(p)
 ctx.clearRect(0,0,canvas.width,canvas.height)
 for(let k=0;k<3;k++){
  const y=170+324*k
  ctx.save()
  ctx.textBaseline='middle';ctx.textAlign='left'
  ctx.fillStyle=k===floor?beige:'#7d9da8'
  ctx.font='800 65px "Barlow Condensed"';ctx.fillText(grade(k),24,y-32)
  ctx.font='bold 19px "Microsoft YaHei",sans-serif'
  ctx.fillText(sections[k],23,y+19)
  ctx.save();ctx.translate(735,y);ctx.scale(5.89,5.89)
  ctx.fillStyle=k===floor?'#275263':'#163948'
  for(const {a,b,m,n,inner,k:level} of plates)if(k===level)for(const s of [-1,1]){
   ctx.beginPath();ctx.moveTo(a,s*inner);ctx.lineTo(a,s*m);ctx.lineTo(b,s*n);ctx.lineTo(b,s*inner);ctx.closePath();ctx.fill()
  }
  if(!k)ctx.fillRect(-4.913,-27,9.826,7)
  for(const a of partitions)if(a.floor===k){
   ctx.fillStyle=a.h<2?'#1c303d':a.finish==='window'?'#78b8c6':'#d7c389'
   ctx.fillRect(a.x-a.w*.5,a.z-a.d*.5,max(.316,a.w),max(.316,a.d))
  }
  if(k===1){
   ctx.fillStyle='#28858b';ctx.fillRect(62.336,-8.11,14.6,16.22)
   ctx.strokeStyle='#729ba4';ctx.lineWidth=.54
   ctx.strokeRect(-opening.w,-opening.d,2*opening.w,2*opening.d)
  }
  for(const s of flights)if(k===s.level||k===s.level+1){
   ctx.fillStyle='#daa86785';ctx.fillRect(s.sign*s.from,s.z-s.width/2,s.sign*(s.to-s.from),s.width)
   ctx.fillStyle='#f9d58a'
   for(let i=0;i<9;i++)ctx.fillRect(s.sign*(s.from+.62+i*1.51),s.z-s.width/2,.27,s.width)
  }
  trace(ctx,route,k)
  for(const [i,q] of destinations.entries()){
   if(g.tide)continue
   if(storey(q.p)!==k)continue
   const x=q.p.x-berth.x,z=max(-23.68,q.p.z-berth.z)
   const found=q.slot>=0&&g.profile.sleeves.includes(q.slot)
   const active=i===slot
   ctx.beginPath();ctx.arc(x,z,active?3.81:3.12,0,TAU)
   ctx.fillStyle=active?beige:found?sea:q.slot>=0?'#de865b':'#0f2031'
   ctx.fill();ctx.strokeStyle=active?'#fff8eb':'#85adc1';ctx.lineWidth=.217;ctx.stroke()
   ctx.fillStyle=found||active?'#131e2b':'#fff9f3'
   ctx.font='bold 3.477px "Microsoft YaHei",sans-serif';ctx.textAlign='center'
   ctx.fillText(found&&!active?'✓':q.badge,x,z+.123)
  }
  const goal=g.tide?.goal
  if(goal&&storey(goal.p)===k){
   const x=goal.p.x-berth.x,z=goal.p.z-berth.z
   ctx.fillStyle=beige;ctx.beginPath();ctx.arc(x,z,4.217,0,TAU);ctx.fill()
   ctx.font='bold 3.54px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillStyle='#102029'
   ctx.fillText('★',x,z+.141)
  }
  if(k===floor){
   ctx.translate(p.x-berth.x,max(-25,p.z-berth.z));ctx.rotate(p.yaw)
   ctx.beginPath();ctx.moveTo(0,-4.066);ctx.lineTo(2.837,2.8);ctx.lineTo(0,1.336);ctx.lineTo(-2.837,2.8);ctx.closePath()
   ctx.strokeStyle='#061520';ctx.lineWidth=.871;ctx.stroke();ctx.fillStyle=sea;ctx.fill()
  }
  ctx.restore()
  ctx.fillStyle='#72adb440';ctx.fillRect(20,y+156,1380,1.7);ctx.restore()
 }
}
export class DeckBoard{
 open=false
 private panel=id('deckAtlas')
 private tag=id('deckCompass')
 private pilot=id('deckPilot')
 private preview=id('shellac')
 private graph?:DeckRoute
 private arrows?:ArrowTrail
 private course:Step[]=[]
 private last=-2
 private stamp=-90
 private scene?:City
 private g?:Game
 private art=-1
 constructor(){
  document.documentElement.style.setProperty('--sleeves','url("'+atlas+'")')
  this.tag.onclick=()=>this.toggle()
  this.pilot.onclick=()=>this.g?.lead()
  this.panel.onclick=e=>{
   const el=(e.target as HTMLElement).closest<HTMLButtonElement>('button')
   if(!el)return
   if(el.dataset.dest!==undefined)this.g?.deckSelect(+el.dataset.dest)
   this.toggle()
  }
 }
 dispose(){
  this.hide()
  this.tag.onclick=this.pilot.onclick=this.panel.onclick=null
  this.panel.replaceChildren();this.preview.replaceChildren()
 }
 hide(){
  this.panel.hidden=this.tag.hidden=this.pilot.hidden=this.preview.hidden=true
  this.open=false;this.arrows?.hide();this.last=-2;this.art=-1
 }
 private toggle(){
  const g=this.g
  if(!g)return
  this.open=!this.open
  this.panel.hidden=!this.open
  if(!this.open)return
  if(document.pointerLockElement)document.exitPointerLock()
  const active=g.deckPin
  const list=(start:number,end:number)=>destinations.slice(start,end).map((s,n)=>{
   const i=n+start,found=s.slot>=0&&g.profile.sleeves.includes(s.slot)
   return '<button data-dest="'+i+'" class="'+(i===active?'chosen':'')+'">'+(s.slot>=0?sleeve(i):'<i>'+s.badge+'</i>')+
    '<span><em>'+grade(storey(s.p))+'　'+(found?'已收藏':s.slot>-1?'黑胶 '+(s.slot+1):'甲板')+'</em>'+s.name+'</span>'+(s.key?'<kbd>'+s.key+'</kbd>':'')+'</button>'
  }).join('')
  this.panel.innerHTML='<section><header><article><small>01° N　/　T I D E L I N E</small><h2>潮汐号　<span>甲板图</span></h2></article>'+
   '<div id="deckHall"><b>◆　'+grade(storey(g.p))+'　'+roomName(g.p)+'</b><small>船尾　←　　'+(this.scene?.bow??'北 ↑')+'　　→　船头</small></div>'+
   '<button id="chartClose">返回 <kbd>T</kbd></button></header>'+
   '<div class="deckLayout"><div class="deckPlan"><canvas id="deckDrawing" width="1420" height="990" aria-label="潮汐号三层客舱和通行路线"></canvas>'+
   '<p><b>▲ 当前位置</b>　 <strong>▥ 楼梯</strong>　 ● 目的地　　'+(active<0?'选择一个地点，跟随金色箭头步行':destinations[active].name+'　·　再次选择可取消导航')+'</p></div>'+
   '<aside><h3>封套收藏　'+g.profile.sleeves.length+' / 6</h3><div>'+list(0,6)+'</div><h3>漫游　/　登乘</h3><div>'+list(6,destinations.length)+'</div></aside></div>'+
   '</section>'
  overview(id('deckDrawing') as HTMLCanvasElement,g,this.course,active)
 }
 key(code:string){
  if(!this.g?.touring)return false
  if(code==='KeyT'||this.open&&code==='Escape'){this.toggle();return true}
  if(!this.open)return false
  if(/^(Digit|Numpad)[0-9]$/.test(code)){
   const i=destinations.findIndex(s=>s.key===code.slice(-1))
   if(i>=0)this.g.deckSelect(i)
   this.toggle()
  }
  return true
 }
 before(g:Game,c:City,visible:boolean){
  if(!visible||!g.touring){
   if(!this.tag.hidden||this.open||!this.preview.hidden||this.last!==-2)this.hide()
   return
  }
  if(this.g!==g){this.hide();this.g=g}
  if(this.scene!==c){this.scene=c;this.arrows=undefined}
  const p=g.p,clock=g.t,slot=g.deckPin,q=destinations[slot]
  if(q){
   this.graph??=g.guide?.tree??new DeckRoute()
   this.arrows??=new ArrowTrail(c)
   if(this.last!==slot||clock>this.stamp+.206||clock<this.stamp){
    this.course=this.graph.route(p,q.p)
    this.stamp=clock
   }
   this.arrows.update(this.course,clock)
  }else if(this.last!==-1){
   this.arrows?.hide();this.course=[]
  }
  if(this.last!==slot){
   this.tag.innerHTML='<kbd>T</kbd> <span id="deckFix"></span>'
   this.last=slot
  }
  const step=this.course[1],remaining=routeLength(this.course)
  const dir=step?wrap(heading(p,step)-c.cam.yaw):0
  const lead=step&&dist(p,step)>1?'↑↗→↘↓↙←↖'[mod(Math.round(dir*4/Math.PI),8)]+'　':''
  const text=q?lead+grade(storey(q.p))+' · '+q.name+'　'+Math.ceil(remaining)+' m':'甲板图　·　黑胶 '+g.profile.sleeves.length+'/6'
  if(id('deckFix').textContent!==text)id('deckFix').textContent=text
  this.tag.hidden=this.pilot.hidden=this.open
  const target=!!g.guide?.active
  const label=target?'停止领航':q?'步行领航':g.profile.sleeves.length<6?'带我找唱片':'带我逛逛'
  if(this.pilot.dataset.label!==label){
   this.pilot.dataset.label=label;this.pilot.classList.toggle('following',target)
   this.pilot.innerHTML='<kbd>U</kbd> '+label
  }
  const record=sleeves[g.sleeve],elapsed=clock-g.playAt
  const active=!!record&&elapsed>=0&&elapsed<8
  if(active&&this.art!==g.sleeve){
   this.art=g.sleeve
   this.preview.innerHTML=sleeve(this.art)+'<article><small>0'+(this.art+1)+'　/　'+record.en.toUpperCase()+'</small><strong>'+record.name+'</strong><span>'+record.hint+'</span><i id="needle"></i></article>'
  }
  if(active)id('needle').style.transform='scaleX('+elapsed/8+')'
  this.preview.hidden=this.open||!active
 }
}

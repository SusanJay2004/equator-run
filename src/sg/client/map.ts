import {clamp,dist,dist2,P} from '../../math'
import {limits,xy} from '../atlas'
import {within} from '../access'
import {alignments} from '../expressLine'
import {orchardLine} from '../upperDeck'
import {places,Waypoint,metres,coordinates,modeLabel,modeIcon,shelves} from '../places'
import {islandNames,mapBox} from '../mapInk'
import {Guidance} from '../guidance'
import type {Route} from '../network'
import {chevron,marker,RoadCache,signal,cyan,trail} from './chart'
import {icon} from './icons'
import {el,fill,escape,ink,toast} from './dom'

interface Pointer{x:number;y:number}
const tint=(group:string)=>group==='巴士'?'#c4f05b':group==='高架'?'#68f1c4':group==='检修'?'#77ecaf':group==='测速'?'#ffa858':group==='磁带'?'#ff97df':group==='校园'?'#feae82':group==='空中'?'#c5b0ff':group==='水上'?cyan:group==='自然'?'#89f3b2':group==='地标'?signal:'#e9f5ff'
const area=(p:P)=>coordinates(p).replace('° N',' N').replace('° E',' E')
const all='全部'
const button=(key:string,sign:string,label:string)=>'<button aria-label="'+label+'" data-cmd="geo|'+key+'" title="'+label+'">'+icon(sign)+'</button>'
const stop=()=>'<button class="weak" data-cmd="geo|end">结束导航</button>'
const headline=(value:string)=>'<div class="mx-tip">'+value+'</div>'
export class StreetIndex{
 private list?:{low:string,p:Waypoint}[]
 constructor(readonly nav:Guidance,readonly origin:()=>P=()=>nav.i.p){}
 find(v:string){
  if(!this.list){
   const table=new Map<string,Waypoint>()
   const i=this.nav.i
   for(const s of i.atlas.streets){
    if(!s.name||s.kind>=5||s.flags&32)continue
    const j=(s.points.length>>2)*2
    const t={x:s.points[j],z:s.points[j+1]}
    if(!within(t))continue
    const old=table.get(s.name)
    if(!old||dist2(this.origin(),t)<dist2(this.origin(),old))table.set(s.name,{...t,id:'road-'+table.size,title:s.name,en:'',group:'道路',mode:'car',onLane:true})
   }
   this.list=Array.from(table.values(),p=>({low:p.title.toLowerCase(),p}))
  }
  return this.list.filter(b=>b.low.includes(v)).sort((a,b)=>a.low.indexOf(v)-b.low.indexOf(v)||a.low.length-b.low.length)
   .slice(0,27).map(({p},id)=>({...p,id:'road-'+id,en:area(p)}))
 }
}

export class IslandMap{
 private cx=-398
 private cz=-5560
 private scale=0
 private width=0
 private height=0
 private pending=0
 private dirty=false
 private grabbed=new Map<number,Pointer>()
 private moved=0
 private bg:RoadCache
 private dest?:Waypoint
 private route?:Route
 private filter=all
 private query=''
 private rows:Waypoint[]=[]
 private input!:HTMLInputElement
 private paper!:HTMLCanvasElement
 private registry:StreetIndex
 private pins:Waypoint[]=places
 private clickable:{x:number,y:number,t:Waypoint}[]=[]
 private opened=false
 private readSize?:ResizeObserver
 constructor(readonly nav:Guidance,readonly choose:(cmd:string,point?:Waypoint,route?:Route)=>void,
  readonly origin:()=>Pick<Guidance['i']['p'],'x'|'z'|'y'|'yaw'|'mode'>=()=>nav.i.p){
  this.bg=new RoadCache(nav.i.atlas)
  this.registry=new StreetIndex(nav,origin)
 }
 get current(){return this.dest}
 get selected(){return this.route}
 get player(){return this.origin()}
 get min(){return Math.min(this.width/56200,this.height/33500)}
 open(more:Waypoint[]=[],selected?:Waypoint){
  this.opened=true
  this.pins=[...places,...more]
  this.dest=undefined
  this.route=undefined
  this.filter=all
  this.query=''
  fill('panel','<div id="map">'+
   '<aside><div class="opposite mx-top"><div><small class="overline">01°17′ N &nbsp; / &nbsp; 103°51′ E</small><h2>全岛地图</h2></div>'+
   '<button class="exit" data-cmd="close" aria-label="返回">'+icon('close')+'</button></div>'+
   '<div class="mx-find row">'+icon('zoom')+'<input id="mx-search" type="search" maxlength="68" placeholder="地点、英文路名、经纬度" autocomplete="off" aria-label="搜索地标或道路"></div>'+
   '<div id="mx-filter"></div><div id="mx-list"></div></aside>'+
   '<div id="map-pane"><canvas id="large-map" data-drag aria-label="新加坡全岛地图"></canvas>'+
   '<div class="mx-scale"><em id="mx-metre"></em><span id="mx-line"></span></div>'+
   '<div class="mx-group">'+button('home','globe','全岛概览')+button('me','target','定位到我')+button('in','plus','放大')+button('out','minus','缩小')+'</div>'+
   '<button data-cmd="credits" class="mx-odbl">© OpenStreetMap contributors · ODbL</button>'+
   '<div id="mx-editor"></div></div></div>')
  const input=this.input=el<HTMLInputElement>('mx-search')
  input.value=''
  input.addEventListener('input',()=>{
   this.query=input.value.trim().toLowerCase()
   this.filter=all
   this.showList()
  })
  input.addEventListener('keydown',e=>{
   if(e.code==='Enter'&&this.rows.length&&!e.isComposing){
    input.blur();this.select(this.rows[0])
   }
  })
  this.showList()
  const paper=this.paper=el<HTMLCanvasElement>('large-map')
  const mouse=(e:PointerEvent|WheelEvent)=>{
   const r=paper.getBoundingClientRect()
   return {x:e.clientX-r.left,y:e.clientY-r.top}
  }
  paper.addEventListener('wheel',e=>{
   e.preventDefault()
   this.zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.049:.00233),-.82,.82)),mouse(e))
  },{passive:false})
  paper.addEventListener('contextmenu',e=>e.preventDefault())
  paper.addEventListener('pointerdown',e=>{
   if(!this.grabbed.size)this.moved=0
   this.grabbed.set(e.pointerId,mouse(e))
   paper.setPointerCapture(e.pointerId)
  })
  paper.addEventListener('pointermove',e=>{
   const old=this.grabbed.get(e.pointerId)
   if(!old)return
   const now=mouse(e)
   this.grabbed.set(e.pointerId,now)
   const delta=(a:Pointer,b:Pointer)=>Math.hypot(a.x-b.x,a.y-b.y)
   for(const [id,p] of this.grabbed){
    if(id===e.pointerId)continue
    this.moved=50
    this.zoom(clamp(delta(now,p)/Math.max(1,delta(old,p)),.486,2.1),p);return
   }
   this.moved+=delta(now,old)
   this.cx-=(now.x-old.x)/this.scale;this.cz-=(now.y-old.y)/this.scale
   this.redraw()
  })
  paper.addEventListener('pointerup',e=>{
   if(!this.grabbed.has(e.pointerId))return
   this.grabbed.delete(e.pointerId)
   if(this.moved>5||this.grabbed.size)return
   const point=mouse(e)
   const picked=this.clickable.map(pin=>({...pin,d:Math.hypot(pin.x-point.x,pin.y-point.y)}))
    .sort((a,b)=>a.d-b.d)[0]
   if(picked&&picked.d<(e.pointerType==='mouse'?14:21))this.select(picked.t)
   else{
    const q=this.world(point)
    if(!within(q)){toast('请在新加坡附近选点');return}
    const a=this.nav.i.atlas
    const st=a.distanceToStreet(q.x,q.z,clamp(9/this.scale,9,122),s=>s.kind<=4&&!(s.flags&32)&&!!s.name)
    const sea=a.water(q.x,q.z)&&(!st.road||st.d>13)
    this.select({...q,id:'pin',title:!sea&&st.road?.name||'自定位置',en:area(q),group:'选点',mode:sea?'boat':'car',onLane:!sea},false)
   }
  })
  for(const kind of ['pointercancel','lostpointercapture'])paper.addEventListener(kind,e=>this.grabbed.delete((e as PointerEvent).pointerId))
  this.resize(true)
  this.readSize=new ResizeObserver(()=>this.resize())
  this.readSize.observe(paper)
  const current=selected||this.pins.find(t=>t.id===this.nav.goal?.id)
  if(current)this.select(current)
  else this.detail()
 }
 private showList(){
  const q=this.query
  const input=this.input
  let rows=this.pins.filter(p=>(this.filter===all||p.group===this.filter)&&(!q||[p.title,p.en,p.group,p.id].some(s=>s.toLowerCase().includes(q))))
  if(q.length>1){
   const pair=q.split(/[,，\s]+/).map(Number)
   if(pair.length===2&&pair.every(Number.isFinite)){
    const p=xy(Math.max(...pair),Math.min(...pair))
    if(within(p)){
     const sea=this.nav.i.atlas.water(p.x,p.z)
     rows.unshift({...p,id:'coords',title:'指定坐标',en:area(p),group:'选点',mode:sea?'boat':'foot'})
    }
   }
   if(!this.pins.some(p=>p.id===q))rows.push(...this.registry.find(q))
  }
  this.rows=rows
  const old=el('mx-filter').scrollLeft
  const tabs=Array.from(new Set<string>([all,...shelves,...this.pins.map(q=>q.group)]))
  fill('mx-filter',tabs.map(k=>'<button class="'+(this.filter===k?'on':'')+'" data-cmd="geo|type|'+escape(k)+'">'+escape(k)+'</button>').join(''))
  el('mx-filter').scrollLeft=old
  el('mx-filter').onwheel=e=>{el('mx-filter').scrollLeft+=e.deltaY}
  fill('mx-list',rows.length?rows.map((t,i)=>'<button data-row="'+i+'" data-cmd="geo|select|'+i+'" class="mx-row'+(this.dest===t?' on':'')+'">'+
   '<i style="color:'+tint(t.group)+'">'+icon(t.icon||modeIcon(t.mode))+'</i>'+
   '<span><b>'+escape(t.title)+'</b><small>'+escape(t.en||t.group)+'</small></span><em>'+metres(dist(this.player,t))+'</em></button>').join(''):headline('没有匹配项。英文路名可只填一部分。'))
  if(input===document.activeElement)el('mx-list').scrollTop=0
  this.dirty=true
 }
 private detail(){
  const t=this.dest,r=this.route,nav=this.nav.goal
  const node=el('mx-editor')
  node.classList.toggle('picked',!!t)
  if(!t){
   fill('mx-editor',nav?'<div class="opposite"><b>'+escape(nav.title)+'</b>'+(nav.id.startsWith('story-')?'<small>主线</small>':nav.id.startsWith('task-')?'<small>活动</small>':stop())+'</div>':headline('选择目的地或点按地图标记位置'));return
  }
  const walk=r&&r.walkOut>32?'  ·  步行 '+metres(r.walkOut):''
  const mode=r?'沿路 '+metres(r.length)+walk:'直线 '+metres(dist(this.player,t))
  fill('mx-editor','<div class="opposite"><div><small>'+escape(t.group)+' &nbsp;/&nbsp; '+modeLabel[t.mode]+'</small><h3>'+escape(t.title)+'</h3></div>'+
   button('clear','close','取消选点')+'</div>'+
   '<div class="opposite mx-meta"><span>'+mode+'</span><em>'+area(t)+'</em></div>'+
   '<div class="row mx-actions">'+(nav?.id===t.id&&dist2(t,nav)<.01?stop():'<button class="weak" data-cmd="geo|route">'+icon('compass')+'导航</button>')+
   (t.id==='pin'||t.id==='coords'?'<button class="weak" data-cmd="geo|air" title="乘直升机从上空查看" aria-label="从上空查看">'+icon('heli')+'</button>':'')+
   '<button class="action-btn" data-cmd="geo|start">'+icon(modeIcon(t.mode))+(t.group==='测速'||t.group==='磁带'||t.group==='检修'?'前往附近':t.group==='生活'?'进入':'前往')+icon('chevrons')+'</button></div>')
 }
 private select(t:Waypoint,frame=true){
  this.dest=t
  this.route=t.mode==='boat'||t.mode==='heli'?undefined:this.nav.plan(t,this.player)
  this.detail()
  const list=el('mx-list')
  for(const row of list.querySelectorAll<HTMLElement>('[data-row]')){
   const on=this.rows[Number(row.dataset.row)]===t
   row.classList.toggle('on',on)
   if(on)row.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  if(frame){
   const r=this.route
   const route=r?[r.start,...r.path]:[]
   this.fit([...route,this.player,t])
  }
  this.redraw()
 }
 private fit(pts:P[]){
  let x=Infinity,z=Infinity,u=-Infinity,w=-Infinity
  for(const p of pts){
   x=Math.min(x,p.x);z=Math.min(z,p.z)
   u=Math.max(u,p.x);w=Math.max(w,p.z)
  }
  const inset=clamp((el('mx-editor').clientHeight+18)/this.height,.02,.54)
  this.scale=Math.min(.929,(this.width-96)/(140+u-x||1),(this.height*(1-inset)-48)/(160+w-z||1))
  this.cx=(x+u)*.5;this.cz=(z+w)*.5+this.height*inset*.5/Math.max(this.min,this.scale)
 }
 private world(p:Pointer){
  return {x:this.cx+(p.x-this.width*.5)/this.scale,z:this.cz+(p.y-this.height*.5)/this.scale}
 }
 private zoom(scale:number,p?:Pointer){
  const q=p&&this.world(p)
  this.scale=clamp(this.scale*scale,this.min,5.35)
  if(p&&q){
   const after=this.world(p)
   this.cx+=q.x-after.x;this.cz+=q.z-after.z
  }
  this.redraw()
 }
 private resize(reset=false){
  if(!this.opened)return
  const w=this.paper.clientWidth,h=this.paper.clientHeight
  if(!reset&&this.width===w&&this.height===h)return
  const old=this.min
  this.width=w;this.height=h
  const dpr=clamp(devicePixelRatio,1,2)
  this.paper.width=Math.round(w*dpr)
  this.paper.height=Math.round(h*dpr)
  if(!old||this.scale<=old*1.01||reset){
   this.cx=-584;this.cz=-5082
   this.scale=this.min
  }
  this.redraw(true)
 }
 private redraw(now=false){
  if(!this.opened||!this.width||!this.height)return
  this.cx=clamp(this.cx,limits.west,limits.east);this.cz=clamp(this.cz,limits.north,limits.south)
  this.scale=clamp(this.scale,this.min,5.35)
  window.clearTimeout(this.pending)
  const ready=()=>{
   if(!this.opened)return
   this.bg.render(this.cx,this.cz,this.width*1.122,this.height*1.122,this.scale,true,Math.min(1.37,devicePixelRatio))
   this.dirty=true
  }
  if(now)ready()
  else this.pending=window.setTimeout(ready,this.grabbed.size?60:85)
  this.dirty=true
 }
 draw(){
  if(!this.opened||!this.dirty||!this.width||!this.height)return
  this.dirty=false
  const w=this.width,h=this.height,s=this.scale,x=this.cx,z=this.cz
  const c=this.paper.getContext('2d')!
  c.setTransform(this.paper.width/w,0,0,this.paper.height/h,0,0)
  c.fillStyle='#0b1c2a';c.fillRect(0,0,w,h)
  c.save()
  c.translate(w*.5,h*.5);c.scale(s,s);c.translate(-x,-z)
  this.bg.paint(c)
  const goal=this.dest??this.nav.goal
  const r=this.dest?this.route:this.nav.route
  if(this.filter==='巴士'||this.filter==='高架'){
   const draw=(points:P[],ink:string)=>{
    c.lineJoin='round';c.lineCap='round';c.beginPath()
    for(const p of points)c.lineTo(p.x,p.z)
    c.lineWidth=6.5/s;c.strokeStyle='#061625';c.stroke()
    c.lineWidth=3.15/s;c.strokeStyle=ink;c.stroke()
   }
   if(this.filter==='巴士'){
    const line=orchardLine(this.nav.i)
    draw(line.points.slice(line.index(line.stations[0])),'#c4f05b')
   }else alignments.forEach((p,j)=>{
    const path:P[]=[]
    for(let s=0;s<p.length;s+=16)path.push(p.at(s))
    draw(path,j?'#ffbc72':'#68f1c4')
   })
  }
  if(goal)trail(c,this.player,goal,r,s,this.dest?0:this.nav.index,this.dest?undefined:this.nav.snap)
  c.restore()
  if(s<.066&&!goal&&!this.query&&this.filter===all){
   const b=mapBox(x,z,w/s,h/s)
   // Draw district names in CSS pixels on high density panels too.
   islandNames(c,b,w>681,w,h)
  }
  const map=(p:P)=>({x:w*.5+(p.x-x)*s,y:h*.5+(p.z-z)*s})
  this.clickable.length=0
  const slots=this.clickable
  const priority=this.filter!==all||!!this.query
  for(const t of (priority?this.rows:this.pins)){
   if(goal===t)continue
   const p=map(t)
   if(goal&&Math.abs(goal.x-t.x)*s<118&&Math.abs(goal.z-t.z)*s<43)continue
   if(p.x<0||p.x>w||p.y<0||p.y>h||slots.some(a=>(a.x-p.x)**2+(a.y-p.y)**2<11**2))continue
   slots.push({...p,t})
   marker(c,p.x,p.y,tint(t.group),s>.093||priority?4.71:3.56)
   if(s>.17||priority&&this.rows.length<=10){
    if(slots.some(v=>v.t!==t&&Math.abs(v.x-p.x)<111&&Math.abs(v.y-p.y)<20))continue
    c.font='600 12px "Microsoft YaHei",sans-serif'
    c.lineWidth=3;c.strokeStyle='#071425';c.fillStyle='#c8dee7'
    c.strokeText(t.title,p.x+9,p.y+4);c.fillText(t.title,p.x+9,p.y+4)
   }
  }
  const p=map(this.player)
  chevron(c,p.x,p.y,this.player.yaw,10,'#fff')
  if(goal){
   const q=map(goal)
   marker(c,q.x,q.y,signal,9,true)
   if(this.dest)slots.unshift({...q,t:this.dest})
   c.font='bold 14px "Microsoft YaHei",sans-serif';c.lineWidth=4
   c.strokeStyle='#081526';c.fillStyle=signal;c.textAlign='center'
   const rad=c.measureText(goal.title).width*.5+6
   const pos=clamp(q.x,rad,w-rad)
   c.strokeText(goal.title,pos,q.y-19);c.fillText(goal.title,pos,q.y-19)
   c.textAlign='left'
  }
  const unit=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000].filter(v=>v*s<106).at(-1)||1
  ink('mx-metre',metres(unit));el('mx-line').style.width=unit*s+'px'
 }
 inputKey(key:string){
  if(key==='Equal'||key==='NumpadAdd')this.zoom(1.67)
  else if(key==='Minus'||key==='NumpadSubtract')this.zoom(1/1.67)
  else if(key==='Enter'&&this.dest)this.command('start')
  else if(key==='KeyF'||key==='Slash')this.input.focus()
  else if(key==='KeyR')this.command('me')
  else if(key==='Space')this.command('home')
  else if(key==='KeyE'&&this.dest)this.command('route')
  else if(key.startsWith('Arrow')){
   this.cx+=(key==='ArrowRight'?1:key==='ArrowLeft'?-1:0)*this.width*.221/this.scale
   this.cz+=(key==='ArrowUp'?-1:key==='ArrowDown'?1:0)*this.height*.221/this.scale
   this.redraw()
  }
 }
 command(id:string,arg=''){
  const t=this.dest
  switch(id){
   case 'find':{
    const pin=this.pins.find(t=>t.id===arg)
    if(pin){this.command('type',pin.group);this.select(pin)}
    break
   }
   case 'select':if(this.rows[+arg])this.select(this.rows[+arg]);break
   case 'clear':this.dest=undefined;this.route=undefined;this.showList();this.detail();this.redraw();break
   case 'type':
    this.filter=arg;this.input.value=this.query=''
    this.showList();el('mx-list').scrollTop=0
    if(arg==='巴士'||arg==='高架'){
     this.dest=undefined;this.route=undefined;this.detail();this.fit(this.rows)
    }
    this.redraw()
    el('mx-filter').querySelector('button.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
    break
   case 'in':this.zoom(1.87);break
   case 'out':this.zoom(1/1.87);break
   case 'me':
    this.cx=this.player.x;this.cz=this.player.z;this.scale=.551;this.redraw();break
   case 'home':
    this.cx=-584;this.cz=-5082;this.scale=this.min;this.redraw();break
   case 'air':if(t)this.choose('start',{...t,mode:'heli',y:322,yaw:0,tilt:-.415});break
   case 'start':case 'route':if(t)this.choose(id,t,this.route);break
   case 'end':this.nav.set();this.command('clear');toast('已结束导航');break
  }
 }
 close(){
  this.opened=false;this.readSize?.disconnect()
  clearTimeout(this.pending)
  this.grabbed.clear()
 }
}

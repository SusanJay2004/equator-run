import * as T from 'three'
import type {Game} from './game'
import type {Flat,HomeHost} from './flat'
import type {City} from './scene'
import {high,local,inside,walls,places,fixtures,pathTo,room} from './apartment'
import {furnishings,readyIn,plantings,produce,trophies,favourite,wake} from './address'
import {allowedBand} from './nightSet'
import {stationsFM} from './radioCard'
import {views} from './postcards'
import {sleeves} from './vinyl'
import {selection} from './wardrobe'
import {dist,clamp,mod,smooth} from './math'

const pad=(i:number)=>String(Math.floor(i)).padStart(2,'0')
const key=(text='')=>text?'<kbd>'+text+'</kbd>':''
const btn=(id:string,name:string,code='',cl='')=>'<button data-action="house-'+id+'" class="'+cl+'">'+name+key(code)+'</button>'
const small=(text:string)=>'<small>'+text+'</small>'
const tag=(c:number)=>'#'+c.toString(16).padStart(6,'0')
const time=(hour:number)=>pad(hour)+'∶'+pad(hour*60%60)
const place=(x:number,z:number)=>((x+30)/60*100).toFixed(2)+'%;top:'+((z+13)/26*100).toFixed(2)+'%'
const note=(text:string)=>'<p>'+text+'</p>'
const arrows=['ArrowLeft','KeyA','ArrowUp','KeyW','ArrowRight','KeyD','ArrowDown','KeyS']
const icon='<span class="hmMark"><i></i></span>'
const head=(h:Flat,title:string,tag='SOUTH WINDOW')=>'<header>'+icon+'<div>'+small('105　/　'+tag)+'<h2>'+title+'</h2></div></header>'
const price=(n:number)=>'S$ '+n.toLocaleString('en-US')
const pill=(a:string,b:string)=>'<div class="hmRow"><span>'+a+'</span><strong>'+b+'</strong></div>'
const dots=(a:number[])=>'<span class="hmDots">'+a.map(q=>'<i style="background:'+tag(q)+'"></i>').join('')+'</span>'
const summary=(h:Flat)=>'回家 '+h.home.visits+' 次　·　亲密度 '+h.home.pet+'　·　收成 '+produce(h.g.profile)+' 份'
const keys=['W','A','S','D'].map(k=>'<button class="hmKey hmKey'+k+'" data-key="Key'+k+'">'+({W:'↑',A:'←',S:'↓',D:'→'}[k])+'</button>').join('')
const touch='<div class="hmPad">'+keys+'</div>'
const floorSvg=()=>{
 let plan='<svg viewBox="-30 -13 60 26" aria-hidden="true"><rect x="-29" y="-12" width="58" height="24" rx=".7" fill="#27493d"/><rect x="-10.65" y="-5.75" width="15.9" height="15.1" fill="#756141"/>'
 for(const f of fixtures){
  if(f.tag==='wall')continue
  const color=['garden','herbs','pot','box','tree'].includes(f.tag)?'#759966':f.tag==='lift'?'#161b23':'#cbae7d'
  plan+='<rect x="'+(f.x-f.w*.5)+'" y="'+(f.z-f.d*.5)+'" width="'+f.w+'" height="'+f.d+'" fill="'+color+'" opacity=".65" rx=".12"/>'
 }
 for(const f of walls)plan+='<rect x="'+(f.x-f.w*.5-.032)+'" y="'+(f.z-f.d*.5-.032)+'" width="'+(f.w+.064)+'" height="'+(f.d+.064)+'" fill="'+(f.window?'#a3d5c6':'#fff5d2')+'"/>'
 return plan
}
const zone=(h:Flat)=>{
 const p=h.area
 if(!inside(p))return p.x<-11?'西侧菜园':p.z>9.35&&p.x<8?'南阳台':p.z<-5.75?'屋后':'屋顶花园'
 if(p.z>1.37)return p.x< -3?'客厅':p.x>1.18?'餐厅':'南窗'
 if(p.x<-4.78)return '卧室'
 if(p.x<.136)return '书房'
 return '厨房'
}

interface Projector{display:{camera:T.Camera;canvas:HTMLCanvasElement}}
export class HomeUI{
 private root=document.getElementById('home')!
 private target?:Flat
 private city?:Projector
 private marker=''
 private actions:string[]=[]
 private active=-1
 private camera=new T.Raycaster()
 private floor=new T.Plane(new T.Vector3(0,1,0),-high)
 private cursor=new T.Vector2()
 private p=new T.Vector3()
 private hold=-1
 private stamp=0
 private planSVG=''
 private showTouch=false
 constructor(){
  const point=(e:PointerEvent)=>{
   const h=this.target,c=this.city
   if(!h?.minigame||!c||this.root.hidden)return
   const box=c.display.canvas.getBoundingClientRect()
   this.cursor.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height)
   this.camera.setFromCamera(this.cursor,c.display.camera)
   if(!this.camera.ray.intersectPlane(this.floor,this.p))return
   const p=local(this.p);h.toy!.aim(p.x,p.z)
  }
  this.root.addEventListener('pointerdown',e=>{
   if((e.target as HTMLElement).id!=='hmLure')return
   e.preventDefault()
   this.hold=e.pointerId;(e.target as HTMLElement).setPointerCapture(e.pointerId)
   point(e)
  })
  this.root.addEventListener('pointermove',e=>{if(this.hold===e.pointerId)point(e)})
  for(const k of ['pointerup','pointercancel','lostpointercapture'])this.root.addEventListener(k,()=>this.hold=-1)
 }
 hide(){this.root.hidden=true;this.hold=-1}
 drag(h:Flat,dx:number,dy:number){
  if(h.walking&&h.steering)return
  if(!h.walking&&h.page!=='scope'&&!h.seated)return
  const zoom=h.page==='scope'?h.zoom:1
  h.roomYaw+=dx*.0047/zoom
  h.pitch=clamp(h.pitch+dy*.00343/zoom,-.583,h.page==='scope'?1.296:h.seated?.416:1.183)
 }

 control(id:string,g:HomeHost){
  const h=g.home
  if(!h)return
  const i=this.actions.indexOf(id)
  if(i>=0)h.focus=i
  const page=h.page
  const result=h.act(id)
  if(h.page!==page)this.actions=[]
  if(id==='view'&&h.seated)h.roomYaw=h.page==='bench'?Math.PI:-Math.PI*.5
  if(id==='design'&&h.asked)h.focus=0
  if(id==='back'&&page==='salon'&&h.page===page)h.focus=h.preview
  this.marker=''
  return result
 }
 key(k:string,g:HomeHost){
  const h=g.home!
  const send=(id:string)=>this.control(id,g)
  if(k==='KeyR')return send('leave')
  if(h.intro>0){
   if(['Escape','Enter','KeyE','Space','KeyF'].includes(k))return send('skip')
   return
  }
  if(k==='KeyP'||k==='KeyL')return send('snap')
  if(k==='KeyF'||k==='KeyH'||k==='KeyG')return send('map')
  if(k==='Escape')return send(h.walking?(h.steering?'use':'leave'):'back')
  if(k==='KeyV')return send('view')
  if(h.walking){
   if(k==='KeyC'||k==='KeyZ')return send('call')
   if(['KeyE','Space','Enter'].includes(k))return send('use')
   return
  }
  if(h.minigame)return
  if(h.page==='scope'){
   if(['Equal','NumpadAdd','KeyE','Enter'].includes(k))return send('plus')
   if(['Minus','NumpadSubtract','KeyQ'].includes(k))return send('minus')
   return
  }
  const index=arrows.indexOf(k)
  if(index>=0&&this.actions.length){
   const delta=(index<4?-1:1)*(h.page==='plan'&&(index%4)<2?7:1)
   h.focus=mod(h.focus+delta,this.actions.length)
   g.sound('click')
   this.focus(h)
   return
  }
  if(k==='Space'||k==='Enter'||k==='KeyE'){
   if(this.actions.length)return send(this.actions[h.focus]||this.actions[0])
   return send('back')
  }
 }
 private floorPlan(h:Flat){
  this.planSVG||=floorSvg()
  const a=h.area
  const body=this.planSVG+'<polyline id="hmPath" stroke="#fff7b8" stroke-width=".15" stroke-dasharray=".23 .19" fill="none"/></svg>'+
    places.map((p,i)=>'<button class="hmPin" style="left:'+place(p.x,p.z)+'" title="'+p.name+'" data-action="house-go'+i+'">'+(i+1)+'</button>').join('')+
    '<i class="hmMe" style="left:'+place(a.x,a.z)+'"></i><i id="hmPet"></i>'
  const tabs=places.map((q,i)=>btn('go'+i,'<b>'+pad(i+1)+'</b>'+q.name,'','hmSelect')).join('')
  return '<section class="hmFloor">'+head(h,'屋顶平面图','TOA PAYOH')+'<div class="hmLayout"><div><div class="hmChart">'+body+'</div>'+
    '<div class="hmLegend"><b>◆　你在这里</b><b>●　柑仔</b><span>北　↑</span></div>'+
    '<p>选一个地点，角色会自己走过去。按方向键随时接手。</p></div>'+
    '<nav>'+tabs+'</nav></div><footer><span>'+summary(h)+'</span>'+btn('back','收起','F')+btn('leave','下楼','R')+'</footer></section>'
 }

 private options(h:Flat){
  const page=h.page,a=h.home,g=h.g,profile=g.profile
  if(page==='plan'||page==='walk')return ''
  const option=(id:string,s:string,selected=false,desc='')=>btn(id,'<span>'+s+'</span>'+(desc?'<em>'+desc+'</em>':''),'','hmSelect'+(selected?' hmOn':''))
  const fixed=(id:string,label:string)=>btn(id,label,'','hmSelect hmOK')
  const card=(title:string,tag:string,copy:string,sub='')=>'<section class="hmSheet hm-'+page+'">'+head(h,title,tag)+sub+'<div class="hmBody">'+copy+'</div><footer>'+btn('back','返回','Esc')+btn('map','平面图','F')+'</footer></section>'
  if(page==='salon'){
   const f=furnishings[h.design],owns=a.keys.includes(h.design)
   if(h.asked)return card('添置家具','CHECKOUT',pill(f.name,price(f.cost))+pill('购买后余额',price(profile.money-f.cost))+note('买下后随时可以免费换回这套布置。')+fixed('design','确认购买'))
   return card('给家换装','INTERIOR',
    furnishings.map((q,i)=>option('see'+i,dots([q.paint,q.fabric,q.trim])+q.name,h.design===i,
     a.design===i?'使用中':a.keys.includes(i)?'已有':price(q.cost))).join('')+
    pill('钱包',price(profile.money))+fixed('design',owns?'使用这套布置':'购买　'+price(f.cost)),
    note('选一种配色先试试。预览期间不会扣款。'))
  }
  if(page==='wardrobe'){
   return card('衣柜','WARDROBE',
    profile.closet.map(i=>{
     const q=selection(i)
     return option('kit'+i,dots(q.swatch.slice(0,2))+q.name,h.displayKit===i,profile.kit===i?'穿着中':'试穿')
    }).join('')+fixed('wear','换上「'+selection(h.displayKit).name+'」')+note('从角色菜单的「衣装」页试穿其他配色。'))
  }
  if(page==='desk'){
   const images=profile.pictures.flatMap((src,i)=>src?[i]:[])
   const first=favourite(profile)
   return card('墙上的照片','PHOTO PRINT',
    images.length?
     option('print16','精选照片',a.frame<0,'自动')+
     images.map(i=>option('print'+i,'<img draggable="false" alt="" src="'+profile.pictures[i]+'">'+views[i].name,i===a.frame,i===first?'已挂上':'')).join(''):
     note('在城里寻找明信片取景点。拍出第一张明信片后，就能把它挂在客厅里了。')+pill('原画','新加坡 · 夕照'),
     pill('明信片',images.length+' / 16')+pill('南屏花砖',profile.ceramics.filter(a=>a.solved).length+' / 3')+note('加东雅苑修好的花砖，会自动装裱到餐区和卧室。'))
  }
  if(page==='cabinet'){
   const t=trophies(profile)
   return card('纪念柜','KEEPSAKES',t.map((q,i)=>'<div class="hmTrophy '+(q.earned?'hmEarned':'')+'"><b>'+(q.earned?'★':pad(i+1))+'</b><span><strong>'+q.name+'</strong>'+small(q.desc)+'</span></div>').join(''),pill('已陈列',t.filter(a=>a.earned).length+' / 9'))
  }
  if(page==='vinyl'){
   const lead=g.sleeve>=0&&g.t-g.playAt<8?g.sleeve:-1
   return card('唱片机','NOW PLAYING',stationsFM.map((v,i)=>!allowedBand(i,profile)?'':
    option('tune'+i,v.name+(i?'　'+v.freq:''),g.prefs.radio===i&&lead<0,i?v.tag:'')).join('')+
    pill('潮汐号唱片',profile.sleeves.length+' / 6')+
    profile.sleeves.map(i=>option('song'+i,sleeves[i].name,lead===i,lead===i?'播放中':'试听 8s')).join('')+
    (profile.sleeves.length?'':note('去潮汐号收集黑胶，带回来放给柑仔听。')))
  }
  if(page==='garden'){
   return card('天台菜圃','ROOFTOP FARM',plantings.map((v,i)=>{
    const plant=a.garden[i],left=readyIn(plant,i,profile.time),need=10+plant.time-profile.time
    const title=left<0?'播种':left===0?'收成　+'+price(v.pay):!plant.water&&need<=0?'浇水':'还有 '+left+' 秒'
    const hint=left<0?'种下后 '+v.seconds+' 秒成熟':left===0?'可以采摘了':!plant.water?(need>0?Math.ceil(need)+' 秒后可以浇水':'浇水可缩短等待时间'):'已经浇水'
    return option('seed'+i,'<b>'+v.name+'</b>'+small(hint),i===h.collection,title)
   }).join('')+pill('累计收成',produce(profile)+' 份')+pill('钱包',price(profile.money)),
   note('种子免费。过十秒可以浇一次水。出门开车时它们也在长。'))
  }
  if(page==='kitchen'){
   const wait=a.coffee<0?0:Math.max(0,Math.ceil(a.coffee+30-profile.time))
   return card('泡杯咖啡','KOPI',note('南洋咖啡加炼乳，免费续杯。喝下后回到街上，自由驾驶时额外回充氮气。')+
    pill('剩余时间',g.nourished>0?Math.ceil(g.nourished)+' 秒':'—')+fixed('kopi',wait?'再等 '+wait+' 秒':'冲一杯　·　240 秒'))
  }
  if(page==='cat'){
   return card('柑仔','GINGER',fixed('stroke',dist(h.area,h.cat)>1.53?'叫它过来':'摸摸头')+option('follow',a.friend?'让它自己逛':'让它跟着我',a.friend)+option('toy','去西侧菜园玩逗猫棒',false,'›'),
    pill('亲密度',a.pet+' / 99'))
  }
  if(page==='bed')return card('睡到几点','GOOD NIGHT',wake.map((v,i)=>option('hour'+i,v.name,h.hour===v.h,time(v.h))).join('')+
    note('换一换窗外的光。菜圃按实际游玩时间生长。'),pill('现在',time(g.hour)))
  return ''
 }

 private outer(h:Flat){
  if(h.intro>0)return '<section class="hmArrival">'+head(h,'灯还亮着','TOA PAYOH')+note('大巴窑　105 座　·　南窗工作室')+'</section><div class="hmBar">'+btn('skip','跳过','E')+'</div>'
  const bar='<div class="hmBar">'+btn('snap','拍照','P')+btn('view',h.view?'第三人称':'第一人称','V')+btn('map','平面图','F','hmGold')+btn('leave','下楼','R')+'</div>'
  if(h.page==='plan')return this.floorPlan(h)
  if(h.walking){
   const place=h.closest
   const label=h.target?'停止前往「'+h.target.name+'」':place?.name||'想去哪儿'
   return '<div class="hmName">'+icon+'<div>'+small('105　/　SOUTH WINDOW')+'<b>'+zone(h)+'</b><time></time></div></div>'+bar+
    '<div class="hmHelp">'+(this.showTouch?'拖动画面转动视角':'WASD 走动　·　拖动或 Q / T 转身')+'</div>'+
    '<div class="hmAction">'+btn('call','叫柑仔','C')+btn('use',label,'E','hmBig')+'</div>'+(this.showTouch?touch:'')
  }
  if(h.seated){
   return bar+'<div class="hmAction">'+wake.map((v,i)=>btn('hour'+i,v.name,'','hmSelect')).join('')+btn('back','起来','Esc','hmBig')+'</div>'
  }
  if(h.page==='scope'){
   return '<div class="hmScope"></div><div class="hmAim"></div><div class="hmBar">'+btn('snap','拍照','P')+btn('back','离开','Esc')+'</div>'+
   '<div class="hmAction">'+btn('minus','−','Q')+'<b class="hmFactor"></b>'+btn('plus','+','E')+'</div><div class="hmHelp">拖动视野　·　滚轮变焦</div>'
  }
  if(h.page==='toy'&&h.toy){
   const r=h.toy
   if(r.stage==='chase'){
    return '<div id="hmLure"></div><div class="hmTimer"></div><div class="hmBar">'+btn('back','结束','Esc')+'</div><div class="hmHint"></div>'
   }

   return '<section class="hmSheet hmToy">'+head(h,r.done?r.won?'满载而归':'时间到':'逗猫棒','CATCH OF THE DAY')+
    (r.done?pill('捉到小鱼',r.index+' / 10')+pill('成绩',r.score+' 分')+(r.award?pill('获得','+'+price(r.award)):''):
    note('按住拖动小红点，或用 WASD 移动它。把红点停在鱼身上，等柑仔扑过来。36 秒内捉到 10 条小鱼。')+pill('首次全收集','+S$ 480'))+
    pill('最佳',h.home.toyBest+' 分')+btn('play',r.done?'再来一次':'开始','空格','hmOK hmSelect')+
    '<footer>'+btn('back','收起','Esc')+btn('map','平面图','F')+'</footer></section>'
  }
  return this.options(h)+'<div class="hmStill">'+btn('snap','拍照','P')+'</div>'
 }
 private focus(h:Flat,force=false){
  if(!force&&this.active===h.focus)return
  this.active=h.focus
  this.root.querySelectorAll<HTMLElement>('.hmSelect').forEach((q,i)=>{
   q.classList.toggle('hmFocus',h.focus===i)
   if(h.focus===i&&!force)q.scrollIntoView({block:'nearest'})
  })
  if(h.page==='plan'){
   const target=places[h.focus],a=h.area
   if(target){
    const line=[a,...pathTo(a,target)]
    this.root.querySelector('#hmPath')?.setAttribute('points',line.map(q=>q.x+','+q.z).join(' '))
    this.root.querySelectorAll('.hmPin').forEach((q,i)=>q.classList.toggle('hmPinLit',i===h.focus))
   }
  }
 }

 private capture(h:Flat,c:Projector){
  h.shot=false
  try{
   const canvas=c.display.canvas
   const a=document.createElement('a')
   a.href=canvas.toDataURL('image/png')
   a.download='Equator-Run-BLK105-'+Date.now()+'.png'
   a.click();h.say('已拍下南窗工作室。');h.g.sound('snap')
  }catch{h.say('照片未保存，请检查浏览器下载权限。')}
 }
 draw(g:Game,c:City,dt:number,touch:boolean){
  const light=g.state
  light.rain*=inside(g.home!.area)?.068:1
  c.draw(g.p,g.traffic,g.parked,light,dt,false,true,g)
  this.present(g,c,touch)
 }
 present(g:HomeHost,c:Projector,touch:boolean){
  const h=g.home!,box=this.root
  if(h!==this.target||touch!==this.showTouch){this.marker='';this.target=h;this.showTouch=touch}
  box.hidden=false;this.city=c
  if(h.shot)this.capture(h,c)
  const a=h.page,r=h.toy
  const content=h.intro>0?'entry':h.walking?[h.closest?.id,h.target?.id,zone(h)].join('/'):a==='garden'||a==='kitchen'||a==='bed'?Math.floor(g.profile.time):a==='cat'?dist(h.area,h.cat)<1.53:a==='vinyl'?g.sleeve>=0&&g.t-g.playAt<8:r?.stage
  const id=[a,h.view,content,h.signal].join('-')
  if(id!==this.marker){
   const old=box.querySelector('.hmSheet')?.scrollTop||0,scroll=box.querySelector('.hmBody')?.scrollTop||0
   box.className='hm-'+a+(h.intro>0?' hmIntro':'')+(touch?' hmTouch':'')
   box.innerHTML=this.outer(h)+'<div class="hmNotice" hidden></div><div class="hmFade"></div>'
   this.marker=id
   this.actions=Array.from(box.querySelectorAll<HTMLButtonElement>('.hmSelect')).map(b=>b.dataset.action!.slice(6))
   if(h.focus>=this.actions.length||h.focus<0)h.focus=0
   this.focus(h,true)
   const q=box.querySelector('.hmSheet'),v=box.querySelector('.hmBody')
   if(q)q.scrollTop=old
   if(v)v.scrollTop=scroll
  }
  const label=(selector:string,x:string)=>{
   const el=box.querySelector(selector)
   if(el&&el.textContent!==x)el.textContent=x
  }
  const n=box.querySelector<HTMLElement>('.hmNotice')!
  n.hidden=h.timeLeft<=0
  if(!n.hidden&&n.textContent!==h.message)n.textContent=h.message
  if(h.intro>0)return
  if(h.walking)label('time',time(g.hour))
  if(a==='plan'){
   const m=box.querySelector<HTMLElement>('#hmPet')!
   m.style.cssText='left:'+place(h.cat.x,h.cat.z)
  }
  if(a==='scope')label('.hmFactor',h.zoom.toFixed(1)+' ×')
  if(r?.stage==='chase'){
   label('.hmTimer',r.left.toFixed(1)+' s　·　'+r.index+' / 10')
   label('.hmHint',r.hold>0?'捉到了！':r.jump>0?'扑！':dist(r.lure,r.now)<.531?'保持住，等柑仔扑过来':'拖动红点到鱼身上　/　WASD')
  }
  const fade=box.querySelector<HTMLElement>('.hmFade')!
  if(h.clockTime>0||this.stamp>0)fade.style.opacity=String(h.clockTime**3)
  this.stamp=h.clockTime
 }
}

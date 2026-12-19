import {cash,el,html} from './hud'
import {icon,key} from './icons'
import {clamp,lerp,mod,pad,sin,cos} from './math'
import {collection} from './wardrobe'
import type {Game} from './game'
import type {City} from './scene'

const poses=['随性','侧身','招手','听歌']
const keys:Record<string,string>={
 KeyW:'prev',KeyS:'next',ArrowUp:'prev',ArrowDown:'next',Space:'pose',KeyJ:'pose',KeyV:'zoom',KeyP:'capture',
 Escape:'back',KeyI:'back',Enter:'wear'
}
function button(a:string,t:string,style='',disabled=false){
 return '<button data-action="outfit-'+a+'" class="'+style+'"'+(disabled?' disabled':'')+'>'+t+'</button>'
}
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0')
export class Fitting{
 private age=0
 private spin=0
 private focus=0
 private lift=0
 private target=0
 private feedback=0
 open(g:Game){
  this.age=this.spin=this.target=this.focus=this.feedback=this.lift=0
  this.show(g)
 }
 private show(g:Game){
  const f=g.fitting!,p=g.profile,kit=f.kit,c=collection[kit]
  const owned=p.closet.includes(kit),wearing=p.kit===kit,short=!owned&&p.money<c.price
  const confirm=wearing?'已穿着':owned?'换上这套':short?'还差 '+cash(c.price-p.money):'购买并穿上　'+cash(c.price)
  html('outfit',
   '<div class="lookMark"><b>SELA</b><small>潮 线 洋 服　 /　 O R C H A R D</small></div>'+
   '<section class="lookRack"><header><h3>试衣间 <small>　'+p.closet.length+' / '+collection.length+'</small></h3><strong>'+cash(p.money)+'</strong>'+button('back',icon('close',19)+'<span>离开</span>','lookExit')+'</header>'+
   '<div class="lookRail">'+collection.map((item,i)=>{
    const s=item.swatch,badge=i===p.kit?'穿着中':p.closet.includes(i)?'衣柜':cash(item.price)
    const swatch='<i style="background:linear-gradient(116deg,'+hex(s[0])+' 44%,'+hex(s[1])+' 45% 69%,'+hex(s[2])+' 70%)"></i>'
    return button(String(i),swatch+'<span>'+item.name+'</span><small>'+badge+'</small>','lookRow'+(kit===i?' chosen':'')+(i===p.kit?' worn':''))
   }).join('')+'</div>'+
   '<div class="lookInfo"><small>Nº '+pad(kit+1)+'　/　'+c.en.toUpperCase()+'</small><h2>'+c.name+'</h2><p>'+c.notes+'</p></div>'+
   button('wear',icon(wearing?'check':'next',18)+confirm,'lookWear',short||wearing)+'</section>'+
   '<div class="lookTools">'+button('pose',key('Space')+'姿势 · '+poses[f.pose])+button('zoom',key('V')+(this.target>.48?'全身':'特写'))+button('capture',icon('camera',18)+key('P')+'保存海报')+'</div>'+
   '<div class="lookHint">拖动转身　 /　 W S 切换　 /　 Enter 确认　 /　 Esc 离开</div>'+
   '<output id="lookMessage" aria-live="polite" hidden></output>')
  el('outfit').querySelector('.chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 private info(s:string){
  this.feedback=1.82
  const a=el('lookMessage')
  a.textContent=s;a.hidden=false
 }
 zoom(delta:number){
  this.target=clamp(this.target-delta*.00185)
  const b=el('outfit').querySelector('[data-action="outfit-zoom"]')
  if(b)b.innerHTML=key('V')+(this.target>.48?'全身':'特写')
 }
 drag(x:number,y:number){
  this.spin+=x*.011
  this.lift=clamp(this.lift+y*.00124,-.21,.21)
 }
 input(k:string){
  if(/^(Digit|Numpad)[1-8]$/.test(k))return String(Number(k.at(-1))-1)
  return keys[k]
 }
 action(a:string,g:Game,c:City){
  const f=g.fitting
  if(!f)return
  if(a==='wear'){
   if(f.kit===g.profile.kit)return
   if(!g.wear()){this.info('余额不足，可以继续试穿');return}
   this.show(g);this.info('已穿上 · '+collection[f.kit].name)
   return
  }
  if(a==='capture'){
   this.capture(c,g)
   this.info('海报已生成　·　1080 × 1350')
   g.sound('stamp')
   return
  }
  if(a==='pose')f.pose=(f.pose+1)%poses.length
  else if(a==='zoom'){this.target=this.target>.48?0:1;this.lift=0}
  else if(a==='next'||a==='prev')f.kit=mod(f.kit+(a==='next'?1:-1),collection.length)
  else if(/^\d$/.test(a)&&collection[+a])f.kit=+a
  else return
  this.show(g)
 }
 draw(g:Game,c:City,dt:number,turn=0,print=false){
  if(!g.fitting)return
  this.age+=dt
  if(this.feedback>0&&(this.feedback-=dt)<=0)el('lookMessage').hidden=true
  this.spin+=turn*dt*2.38
  this.focus=lerp(this.focus,this.target,1-Math.exp(-dt*9))
  const t=this.focus,lens=c.display.camera,p=g.p
  const narrow=!print&&innerWidth<innerHeight
  const wide=!print&&!narrow&&innerWidth<1.46*innerHeight
  const angle=.265+.004*cos(this.age*.92),dist=lerp(3.57,1.83,t)
  const h=lerp(.881,1.328,t)+this.lift*(.12+.83*t)
  const up=narrow?lerp(-.302,-.101,t):print?lerp(-.062,-.013,t):0
  const side=wide?-.212:print?0:narrow?0:-.061
  p.yaw=this.spin
  lens.clearViewOffset()
  lens.position.set(p.x+sin(angle)*dist,p.y+h+.106,p.z-cos(angle)*dist)
  lens.lookAt(p.x+side,p.y+h+up,p.z)
  lens.fov=(narrow?48.4:print?35.7:34.65)-t*(narrow?6.2:4.4)
  lens.updateProjectionMatrix();lens.updateMatrixWorld()
  const state={...g.state,hour:18.855,wet:.218,rain:0,flash:0,time:g.t+this.age,damage:0,boost:0,braking:0}
  c.draw(p,g.traffic,g.parked,state,dt,false,true,g)
 }
 private capture(c:City,g:Game){
  // Render in the print aspect so the entire outfit survives both a narrow
  // phone and an ultrawide display. The preview controls are HTML only.
  const f=g.fitting!,q=collection[f.kit],d=c.display
  const paper=document.createElement('canvas')
  paper.width=1080;paper.height=1350
  const x=paper.getContext('2d')!
  try{
   d.resize(d.quality,d.scale,[1080,1350])
   this.draw(g,c,0,0,true)
   x.drawImage(d.canvas,0,0)
  }finally{
   d.resize();this.draw(g,c,0)
  }
  const grad=x.createLinearGradient(0,0,0,1350)
  grad.addColorStop(0,'#031e20db');grad.addColorStop(.25,'#031e2000')
  grad.addColorStop(.74,'#031e2000');grad.addColorStop(1,'#031e20ea')
  x.fillStyle=grad;x.fillRect(0,0,1080,1350)
  x.strokeStyle='#fcdc9d';x.lineWidth=2;x.strokeRect(30,30,1020,1290)
  x.fillStyle='#ffebc4';x.font='76px Georgia, serif';x.fillText('S E L A',66,129)
  x.font='600 20px Space, sans-serif';x.fillText('O R C H A R D   /   S I N G A P O R E',70,169)
  x.textAlign='right';x.font='italic 68px Georgia, serif';x.fillText('Nº '+pad(f.kit+1),1006,128)
  x.textAlign='left';x.font='600 28px Space, sans-serif';x.fillText('潮 线 洋 服     /     '+q.name,69,1204)
  x.font='italic 60px Georgia, serif';x.fillText(q.en,65,1270)
  x.textAlign='right';x.font='600 22px Space,sans-serif';x.fillText('EQUATOR RUN',1006,1265)
  for(let i=0;i<3;i++){x.fillStyle=hex(q.swatch[i]);x.fillRect(882+i*43,1182,39,39)}
  const a=document.createElement('a')
  a.download='SELA-'+pad(f.kit+1)+'-'+q.en.replaceAll(' ','-')+'.png'
  a.href=paper.toDataURL('image/png');a.click()
 }
}

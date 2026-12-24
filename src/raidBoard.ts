import * as T from 'three'
import {abs,clamp,cos,dist,fmtTime,heading,max,meters,min,pad,round,sin,wrap} from './math'
import type {OnDeck as Game} from './deckBoard'
import type {Step} from './deckRoute'
type City={tide?:{course:Step[]}|null;display:{camera:T.PerspectiveCamera};cam:{yaw:number;walkView:number}}
import type {TideRaid} from './tide'
import type {Motor as Driver} from './motion'
import type {Vec} from './wardens'
import {chargeTime,aimTime} from './wardens'
import {stepMarks,stepKeys,footwork,cues} from './backbeat'
import {passages} from './undertow'
import {routeLength} from './deckRoute'
import {roomName} from './liner'
import {overview} from './deckBoard'

const find=<E extends HTMLElement=HTMLElement>(n:string)=>document.getElementById(n) as E
const txt=(n:string,s:string)=>{const e=find(n);if(e.textContent!==s)e.textContent=s}
const show=(n:string,b:boolean)=>{const e=find(n);if(e.hidden===b)e.hidden=!b}
const percent=(v:number)=>Math.round(v*1000)*.1+'%'
const pale='#fff2d8',sun='#ffce7c',sea='#68ffda',red='#ff704f'
const tap=(key:string,label:string,name='',id='')=>'<button type="button" data-key="'+key+'" class="'+name+'"'+(id?' id="'+id+'"':'')+'>'+label+'</button>'
const kbd=(n:string)=>'<kbd>'+n+'</kbd>'
const arrows=stepKeys.map((k,i)=>tap('Key'+k,'<strong>'+stepMarks[i]+'</strong>'+kbd(k),'rBeatButton')).join('')
const discs=(n:number)=>Array.from({length:n},()=>'<i></i>').join('')
const chapterNames=['潜入','制空','取证','脱身','撤离']
const padTouch=(r:TideRaid)=>{
 const drive=r.phase==='chase',air=drive&&r.route
 const n=drive?tap('KeyK','诱饵','big')+(air?tap('Space','上升')+tap('KeyX','下降'):tap('Space','刹车')):
 r.phase==='fight'?tap('KeyJ','连发','big')+tap('KeyK','盾')+tap('KeyX','蹲')+tap('Space','跳'):
 tap('KeyE','互动','big')+tap('KeyX','蹲')+tap('Space','跳')
 return '<div class="raidPad">'+stepKeys.map((k,i)=>tap('Key'+k,stepMarks[i])).join('')+'</div><div class="raidTools">'+n+
 tap('ShiftLeft',drive?'加速':'冲刺')+tap('KeyV','视角')+'</div>'
}
const card=(j:number,n:number)=>{
 const a=passages[j]
 return tap('Digit'+n,'<div class="rPicture e'+j+'"><b>0'+n+'</b></div><div class="rDecision"><small>'+a[2]+'</small><h2>'+a[0]+
 '</h2><p>'+a[1]+'</p><strong>'+kbd(String(n))+'　选这条路线　↗</strong></div>','rCard','raidOpt'+n)
}
const view=(r:TideRaid,phone:boolean)=>{
 const phase=r.phase
 if(r.movie)return '<div class="rFilm"></div><div class="rReel"><small id="rScene"></small><div id="rLine"></div></div>'+
   tap('KeyE','跳过 '+kbd('E'),'rSkip')+'<div id="rTimecode"></div>'
 if(r.card){
  const i=phase==='choice'?2:0
  return '<section class="rOptions"><header><small>01° N　 /　 UNDERTOW　　 '+(i?'02　·　EXIT':'01　·　ENTRY')+'</small><h1>'+(i?'选择撤离路线':'潮汐行动')+'</h1>'+
   '<div>'+(i?'登船桥封锁。把唱片送出去，电台在等。':'赶在午夜拍卖前，替沈雁取回母盘。')+'</div></header><article>'+card(i,1)+card(i+1,2)+'</article></section>'
 }
 if(phase==='down'){
  const air=r.failure==='chase'
  return '<section class="rFail"><small>UNDERTOW　　　/　　　SIGNAL LOST</small><h2>'+r.broken+'</h2><p>'+(air?'U 让副驾驶辅助转向，锁定提示变红时按 K 放诱饵。':'按住 J 释放脉冲，A D 横移，来弹飞近时按 K 反弹。')+'</p>'+
   tap('KeyE',kbd('E')+' 返回检查点　+4 秒')+tap('Tab','打开派单页')+'</section>'
 }
 if(phase==='groove')return '<div class="rStage"><small>01　 /　 GLASSHOUSE　　120 BPM</small><h2>领舞暗号</h2><p>音符抵达金线时，按下对应的方向键。</p></div>'+
  '<div id="rCount"></div><div class="rSong"><div id="rJudge"></div><div id="rTrack"><i></i><div>'+
   Array.from({length:cues.length},(_,i)=>'<b id="cue'+i+'">'+stepMarks[stepKeys.indexOf(footwork[i])]+'<small>'+footwork[i]+'</small></b>').join('')+
   '</div></div><div id="rBeatControls">'+arrows+'</div></div>'
 if(phase==='tune')return '<div class="rStage"><small>01　 /　 CHART ROOM</small><h2>声纹校准</h2><p>白针扫过金色弧线时按 E。每圈反向。</p></div>'+
  '<section class="rTune"><div id="rDial"><i></i><b id="rNeedle"></b><div><small>FREQUENCY</small><strong id="rBand"></strong><div id="rDots">'+discs(3)+'</div></div></div>'+
  tap('KeyE',kbd('E')+' 锁定声纹','rLock','rLock')+'<p id="rTone"></p></section>'
 const battle=phase==='fight',boat=phase==='chase'
 const top='<div class="rTarget"><small>潮汐行动　 /　 0'+(r.progress+1)+'　'+chapterNames[r.progress]+'</small>'+
  '<strong id="rObjective"></strong><div id="rDetails"></div></div><div class="rClock"><strong id="rClock"></strong><small id="rRight"></small></div>'
 const status=battle||boat?'<div class="rMeters"><div><b id="rBody"></b><span id="rBodyNum"></span></div><article><i id="rLife"></i></article>'+
  '<div id="rMag">'+discs(8)+'</div><div><b id="rShield"></b><span id="rShieldNum"></span></div><article><i id="rReady"></i></article></div>':''
 const hot=battle?'<div class="rTips">'+kbd('J')+' 按住连发　'+kbd('K')+' 反弹　'+kbd('Q')+' 换目标　'+kbd('X')+' 掩体　'+kbd('V')+' 视角</div>':
  boat?'<div class="rTips">'+r.chase!.controls+'　·　K 诱饵　·　Shift 加速</div>':
  '<div class="rGuide">'+tap('KeyT',kbd('T')+' 甲板图','rChart')+tap('KeyU','','','rPilot')+'</div>'
 return '<canvas id="rScope"></canvas>'+top+status+hot+
  '<div class="rPrompt">'+tap('KeyE','','rAction','rAction')+'<span id="rVoice"></span></div>'+
  (boat?tap('KeyU','','rAuto','rAuto'):'')+
  (battle||boat?'<div id="rWarning"></div>':'')+
  '<div class="rPause">'+tap('Escape','Ⅱ','rHold')+tap('KeyR',kbd('R')+' 复位','rBack')+'</div>'+
  (phone?padTouch(r):'')
}
type Blip={x:number;y:number;r:number;id:number}
const toPixels=(x:number)=>x.toFixed(2)+'px'
export class RaidBoard{
 private root=find('raid')
 private previous=''
 private vec=new T.Vector3()
 private blips:Blip[]=[]
 private last?:TideRaid
 open=false
 hide(){
  if(this.root.hidden)return
  this.root.hidden=true;this.previous='';this.open=false
  this.root.replaceChildren();this.blips.length=0;this.last=undefined
 }
 pick(e:PointerEvent){
  if(this.root.hidden||this.last?.phase!=='fight')return
  const x=document.pointerLockElement?innerWidth/2:e.clientX,y=document.pointerLockElement?innerHeight/2:e.clientY
  const nearby=this.blips.map(b=>({d:Math.hypot(x-b.x,y-b.y)/b.r,id:b.id})).sort((a,b)=>a.d-b.d)[0]
  const a=this.last.fight!
  if(e.button===2)a.parry()
  else if(nearby&&nearby.d<1.17)a.press(nearby.id)
  else if(e.pointerType==='mouse')a.press()
 }
 key(k:string,g:Game,city:City){
  if(!g.tide)return false
  const goal=g.tide.goal
  if((k==='KeyT'||this.open&&k==='Escape')&&goal){
   this.open=!this.open
   if(this.open){
    if(document.pointerLockElement)document.exitPointerLock()
    const route=city.tide?.course||[]
    this.root.innerHTML='<div class="rChartView"><section><header><div><small>行动路线　　/　　TIDELINE</small><h2>'+goal.deck+' 层　'+goal.title+'</h2></div>'+tap('KeyT','返回 '+kbd('T'))+'</header>'+
     '<canvas width="1420" height="990" id="rDeckMap"></canvas><p>▲ 你在 '+roomName(g.p)+'　 ·　 ★ 行动地点　 ·　 约 '+meters(routeLength(route))+'</p></section></div>'
    overview(find<HTMLCanvasElement>('rDeckMap'),g,route,-1)
    this.previous=''
   }
   return true
  }
  if(this.open)return true
  return false
 }
 private scope(r:TideRaid,p:Driver,city:City){
  const canvas=find<HTMLCanvasElement>('rScope')
  const ctx=canvas.getContext('2d')!,w=innerWidth,h=innerHeight,scale=min(devicePixelRatio||1,1.75)
  if(canvas.width!==round(w*scale)||canvas.height!==round(h*scale)){
   canvas.width=round(w*scale);canvas.height=round(h*scale)
  }
  const small=w<680||h<480
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h)
  const camera=city.display.camera,vec=this.vec
  const project=(q:Vec)=>{
   vec.set(q.x,q.y,q.z).project(camera)
   return {x:w*.5*(1+vec.x),y:h*.5*(1-vec.y),front:vec.z>-1&&vec.z<1}
  }
  const cut=(x:number,y:number,s:string,f:string,col:string)=>{
   ctx.font=f;ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.strokeStyle='#05131dec';ctx.lineWidth=4;ctx.lineJoin='round'
   ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y)
  }
  this.blips.length=0
  if(r.phase==='fight'){
   const b=r.fight!
   for(const q of b.units){
    const {x,y,front}=project(q)
    if(!front||x<0||x>w||y<0||y>h||!q.hp)continue
    const z=clamp(1.32*h/(Math.tan(camera.fov*Math.PI/360)*2*max(2,Math.hypot(camera.position.x-q.x,camera.position.y-q.y,camera.position.z-q.z))),small?19:26,77)
    const color=q.stunned?sea:q.cool<aimTime?red:q.boss?sun:pale
    this.blips.push({x,y,r:max(z,27),id:q.id})
    const side=z*(q.boss?1.231:1)
    const y1=y-side*.827-6
    ctx.lineWidth=2;ctx.fillStyle='#091c26d9';ctx.fillRect(x-side*.76-2,y1-7,side*1.52+4,8)
    ctx.fillStyle=q.stunned?sea:q.boss?sun:red;ctx.fillRect(x-side*.76,y1-5,side*1.52*q.hp/q.max,4)
    if(q.hp<q.max&&q.hp>0)ctx.fillRect(x-side*.76+side*1.52*q.hp/q.max,y1-5,1,4)
    if(b.target===q.id){
     ctx.save();ctx.translate(x,y)
     ctx.strokeStyle=b.blocked?red:sea
     ctx.shadowColor='#061828';ctx.shadowBlur=2
     const u=side+.036*side*sin(r.age*7)-b.kick*4
     ctx.beginPath()
     for(const sign of [-1,1])for(const d of [-1,1]){
      ctx.moveTo(sign*u*.754,d*u*.639);ctx.lineTo(sign*u,d*u*.639);ctx.lineTo(sign*u,d*u*.43)
     }
     ctx.stroke();ctx.restore()
    }
    const info=q.stunned?'瘫痪':q.boss&&b.protected?'护航中':q.cool<chargeTime?(q.cool<aimTime?'锁定':'蓄能'):''
    if(info)cut(x,y1-17,info,'800 '+(small?10:13)+'px "Microsoft YaHei"',color)
   }
   if(b.shield>0&&city.cam.walkView===2){
    ctx.strokeStyle=sea;ctx.lineWidth=8;ctx.strokeRect(2,2,w-4,h-4)
   }
   return
  }
  const u=r.chase?.target
  const goal=r.goal
  if(!u&&!goal)return
  if(goal&&r.near(p))return
  const q=u||goal!.p
  const {x,y,front}=project({...q,y:q.y+(u?u.r*.68:2.564)})
  const margin=small?32:59
  if(front&&x>=margin&&x<w-margin&&y>=margin&&y<h-margin){
   if(u){
    const d=dist(p,u)
    const s=d<20?'':meters(d)
    if(s)cut(x,y,s,'800 '+(small?17:23)+'px "Barlow Condensed"',sun)
   }
   return
  }
  const angle=wrap(heading(camera.position,q)-city.cam.yaw)
  const direction=front||abs(angle)<1.48?Math.atan2(y-h*.5,x-w*.5):angle<0?Math.PI:0
  const rx=.46*w-margin*.5,ry=.33*h-margin*.5
  const x1=w*.5+cos(direction)*rx,y1=h*.5+sin(direction)*ry
  ctx.save();ctx.translate(x1,y1);ctx.rotate(direction);ctx.fillStyle=sun;ctx.shadowColor='#061828';ctx.shadowBlur=6
  ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-9,10);ctx.lineTo(-4,0);ctx.lineTo(-9,-10);ctx.closePath();ctx.fill();ctx.restore()
  cut(x1,y1+22,meters(dist(p,q)),'800 14px "Barlow Condensed"',pale)
 }
 private music(a:TideRaid){
  const d=a.dance!,hit=d.judgement,last=d.history
  txt('rCount',d.hits+' / 12　·　'+(d.passed?'回声已激活':'目标 8 步'))
  const judge=find('rJudge'),bar=find('rTrack')
  judge.style.color=hit==='miss'||hit==='wrong'?red:hit==='perfect'?sea:sun
  txt('rJudge',d.t-d.last<.47?({perfect:'完美',good:'合拍',early:'再等一拍',wrong:'反了',miss:'漏拍'}[hit])+(d.combo>1?'  ×'+d.combo:''):d.t<-.59?'准备　'+Math.ceil(-d.t):d.t>11.52?(d.passed?'领舞成功':'跟上沈雁'):'')
  const w=bar.clientWidth,beat=clamp(w*.286,79,196)
  for(let i=0;i<cues.length;i++){
   const b=find('cue'+i),u=cues[i]-d.t
   b.style.transform='translate3d('+toPixels(beat*u)+',-50%,0)'
   b.className=last[i]?(['perfect','good'].includes(last[i])?'right':'miss'):i===d.index?'next':''
   b.hidden=u<-.66||u>3.7
  }
  bar.classList.toggle('hit',abs(d.lead)<d.margin)
 }
 private tuner(a:TideRaid){
  const d=a.dial!,c=find('rDial'),b=find('rLock')
  const degrees=180/Math.PI
  c.style.setProperty('--rSector',(d.margin*2*degrees)+'deg')
  c.style.setProperty('--rFrom',(d.target-d.margin)*degrees+'deg')
  find('rNeedle').style.transform='rotate('+d.angle*degrees+'deg)'
  c.classList.toggle('tuned',d.caught)
  b.classList.toggle('hot',d.caught)
  txt('rBand',d.stage===3?'OK':pad(d.stage+1))
  ;[...find('rDots').children].forEach((e,i)=>e.classList.toggle('lit',i<d.stage))
  txt('rTone',d.stage===3?'频段接通':d.flash<0?'偏离声纹　·　再试一次':d.flash>0?'已捕获　·　准备反向':d.caught?'现在按 E':d.stage===1?'逆时针':'顺时针')
 }
 update(g:Game,city:City,touch:boolean){
  const r=g.tide,p=g.p
  if(!r){this.hide();return}
  if(this.open&&this.last===r)return
  const key=r.phase+'_'+touch+'_'+r.route
  if(this.previous!==key||this.last!==r){
   const panel=this.root
   panel.innerHTML=view(r,touch)
   panel.className='raidPhase '+r.phase+(touch?' withTouch':'')
   panel.dataset.phase=r.phase
   panel.hidden=false;this.previous=key;this.last=r
   this.blips.length=0;this.open=false
   if(r.locksCamera&&document.pointerLockElement)document.exitPointerLock()
   const canvas=document.getElementById('view')??find('city')
   canvas.style.cursor=r.phase==='fight'?'crosshair':r.locksCamera?'default':'grab'
  }
  if(r.movie){
   const [from,to,who,s]=r.subtitle
   txt('rScene',who);txt('rLine',s)
   find('rLine').style.opacity=String(clamp((r.age-from)*5)*clamp((to-r.age)*6))
   txt('rTimecode',r.phase==='prologue'?'TIDELINE　　　23:47':r.phase==='needle'?'WAX MASTER　　　23:59':'ON AIR　　　00:01')
   return
  }
  if(r.card){
   for(let i=0;i<2;i++)find('raidOpt'+(i+1)).classList.toggle('selected',r.focus===i)
   return
  }
  if(r.phase==='groove'){this.music(r);return}
  if(r.phase==='tune'){this.tuner(r);return}
  if(r.stopped)return
  this.scope(r,p,city)
  const q=r.goal,b=r.fight,c=r.chase,near=r.near(p)
  const combat=r.phase==='fight'
  let caption=r.until>0?r.voice:'',prompt=near?q!.action:''
  let clock=fmtTime(r.time),sub=roomName(p)
  if(q){
   const path=city.tide?.course||[]
   const distance=path.length?routeLength(path):dist(p,q.p)
   txt('rObjective',q.title)
   txt('rDetails',q.deck+' 层　·　'+(near?'已抵达':meters(distance))+(r.phase==='wire'?'　·　'+(p.crouch?'已蹲下':touch?'点「蹲」':'按 X 蹲下'):''))
   const auto=r.pilot.active,pilot=find('rPilot')
   pilot.hidden=r.phase==='wire'||near&&!auto
   const content=kbd('U')+(auto?' 取消领航':' 领航')
   if(pilot.innerHTML!==content)pilot.innerHTML=content
   pilot.classList.toggle('going',auto)
   if(!caption&&!near)caption=r.phrase
   if(near&&!auto)caption=''
  }else if(combat||c){
   const m=combat?b!.hp:p.durability
   const ready=combat?b!.cool:c!.cool
   const hot=combat?b!.shield>0:c!.flare>0
   const warning=find('rWarning'),bar=find('rLife')
   let alert='',danger=false
   txt('rBody',combat?'阵列强度':'载具耐久')
   txt('rBodyNum',String(Math.ceil(m)))
   bar.style.width=percent(m*.01)
   bar.style.backgroundColor=m<34?red:sea
   txt('rShield',(touch?'':'K　')+(combat?'相位盾':'热诱饵'))
   txt('rShieldNum',hot?'生效中':ready>0?ready.toFixed(1)+' s':'就绪')
   find('rReady').style.width=percent(clamp(1-ready/(combat?b!.recharge:3.63)))
   if(combat&&b){
    txt('rObjective','拦截护航机　'+b.kills+' / 9')
    txt('rDetails','波次 0'+b.wave+' / 03　·　反弹 '+b.parries+' 次')
    sub=b.charge>0?'脉冲充能 '+b.charge.toFixed(1):'脉冲 '+b.magazine+' / '+b.pulse
    ;[...find('rMag').children].forEach((e,i)=>{(e as HTMLElement).hidden=i>=b.pulse;e.classList.toggle('lit',i<b.magazine)})
    if(b.banner>0)caption=b.toast
    else if(!caption&&b.t<6)caption='瞄准机身点击，或按住 J 连发。'
    else if(!caption&&b.protected)caption='先打两侧护航机　·　解除领机护盾'
    if(b.nearBolt<.55&&!hot){alert=ready>0?'横移躲避':'K　反弹来弹';danger=true}
    else if(b.charge>0)alert='散热中'
   }else if(c){
    show('rMag',false)
    const target=c.target,delta=target?target.y-p.y:0
    txt('rObjective',(c.air?'越城':'破浪')+'　'+min(c.i+1,c.gates.length)+' / '+c.gates.length)
    txt('rDetails',(target?meters(dist(p,target)):'抵达')+'　·　'+(c.air?(abs(delta)<16?'高度合适':(delta>0?'升高 ':'下降 ')+meters(abs(delta))):'拦截 '+c.evaded+' 次'))
    txt('rAuto',(touch?'':'U　')+'副驾驶　'+(c.coPilot?'开':'关'))
    find('rAuto').classList.toggle('going',c.coPilot)
    clock=pad(p.kmh)+' km/h'
    sub=(c.air?'高度 '+round(p.y)+' m　':'')+fmtTime(c.countdown)
    if(c.banner>0)caption=c.detail
    else if(!caption&&c.t<9)caption=c.coPilot?'按住 W　·　留意追踪机':'U 辅助转向与高度　·　W 前进'
    if(c.lock&&!hot&&!ready){alert=c.window?'现在按 K　·　诱饵':'追踪机锁定';danger=c.window}
   }
   if(touch&&alert)alert=alert.replace('现在按 K　·　诱饵','按诱饵').replace('K　反弹来弹','按盾反弹')
   warning.hidden=!alert
   warning.classList.toggle('fire',danger)
   txt('rWarning',alert)
  }
  txt('rClock',clock);txt('rRight',sub)
  if(touch&&caption)caption=caption.replace('瞄准机身点击，或按住 J 连发。','点机身，或按住「连发」')
   .replace('X 蹲下　·　按住 W 穿过红光','点「蹲」　·　按住 ↑ 穿过红光')
   .replace('Shift 加快　·　WASD 接手','按住冲刺加快　·　方向键接手')
   .replace('U 领航　·　T 甲板图','点领航带路　·　甲板图看路线')
   .replace('U 辅助转向与高度　·　W 前进','点副驾驶辅助　·　↑ 前进')
   .replace('按住 W','按住 ↑').replace('Shift 加速','点加速')
   .replace('按 K','点诱饵')
  const button=find('rAction')
  button.hidden=!prompt;const line=kbd('E')+prompt
  if(button.innerHTML!==line)button.innerHTML=line
  show('rVoice',!!caption)
  txt('rVoice',caption)
 }
}

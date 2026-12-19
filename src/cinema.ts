import {Game} from './game'
import {el,show} from './hud'
import {icon,key} from './icons'
import {clamp,dist,fmtTime,max,min,mod,pad,round} from './math'
import {cars,paint} from './vehicles'
import {challengeCode,inbox,Lap,maxCode,raceURL,readLap,renameLap,signature,signedTime} from './timecard'
import {studioRuns} from './studioLaps'
import {lens,projectLap,reelCamera} from './reelCamera'
import type {City} from './scene'
import type {Race} from './content'

const keys:Record<string,string>={
 KeyV:'camera',KeyH:'hide',KeyP:'save',KeyR:'reset',KeyC:'share',KeyT:'library',KeyX:'rate',
 ArrowLeft:'prev',ArrowRight:'next',Space:'pause',Escape:'back',Enter:'race'
}
const rates=[1,2,.25,.5]
function button(id:string,title:string,css='',a11y=''){
 return '<button type="button" class="'+css+'" data-action="film-'+id+'"'+(a11y?' aria-label="'+a11y+'" title="'+a11y+'"':'')+'>'+title+'</button>'
}
export function challengeFrom(value:string,routes:Race[]){
 const data=challengeCode(value)
 return readLap(/^studio[0-2]$/.test(data)?studioRuns[Number(data.at(-1))]:data,routes)
}
type Entry={lap:Lap;label:string;own:boolean}
const heading='<small>TIME TRIALS　 /　 EQUATOR RUN</small>'
const dial=(id:string)=>'<span id="film'+id+'"></span>'
const control=button('pause',dial('Play'),'filmPlay','空格 · 播放或暂停')+
 button('prev',icon('back',18),'','上一段')+button('next',icon('next',18),'','下一段')+
 button('rate',dial('Rate'),'filmRate','X · 播放倍速')+button('camera',key('V')+dial('Lens'),'filmView')+
 button('save',icon('camera',19),'','P · 生成赛道海报')+button('hide',icon('full',17),'','H · 隐藏控制栏')
function mapTrace(a:Lap){
 const w=222,h=135
 const xs=a.path.map(p=>p.x),ys=a.path.map(p=>p.z)
 const x=min(...xs),y=min(...ys),u=max(...xs),v=max(...ys),scale=min((w-17)/(u-x||1),(h-17)/(v-y||1))
 const at=(q:{x:number,z:number})=>[(q.x-(x+u)/2)*scale+w/2,(q.z-(y+v)/2)*scale+h/2]
 const d=a.path.map(p=>at(p).map(v=>v.toFixed(1)).join(',')).join(' ')
 const dots=a.path.filter((_,i)=>i===0||i===a.path.length-1).map((v,i)=>{
  const [x,y]=at(v);return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(i?'#fc8151':'#fff4d9')+'"/>'
 }).join('')
 const svg='<svg width="222" height="135" viewBox="0 0 222 135"><polyline points="'+d+'" stroke="#092630" stroke-width="7" fill="none"/><polyline points="'+d+'" stroke="#91c5cc" stroke-width="3" fill="none" stroke-linejoin="round"/><polyline id="filmRoad" points="'+d+'" stroke="#66ffcc" stroke-width="3" pathLength="1000" fill="none"/>'+dots+'<circle id="filmMarker" r="6" fill="#66ffcc" stroke="#081f31" stroke-width="2"/></svg>'
 return {svg,at}
}
export class Cinema{
 g!:Game
 lap!:Lap
 private own=false
 private track!:ReturnType<typeof mapTrace>
 private entries:Entry[]=[]
 private scene?:Game
 private sponsor?:Lap
 private cumulative:number[]=[]
 private rate=0
 private lift=0;private spin=0;private scale=1
 private toast=0;private overlay='';private clean=false
 private lastUI=-1
 mode=0;time=0;paused=false
 get silent(){return this.paused||!!this.overlay||document.hidden}
 open(g:Game,source:Lap|number,invited?:Lap|null){
  this.g=g;this.sponsor=invited||undefined
  if(!this.scene||this.scene.w!==g.w){
   this.scene=new Game(g.w)
   // Recorded runs carry the player's trajectory only. No synthetic collisions
   // with a second stream of traffic, and no access to the driver's save.
   this.scene.traffic.vehicles=[];this.scene.fleet.buses=[]
  }
  this.scene.prefs={...g.prefs}
  const target=typeof source==='number'?g.bestLap(source)||readLap(studioRuns[source],g.courses):source
  if(!target)return false
  this.rate=this.mode=0;this.clean=false
  this.select(target)
  return true
 }
 get screening(){return this.scene!}
 private list(a:Lap){
  const g=this.g,rows:Entry[]=[]
  const add=(lap:Lap|undefined|null,label:string,own=false)=>{
   if(lap&&!rows.some(r=>r.lap.code===lap.code))rows.push({lap,label,own})
  }
  for(let i=0;i<3;i++)add(g.bestLap(i),'个人最佳',true)
  add(g.lastRun,'上一局',true)
  add(this.sponsor,'收到的战书')
  for(const code of g.profile.inbox)add(readLap(code,g.courses),'已收藏')
  for(const code of studioRuns)add(readLap(code,g.courses),'试车手')
  add(a,'收到的战书')
  this.entries=rows.sort((a,b)=>a.lap.track-b.lap.track||a.lap.seconds-b.lap.seconds)
  return this.entries.find(r=>r.lap.code===a.code)!
 }
 private select(a:Lap){
  const g=this.g,item=this.list(a),course=g.courses[a.track],car=cars[a.model]
  this.own=item.own
  this.lap=a;this.track=mapTrace(a)
  this.cumulative=[0]
  a.path.slice(1).forEach((p,i)=>this.cumulative.push(this.cumulative[i]+dist(a.path[i],p)))
  this.overlay='';this.time=0;this.paused=false;this.clean=false;this.lastUI=-1;this.toast=0
  this.resetView()
  const another=g.inRun?'退出本局，接受挑战':'同车挑战'
  const pb=g.profile.records[a.track]
  const compare=pb?'你的最佳　'+fmtTime(pb)+'　'+signedTime(a.seconds-pb):'赛道目标　'+fmtTime(course.par)
  const marks=a.splits.map(t=>'<i style="left:'+(t/a.seconds*100).toFixed(3)+'%"></i>').join('')
  const ui=el('cinema');ui.className=''
  ui.innerHTML='<div class="filmTop"><div>'+button('back',icon('back',19),'','Esc · 返回')+'<div>'+heading+'<h2>追光战书</h2></div></div><nav>'+
   button('library',icon('book',18)+'片库')+button('share',icon('next',18)+'分享')+
   button('race',icon('flag',17)+another,'filmGo')+'</nav></div>'+
   '<article class="filmMark"><small>'+course.title+'</small><h2>'+course.name+'</h2>'+
   '<strong>'+fmtTime(a.seconds)+'</strong><div><i style="background:'+paint[a.color]+'"></i>'+a.name+'　/　'+item.label+'</div>'+
   '<div class="filmSpec">'+car.name+'　Lv.'+(a.power+1)+'<br>'+(a.length/1000).toFixed(2)+' km　·　极速约 '+a.top+' km/h</div>'+
   '<small class="filmPB">'+compare+'</small></article>'+
   '<div class="filmTrack">'+this.track.svg+'</div>'+
   '<div class="filmTelemetry"><b id="filmSpeed"></b> KM/H<b id="filmGate"></b> CP</div>'+
   '<div class="filmBottom"><div class="filmScrub"><time id="filmClock"></time><div class="filmTimeline"><div>'+marks+'</div><input aria-label="回放进度" type="range" id="filmSlider" step=".001" min="0" max="'+a.seconds+'"></div><time>'+fmtTime(a.seconds)+'</time></div>'+
   '<div class="filmButtons"><div>'+control+'</div><small>左右跳段　·　拖动环视　·　H 隐藏</small>'+button('keep',dial('Keep'),'filmKeep')+'</div></div>'+
   '<button id="filmReveal" data-action="film-hide" aria-label="显示播放控制"></button>'+
   '<div id="filmOverlay" hidden></div><output id="filmNote" role="status" hidden></output>'
  const slider=el<HTMLInputElement>('filmSlider')
  slider.oninput=()=>{this.time=Number(slider.value);this.lastUI=-1}
  slider.onchange=()=>slider.blur()
  slider.onpointerdown=()=>{this.paused=true;this.labels()}
  this.labels()
 }
 private labels(){
  el('filmPlay').innerHTML=icon(this.paused?'play':'pause',19)
  el('filmRate').textContent=rates[this.rate]+'×'
  el('filmLens').textContent=lens[this.mode]
  el('filmKeep').textContent=this.g.profile.inbox.includes(this.lap.code)?'取消收藏':'收藏战书'
 }
 private resetView(){this.lift=this.spin=0;this.scale=1}
 private info(s:string){
  const q=el('filmNote')
  q.textContent=s;q.hidden=false;this.toast=2.7
 }
 input(k:string){
  if(this.overlay)return k==='Escape'?'back':''
  return keys[k]
 }
 drag(x:number,y:number){
  if(this.overlay)return
  this.spin+=x*.0071;this.lift=clamp(this.lift+y*.019,-22,12)
 }
 zoom(y:number){this.scale=clamp(this.scale*Math.exp(y*.001),.54,2.28)}
 private pop(id:string,contents:string){
  this.overlay=id
  const q=el('filmOverlay')
  q.hidden=false
  q.innerHTML='<section><header>'+heading+button('dismiss',icon('close',20),'','关闭')+'</header>'+contents+'</section>'
 }
 private library(){
  this.list(this.lap)
  this.pop('library','<h2>追光片库</h2><p>粘贴同学的链接先看回放。本机可保留最近收藏的 12 封战书。</p>'+
   '<div class="filmImport"><input id="filmImport" maxlength="'+(maxCode+173)+'" placeholder="粘贴战书链接或代码" aria-label="战书链接" autocomplete="off" spellcheck="false">'+button('load','读取')+'</div>'+
   this.g.courses.map((c,i)=>'<h3>'+c.name+'</h3>'+this.entries.map(({lap:a,label},n)=>a.track===i?
    button('go'+n,'<i style="background:'+paint[a.color]+'"></i><span>'+a.name+'<small>'+cars[a.model].name+'</small></span>'+
    '<small>'+label+'</small><b>'+fmtTime(a.seconds)+'</b>'+icon('play',16),'filmChoice'+(this.lap.code===a.code?' chosen':'')):'').join('')).join('')+
   '<p>各赛道按用时排列。试车手是预录的电脑驾驶示范。战书仅供好友切磋，未经过服务器核验。</p>')
  el<HTMLInputElement>('filmImport').onkeydown=e=>{if(e.code==='Enter'&&!e.isComposing){e.preventDefault();this.load()}}
 }
 private load(){
  const a=challengeFrom(el<HTMLInputElement>('filmImport').value,this.g.courses)
  if(!a){this.info('战书无效，请粘贴完整的链接');return}
  this.sponsor=a;this.select(a)
 }
 share(){
  const a=this.lap
  const entry=this.own?'<label>你的车手名　·　最多 10 个字<input id="filmName" autocomplete="off" maxlength="32" aria-label="车手名"></label>':''
  this.pop('share','<h2>分享战书</h2><p>'+this.g.courses[a.track].name+'　·　'+cars[a.model].name+'　·　'+fmtTime(a.seconds)+'</p>'+
   entry+'<p>收到链接的人可以看回放，借用同车型、同涂装、同等级的车应战。链接含车手名、用时、过门记录和游戏内轨迹。请使用昵称。</p>'+
   '<input id="filmLink" readonly aria-label="可复制的战书链接"><div class="filmActions">'+button('copy','复制战书链接','filmGo')+button('save','保存海报')+'</div>'+
   '<p>城市车流和路况随本局变化。好友计时由本机记录，未经服务器核验。</p>')
  const name=el<HTMLInputElement>('filmName'),output=el<HTMLInputElement>('filmLink')
  const update=()=>{output.value=raceURL+(this.own?renameLap(a,name.value):a.code)}
  if(name){name.value=this.g.profile.callsign;name.oninput=update}
  output.onclick=()=>output.select()
  update()
 }
 private async copy(){
  const output=el<HTMLInputElement>('filmLink'),name=el<HTMLInputElement>('filmName')
  if(this.own&&name){
   name.value=signature(name.value)||'林岚'
   this.g.profile.callsign=name.value;this.g.save()
  }
  const text=output.value
  try{await navigator.clipboard.writeText(text)}
  catch{
   output.focus();output.select()
   if(!document.execCommand('copy')){this.info('已选中，长按或按 Ctrl+C 复制');return}
  }
  this.info('已复制 · 转发给同学就能开跑')
 }
 action(id:string,city:City){
  const a=this.lap,g=this.g
  if(id==='back'||id==='dismiss'){
   if(this.overlay){this.overlay='';show('filmOverlay',false);return}
   if(this.clean){this.clean=false;el('cinema').className='';return}
   return 'leave'
  }
  if(id==='race')return 'race'
  if(id==='library'){this.library();return}
  if(id==='share'){this.share();return}
  if(id==='load'){this.load();return}
  if(id==='copy'){void this.copy();return}
  if(id==='save'){this.poster(city);return}
  if(id.startsWith('go')){this.select(this.entries[Number(id.slice(2))].lap);return}
  if(id==='keep'){
   const q=g.profile.inbox,add=!q.includes(a.code)
   g.profile.inbox=add?inbox([a.code,...q]):q.filter(v=>v!==a.code)
   g.save();this.info(add?'已收藏 · 保留最近 12 封战书':'已取消收藏')
  }
  if(id==='next')this.time=a.splits.find(s=>s>this.time+.28)??a.seconds
  if(id==='prev')this.time=a.splits.slice().reverse().find(s=>s<this.time-.94)??0
  if(id==='rate')this.rate=(this.rate+1)%rates.length
  if(id==='camera'){this.mode=(this.mode+1)%lens.length;this.resetView()}
  if(id==='reset'){this.time=0;this.paused=false}
  if(id==='pause'){
   if(this.time>=a.seconds){this.time=0;this.paused=false}
   else this.paused=!this.paused
  }
  if(id==='hide'){this.clean=!this.clean;el('cinema').classList.toggle('clean',this.clean)}
  this.lastUI=-1;this.labels()
 }
 draw(city:City,delta:number){
  const a=this.lap,s=this.scene!
  const dt=this.silent?0:delta*rates[this.rate]
  this.time=min(a.seconds,this.time+dt)
  if(!this.paused&&this.time>=a.seconds){this.paused=true;this.labels()}
  const t=this.time
  if(this.toast>0&&(this.toast-=delta)<=0)show('filmNote',false)
  projectLap(s,a,t,dt)
  reelCamera(city,s,a,t,this.mode,this.spin,this.lift,this.scale)
  city.draw(s.p,s.traffic,s.parked,s.state,dt,false,true,s)
  if(this.clean||this.lastUI===t)return
  this.lastUI=t
  el('filmClock').textContent=fmtTime(t)
  el('filmSpeed').textContent=String(s.p.kmh)
  const gate=a.splits.filter(v=>v<=t).length
  el('filmGate').textContent=pad(gate)+' / '+pad(a.splits.length)
  const pos=this.track.at(s.p),marker=el('filmMarker')
  marker.setAttribute('cx',String(pos[0]));marker.setAttribute('cy',String(pos[1]))
  let n=a.path.findIndex(v=>v.i>t*10)-1
  if(n<0)n=a.path.length-1
  const travelled=this.cumulative[n]+dist(s.p,a.path[n])
  el('filmRoad').setAttribute('stroke-dasharray',min(1000,travelled/a.length*1000)+' 1000')
  el<HTMLInputElement>('filmSlider').value=String(t)
  el('cinema').style.setProperty('--played',t/a.seconds*100+'%')
 }
 private poster(city:City){
  this.draw(city,0)
  const src=city.display.canvas,w=src.width,h=src.height
  const scale=clamp(1920/max(w,h),.48,3),W=round(w*scale),H=round(h*scale),k=max(1,min(W,H)/630)
  const page=document.createElement('canvas');page.width=W;page.height=H
  const ctx=page.getContext('2d')!,a=this.lap
  const name=(this.own&&(signature(el<HTMLInputElement>('filmName')?.value??this.g.profile.callsign)||'林岚'))||a.name
  ctx.drawImage(src,0,0,W,H)
  const fade=ctx.createLinearGradient(0,H,0,H-234*k)
  fade.addColorStop(0,'rgba(3,14,23,.96)');fade.addColorStop(1,'rgba(4,15,23,0)')
  ctx.fillStyle=fade;ctx.fillRect(0,H-234*k,W,234*k)
  ctx.fillStyle='#71f5cf';ctx.font='italic 800 '+(23*k)+'px Drive';ctx.fillText('EQUATOR RUN    /    TIME TRIALS     Nº 0'+(a.track+1),32*k,H-109*k)
  ctx.fillStyle='#fff8e3';ctx.font='800 '+(39*k)+'px "Microsoft YaHei",sans-serif';ctx.fillText(this.g.courses[a.track].name,31*k,H-57*k,W*.46)
  ctx.font='600 '+(17*k)+'px Space,"Microsoft YaHei",sans-serif'
  ctx.fillText(name+'    /    '+cars[a.model].name+'    ·    LV. '+(a.power+1),33*k,H-24*k,W*.57)
  ctx.textAlign='right';ctx.font='italic 800 '+(62*k)+'px Drive';ctx.fillText(fmtTime(a.seconds),W-32*k,H-54*k,W*.36)
  ctx.fillStyle='#71f5cf';ctx.font='600 '+(16*k)+'px Space';ctx.fillText((a.length/1000).toFixed(2)+' KM    /    '+a.top+' KM/H',W-32*k,H-24*k,W*.32)
  page.toBlob(blob=>{
   if(!blob){this.info('照片生成失败，请重试');return}
   const link=document.createElement('a'),url=URL.createObjectURL(blob)
   link.download='Equator-Trial-0'+(a.track+1)+'-'+Date.now()+'.png';link.href=url;link.click()
   setTimeout(()=>URL.revokeObjectURL(url),20000)
   this.info('赛道海报已生成')
  })
 }
}

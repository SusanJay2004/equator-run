import type {Session} from './main'
import {preferences,restoreJourney} from '../book'
import {Atmosphere,hhmm,singapore,skies,solar,ClockMode,WeatherKind} from '../climate'
import {qualityTitles} from '../optics'
import {tableau} from '../titleLens'
import {el,fill,ink,escape,toast,saveFile} from './dom'
import {feedTexts} from './hud'
import {choice,drawer,entry,fold,link,percent,primary,segmented,setFlag,slide,slideAction,slim,sub} from './ui'
const modes:[ClockMode,string][]=[['sg','新加坡时间'],['hold','固定'],['cycle','循环']]
const gLabels=['画面','控制与声音','存档']
const current=(s:Atmosphere)=>s.snap.source==='offline'&&s.feed.fetching?'同步中':feedTexts[s.snap.source]
const live='https://data.gov.sg/datasets/'
export class SkySettings{
 tab=0
 private prev=0
 private pending=''
 constructor(private a:Session){}
 /** The main menu has a fixed hero shot. Environment adjustments there use
  * the real scene temporarily, and persist on arrival in the city. */
 preview(on:boolean){
  const a=this.a,s=a.i.sky
  if(!a.title)return
  if(on){s.setTime(a.g.clock,a.g.hour);s.weather=a.g.weather}
  else{s.setTime('hold',tableau.hour);s.weather='after'}
  s.step(a.point,0,Date.now(),true)
  a.r.d.invalidate()
  a.r.apply(false)
 }
 private describe(){
  const a=this.a,s=a.i.sky,t=s.snap
  const time=t.time?hhmm(singapore(t.time).hour):''
  const area=escape(t.area)
  const v=area?area+' · ':''
  if(t.source==='gauge')return v+'雨量站 '+escape(t.gauge)+'<br>'+time+' SGT 读数 &nbsp; '+t.mm+' mm'
  if(t.source==='forecast')return v+'两小时分区预报 · '+time+' SGT 起'
  if(t.source==='local')return '手动天气 · 已暂停联网同步'
  return s.feed.fetching?'正在连接新加坡气象数据…':'暂无有效实况 · 城市使用本地模拟天空'
 }
 refresh(now=performance.now(),force=false){
  if(!force&&now-this.prev<450)return
  this.prev=now
  const {i:{sky:s},panel}=this.a
  if(panel!=='sky')return
  ink('env-hour',hhmm(s.hour,true))
  ink('env-day',singapore(s.epoch).date+'  ·  '+(s.mode==='sg'?'SGT':s.mode==='hold'?'定时':'循环'))
  const sky=this.a.r.d.almanac
  sky.update(s.epoch,this.a.point)
  const height=Math.asin(sky.moon.y)*180/Math.PI
  ink('env-moon',sky.name+'  ·  亮面 '+(sky.pole.w*100).toFixed(1)+'%  ·  '+(height<0?'月亮在地平线下':'月高 '+height.toFixed(1)+'°'))
  ink('env-source',current(s));ink('env-kind',s.snap.label)
  const h=this.describe()
  if(el('env-line').innerHTML!==h)fill('env-line',h)
 }
 sky(scroll=0){
  const a=this.a,g=a.g,t=a.i.sky
  this.preview(true)
  const s=solar(t.hour,a.point,singapore(t.epoch))
  const samples=[['up','日出 '+hhmm(s.sunrise)],['day','正午 '+hhmm(s.noon)],['set','日落 '+hhmm(s.sunset)],['lights','蓝调'],['night','深夜']]
  const controls=choice('cl',modes,g.clock,'seg mode')
  const weather=choice('wx',Object.entries(skies),g.weather,'weather')
  const subline='<div class="stat-env"><div class="pairs"><strong id="env-hour"></strong><small id="env-day"></small></div>'+
   '<div class="pairs"><b id="env-kind"></b><small id="env-source"></small></div></div>'
  const bar=slide('hour','当地时间',t.hour*60,0,1439,1,hhmm(t.hour))
  drawer('时间与天气','SINGAPORE   /   UTC + 08',subline+
   (a.book.stagedLight?'<p class="fine" data-staged-light>此链接暂时指定了光照。修改时间或天气后，将记住你的新设置。</p>':'')+controls+bar+
   '<div class="moments">'+samples.map(([id,title])=>slim('day|'+id,title)).join('')+'</div>'+
   '<p class="fine" id="env-moon"></p>'+sub('天气')+weather+'<p class="origin" id="env-line"></p>'+
   '<p class="fine">实况取自 '+link(live+'d_6580738cdd7db79374ed3152159fbd69/view','新加坡雨量站')+' 与 '+link(live+'d_3f9e064e25005b0e42969944ccaf2e7a/view','两小时预报')+'。按游戏内位置匹配，每五分钟刷新。'+
   (g.clock==='cycle'?'循环约 19 分钟走完一天。':'')+'</p>',
   slim('sync','恢复实时时间和天气','globe')+primary('close','完成','check'))
  el('sheet').scrollTop=scroll
  slideAction('hour',v=>{
   a.book.acceptLight()
   el('panel').querySelector('[data-staged-light]')?.remove()
   g.clock='hold';g.hour=v/60
   t.setTime('hold',g.hour);t.step(a.point,0,Date.now(),true)
   el('panel').querySelectorAll<HTMLElement>('.mode button').forEach(b=>b.classList.toggle('marked',b.dataset.cmd==='cl|hold'))
   a.r.d.invalidate()
   return hhmm(g.hour)
  },()=>{a.book.config();this.refresh(0,true)})
  this.refresh(0,true)
 }
 private export(){
  const a=this.a
  if(!a.title)a.save()
  saveFile(new Blob([JSON.stringify(a.book.run)],{type:'application/json'}),'equator-2070-'+singapore().date+'.json')
 }
 private async import(file:File){
  try{
   if(file.size>16000000)throw Error()
   const data=await file.text()
   const v=restoreJourney(data)
   if(this.a.panel!=='settings')return
   this.pending=data
   fold('载入这份存档？','第 '+Math.min(8,v.profile.chapter+1)+' 章 · 车库 '+v.profile.unlocked.length+' 辆。当前进度将被替换。','载入并返回主菜单','restore',true)
  }catch{toast('无法识别这份存档，请选择从游戏导出的 JSON。')}
 }
 settings(scroll=0){
  const a=this.a,g=a.g,p=g.screen,tab=this.tab,q=a.r.d
  const percentValue=(id:'saturation'|'resolution'|'exposure'|'look',name:string,min:number,max:number)=>
   slide(id,name,g[id]*100,min,max,1,percent(g[id]))
  let content=''
  const meta=()=>qualityTitles[q.quality]+' · '+q.stats.width+' × '+q.stats.height
  if(tab===0){
   content=entry('sky','sun','时间与天气',skies[g.weather]+'  /  '+modes.find(pair=>pair[0]===g.clock)?.[1],'T')+
    sub('画质',meta())+segmented('level',[...qualityTitles,'自动'],g.level)+
    percentValue('resolution','渲染比例',64,138)+percentValue('exposure','曝光',63,155)+percentValue('saturation','饱和度',48,158)+
    setFlag('taa','时域抗锯齿 · 高画质及以上',g.taa)+setFlag('reduced','减少动态效果',g.reduced)+setFlag('blood','显示血迹',g.blood)+
    setFlag('counter','帧率与渲染统计  F3',g.counter)+
    '<p class="fine">自动模式会根据帧率调整细节和分辨率。超清档适合独立显卡，采用更精细的阴影和倒影。</p>'
  }else if(tab===1){
   content=sub('声音')+slide('volume','音效音量',p.volume*100,0,100,1,percent(p.volume))+
    sub('镜头')+percentValue('look','转向灵敏度',27,246)+setFlag('mirrorY','反转垂直视角',g.mirrorY)+setFlag('shake','动态镜头',p.shake)+
    sub('操作与提示')+setFlag('hud','显示界面  H',p.hud)+setFlag('touch','总是显示触控按键',p.touch)+entry('help','gamepad','操作说明','键盘、手柄与触屏')+entry('screen','expand','切换全屏','','F9')
  }else{
   const info=a.book.run.updated?new Date(a.book.run.updated).toLocaleString('zh-CN',{timeZone:'Asia/Singapore',hour12:false}):'尚未保存'
   content=sub('本机进度','SGT')+'<p class="origin">'+escape(info)+'<br>'+Math.min(a.db.chapter,8)+' / 8 章完成 &nbsp; · &nbsp; '+a.db.unlocked.length+' 辆已拥有</p>'+
    (a.book.writable?'':'<p class="origin orange">请手动导出进度。当前浏览器不能写入本地存档。</p>')+
    entry('export','save','导出进度','下载 JSON 文件到本地')+entry('import','book','导入进度','支持赤道夜航 3.x 与本版')+
    '<input id="import-file" type="file" accept=".json,application/json" hidden>'+
    '<p class="fine">进入城市后约每 14 秒自动保存。旧明信片会标为「旧城留影」。旧赛道计时、回放和地图坐标不会迁入。浏览器本地存储按站点分开，换设备或线上线下互换时请先导出。</p>'+
    entry('credits','globe','制作名单与数据来源','开放地理数据、素材与许可')
  }
  drawer('设置','SYSTEM   /   2070',content,(tab===2?slim('credits','查看许可'):slim('reset-g','恢复本页默认值'))+primary('close','完成','check'),segmented('prefs',gLabels,tab))
  el('sheet').scrollTop=scroll
  if(tab===1)slideAction('volume',value=>{p.volume=value/100;return percent(p.volume)},()=>a.book.config())
  if(tab===2){
   const picker=el<HTMLInputElement>('import-file')
   picker.onchange=()=>{if(picker.files?.length)void this.import(picker.files[0]);picker.value=''}
  }else for(const id of tab===0?['resolution','exposure','saturation'] as const:['look'] as const){
   slideAction(id,value=>{
    g[id]=value/100
    if(id!=='resolution'){a.r.apply(false);a.calibrate()}
    return percent(g[id])
   },()=>{
    a.changed(false,id==='resolution')
    if(id==='resolution')this.settings(el('sheet').scrollTop)
   })
  }
 }
 command(cmd:string,b:string){
  const a=this.a,g=a.g,p=g.screen,s=a.i.sky
  const top=el('sheet')?.scrollTop||0
  if(cmd==='cl'||cmd==='wx'||cmd==='day'||cmd==='sync'){
   a.book.acceptLight()
   if(cmd==='cl'){
    g.clock=b as ClockMode;g.hour=s.hour
   }else if(cmd==='wx'){
    g.weather=b as WeatherKind
   }else if(cmd==='day'){
    const sun=s.sun
    g.clock='hold'
    g.hour=b==='up'?sun.sunrise:b==='day'?sun.noon:b==='set'?sun.sunset:b==='lights'?sun.sunset+.283:23.32
   }else{g.clock='sg';g.weather='live'}
   s.setTime(g.clock,g.hour);s.weather=g.weather
   s.step(a.point,0,Date.now(),true)
   a.r.d.invalidate();a.changed(true)
   this.sky(top);return true
  }
  switch(cmd){
   case 'prefs':this.tab=+b;this.settings();return true
   case 'level':g.level=+b;break
   case 'flag':
    if(b==='taa'||b==='reduced'||b==='counter'||b==='mirrorY'||b==='blood')g[b]=!g[b]
    if(b==='shake'||b==='hud'||b==='touch')p[b]=!p[b]
    break
   case 'reset-g':{
    const base=preferences()
    if(this.tab===0){
     for(const k of ['level','resolution','exposure','saturation'] as const)g[k]=base[k]
     g.reduced=base.reduced;g.taa=true;g.counter=false;g.blood=base.blood
    }else{g.look=base.look;g.mirrorY=false;p.shake=true;p.hud=true;p.touch=false;p.volume=base.screen.volume}
    break
   }
   case 'import':el<HTMLInputElement>('import-file').click();return true
   case 'export':this.export();return true
   case 'restore':
    if(!this.pending)return true
    a.command('home')
    if(!a.book.apply(this.pending))toast('进度已载入内存。请导出备份。')
    else toast('进度已载入')
    a.chapter()
    this.pending=''
    return true
   default:return false
  }
  a.changed(false,cmd==='level'||cmd==='reset-g')
  this.settings(top)
  return true
 }
}

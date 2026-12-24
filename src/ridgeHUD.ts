import {clamp,dist,heading,round,wrap,fmtTime} from './math'
import {actionRange,RidgeRunner} from './ridgeRunner'
import type {RidgeMap} from './ridgeMap'
import type {Motor} from './motion'

const el=(s:string)=>document.getElementById(s)!
const set=(id:string,v:string)=>{const node=el(id);if(node.textContent!==v)node.textContent=v}
const key=(code:string,v:string)=>'<button type="button" data-key="'+code+'">'+v+'</button>'
const actions={gap:'跨巷起跳',fan:'跳过风箱',bar:'滑过横梁',wire:'抓住滑索',gate:'通过标记',final:'交接录音'}
const cues={gap:'跳',fan:'跳',bar:'滑铲',wire:'抓索',gate:'前进',final:'前进'}

export class RidgeHUD{
 private node=el('roofBoard')
 atlas:RidgeMap
 constructor(map:(parent:HTMLElement)=>RidgeMap){
  this.node.innerHTML='<header><div><small id="roofStation"></small><b id="roofTitle"></b><span id="roofBars"></span></div><div><small id="roofScore"></small><b id="roofTime"></b><small id="roofRecord"></small></div></header>'+
   '<div id="roofHeading"><b>➤</b><span></span></div>'+
   '<aside id="roofNote" hidden><b></b><span></span></aside>'+
   '<div id="roofCue"><div><kbd id="roofKey"></kbd><span><small id="roofWarn"></small><b id="roofAct"></b></span></div><i><em></em></i></div>'+
   '<div id="roofKeys"></div><nav><button data-action="jobs" aria-label="任务电台">Ⅱ</button>'+key('KeyV','镜头')+key('KeyR','复位')+'</nav>'+
   '<footer><div>'+key('KeyW','前进')+key('KeyS','后退')+key('KeyA','向左')+key('KeyD','向右')+'</div>'+
   '<div>'+key('KeyE','互动')+key('ShiftLeft','加速')+key('KeyX','滑铲')+key('Space','起跳')+'</div></footer>'
  this.atlas=map(this.node)
 }
 active(on:boolean){this.node.hidden=!on}
 update(g:{p:Motor,roofs?:RidgeRunner,prefs:{assist:boolean},profile:{roofBest:number[]}},
  c:{cam:{yaw:number,reverse?:boolean}},touch:boolean){
  const {cables,roofCards}=g.roofs!.course
  const r=g.roofs!,p=g.p,cam=c.cam,t=r.clock,assist=g.prefs.assist
  this.active(true);this.node.classList.toggle('tap',touch)
  const card=r.free?r.destination:-1
  const target=r.marker||r.route[0]||roofCards[card]
  this.atlas.update(r,p,cam.yaw+(cam.reverse?Math.PI:0),touch)
  const n=r.free?r.cards.length:r.gate,m=r.free?roofCards.length:r.path.gates.length
  set('roofStation','屋脊电台　/　'+r.path.name)
  set('roofTitle',r.free?'屋顶录音卡　'+n+' / '+m:r.path.title+'　'+n+' / '+m)
  const progress=el('roofBars')
  if(progress.children.length!==m)progress.innerHTML='<i></i>'.repeat(m)
  for(let j=0;j<m;j++)progress.children[j].classList.toggle('on',j<n)
  set('roofScore',r.free?'KAMPONG GELAM':assist&&!g.profile.roofBest[r.track-1]?'首跑练习　·　剩余时间':'剩余时间')
  set('roofTime',r.free?round(p.y)+' M':fmtTime(r.remaining))
  set('roofRecord',r.free?round(p.speed*3.6)+' km/h':'金牌 '+fmtTime(r.path.gold)+'　·　复位 '+r.falls)
  const nav=el('roofHeading')
  nav.hidden=!target||!!r.line
  if(!nav.hidden){
   const a=wrap(heading(p,target)-cam.yaw-(cam.reverse?Math.PI:0))
   const icon=nav.firstElementChild as HTMLElement
   icon.style.transform='rotate('+(a-Math.PI/2)+'rad)'
   const next=r.route[0]?.way!=='屋脊'?r.route[0]?.way:r.route.length<=1?(card<0?'下楼':'录音卡'):r.route[1].way
   nav.lastElementChild!.textContent=(r.free?next+'　':'')+round(dist(p,target))+' m'
  }
  const cue=el('roofCue'),note=el('roofNote')
  note.hidden=true
  const status=(title:string,sub:string)=>{
   note.hidden=false;note.children[0].textContent=title;note.children[1].textContent=sub
  }
  const hit=t-r.hitTime<.76
  const hint=r.alert(p,assist&&!r.free?r.facing(p):cam.yaw)
  let text='',above='',key='',val=-1,ready=false,code=''
  if(r.fromGround){text='攀上店屋';above='甘榜格南';val=1-r.climbing}
  else if(r.dropping){text='失去落点';above='正在返回'}
  else if(r.rescued>.46){text=r.free?'返回安全位置':'返回检查点　+2.8 秒';above='继续向前'}
  else if(r.line){text='飞越'+cables[r.line.id].name;above='放开双手前自动减速';val=r.timeOnLine}
  else if(r.mantle){text='抓檐翻身';above='稳住';val=r.vault}
  else if(r.free&&r.nearLadder(p)>=0){
   above=card<0?'返回街道':'沿青色箭头找录音卡';key='E';code='KeyE';text='沿梯下楼';ready=card<0
  }else if(!r.running&&!r.free){
   above=assist?'自动领跑　·　看到提示做动作':'拖动看向目标方向'
   text='按住前进开始计时';key='W';code='KeyW'
  }else if(hint&&hint.kind!=='gate'&&hint.kind!=='final'&&hint.d<(hint.kind==='wire'?14:13.61)){
   const h=hint.kind,action=actions[h]
   const d=hint.d,press=actionRange[h]
   const active=h==='bar'?r.slide>0:h!=='wire'&&p.air
   ready=!active&&!p.air&&d<=press
   key=h==='wire'?'E':h==='bar'?'X':'空格';code=h==='wire'?'KeyE':h==='bar'?'KeyX':'Space'
   text=ready?'现在'+cues[h]:active?h==='bar'?'滑铲中':'越过障碍':action
   above=(ready?action:active?'保持方向':hit?'被挡住了':'准备')+'　·　'+d.toFixed(1)+' m'
   val=1-clamp(d/13.61)
  }else if(hit){above='受阻';text='后退几步重新助跑';key='S';code='KeyS'}
  else if(r.free){
   above=card<0?'八张录音已齐':(r.pin>=0?'已锁定':'附近')+'　/　录音卡 0'+(card+1)
   const distance=r.route.reduce((n,q,i)=>n+dist(q,r.route[i-1]||p),0)
   text=card<0?'从爬梯返回街面':roofCards[card].title+'　'+round(distance)+' m'
  }else if(!r.next||r.gate===m-1){
   text='冲向终点';above='黑白方格旗'
  }else if(t-r.saveTime<.73){above='自动存下落点';text='通过 '+n+' / '+m}
  if(t-r.cardTime<4.18&&r.card>=0){
   const q=roofCards[r.card]
   status('录音卡　/　'+q.title+(r.cards.length===8?'　+S$ 1,750':'　+S$ 250'),q.message)
  }
  cue.hidden=!text
  cue.classList.toggle('now',ready)
  if(cue.dataset.command!==code)cue.dataset.command=code
  el('roofKey').hidden=!key
  const label=({Space:'起跳',KeyE:'互动',KeyX:'滑铲',KeyW:'前进',KeyS:'后退'} as Record<string,string>)[code]
  set('roofKey',touch?label||'':key)
  set('roofWarn',above);set('roofAct',text)
  cue.lastElementChild!.toggleAttribute('hidden',val<0)
  ;(cue.querySelector('em') as HTMLElement).style.transform='scaleX('+clamp(val)+')'
  const tips=r.free?'拖动环视　WASD 移动　Shift 冲刺　空格 跳　E 互动　T 路线图　1–8 选卡':'W '+(assist?'沿线跑':'前进')+'　Shift 冲刺　空格 跳　X 滑铲　E 滑索　V 镜头　R 复位'
  set('roofKeys',tips+'　Tab 任务')
  if(touch)for(const b of this.node.querySelectorAll<HTMLElement>('footer button'))b.classList.toggle('lit',b.dataset.key===code&&ready)
 }
}

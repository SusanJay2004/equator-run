import type {Game} from './game'
import {fmtTime,abs,dist2,round,pad} from './math'
import {showroom,market,floorNames,floorY,levelOf,stage} from './spiral'
import {eats,label} from './club'
import {lessons,measure} from './training'
import {cars} from './vehicles'
import {trialName,trials} from './driveLab'
const cost=(n:number)=>'S$ '+Math.floor(n).toLocaleString('en-US')
const time=(ms:number)=>ms?fmtTime(ms*.001):'—'
function row(act:string,t:string,sub='',tone='',disable=false){
 return '<button type="button" class="spRow '+tone+'" data-action="'+act+'"'+(disable?' disabled':'')+'><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>'
}
const mast=(t:string,sub:string,n=0)=>'<div class="spMast spTone'+n+'"><div><span>SOUTH SPIRAL　//　'+sub+'</span><strong>'+t+'</strong></div><i aria-hidden="true">S</i></div>'
const floors=(g:Game,walk:boolean)=>'<div class="spDeck">'+floorNames.map((name,i)=>row((walk?'clubwalk-':'clubdeck-')+i,'P'+(i+1)+'　'+name,['吃夜宵','看展车','练停车','去舞池'][i],'spTone'+i)).join('')+'</div>'
const assist=(g:Game)=>row('club-assist',g.steeringHelp?'辅助转向　ON':'独立驾驶　PRO',g.steeringHelp?'转动方向接管 · 点此关闭':'独立计分 · 点此启用辅助','spSwitch')
export function clubPoster(g:Game){
 const q=g.profile.spiral
 return '<div class="spPoster">'+mast('南湾环楼','螺旋夜会')+
 '<div class="spDeck">'+row('club-visit','驾车到东门','自由探索 · 四层相通','spTone0',g.online||g.inRun)+
 row('club-times','环道计时',q.time[0]?'上行 '+time(q.time[0]):'上行与下行 · 留下影车','spTone1',g.online)+
 row('club-lab','泊车学校',q.marks.filter((n,i)=>n||q.solo[i]).length+' / 8　精准入库','spTone2',g.online)+
 row('club-party','天台夜会','车展 · 舞池 · 城市夜景','spTone3',g.online||g.inRun)+'</div>'+
 '<p class="fine">从东门驶入，沿青色箭头上楼。按 E 查看活动，F 下车。遇到狭窄路段，按 R 把车送回本层主通道。</p></div>'
}
export function clubMenu(g:Game){
 const page=g.clubPage,id=g.clubFocus,a=g.profile,q=a.spiral,near=g.atClub
 const extra='<nav>'+row('club-welcome','楼层与活动')+row('resume','返回游戏')+'</nav>'
 const wallet='<span class="spMoney">'+cost(a.money)+'</span>'
 let content=''
 if(page==='times'){
  const base=g.steeringHelp?0:2
  content=mast('三圈，二十四道门','TIME ATTACK',1)+
   '<p>驾驶 '+cars[a.model].name+' 越过每道光门。最后一弯向右驶出，压过平台上的黑白线。'+(g.steeringHelp?'按住油门自动转弯，转向或加速可接管。':'自己掌舵，上行连续左转，下行连续右转。')+'</p>'+
   '<div class="spPair">'+[0,1].map(k=>row('drive-'+k,trialName(k),'P'+(k?4:1)+' → P'+(k?1:4)+'　'+time(q.time[base+k]),k?'spTone0':'spTone1')).join('')+'</div>'+assist(g)+
   '<p>金牌目标　'+(g.steeringHelp?'27.80':'29.90')+' 秒内无碰撞完赛。刷新纪录后，下次发车会遇到自己的影车。</p>'+extra
 }else if(page==='lab'){
  const scores=g.steeringHelp?q.marks:q.solo
  content=mast('泊车学校','P3   /   '+scores.filter(Boolean).length+' OF 8',2)+
   '<p>顺着紫线进框，箭头指示车头方向。全车入框后松开油门，停稳 0.83 秒。越靠近中心、角度越正，得分越高。</p>'+
   '<div class="spGrid">'+lessons.map((l,i)=>row('drive-'+(i+2),pad(i+1)+'　'+l.title,l.task+'　'+(scores[i]?(scores[i]>=90?'金 ':scores[i]>=72?'银 ':'铜 ')+scores[i]:'—'),'spTone2')).join('')+'</div>'+assist(g)+extra
 }else if(page==='lift'){
  content=mast('搭乘电梯','LIFT   /   P'+(levelOf(g.p.y)+1),levelOf(g.p.y))+
   '<p>电梯只载人，原车留在本层。也可以在新楼层按 R 呼叫自己的座驾。</p>'+floors(g,false)+extra
 }else if(page==='show'){
  const s=showroom[id]||showroom[0],n=s.model,c=cars[n]
  const owned=a.unlocked.includes(n)
  content=mast(c.cn+' · '+c.name,'P2   /   MOTOR CLUB',1)+
   '<p>'+wallet+(owned?'车库已收藏':'展售价　'+cost(c.cost))+'　·　'+round(c.limit*3.6)+' km/h</p>'+
   row('clubshop-'+n,owned?'取车与改装':'看车与试驾','车行工位 · 选配 · 402 米试驾','spGo')+
   '<div class="spGrid">'+showroom.map((p,i)=>row('showcar-'+i,cars[p.model].name,a.unlocked.includes(p.model)?'已收藏':cost(cars[p.model].cost),id===i?'spChosen':'spTone1')).join('')+'</div>'+extra
 }else if(page==='food'){
  const n=market[id]?id:0,d=eats[n]
  const here=near&&levelOf(g.p.y)===0&&g.p.mode==='foot'&&dist2(g.p,market[n])<7.651**2
  const count=market.filter((_,i)=>q.snacks&(1<<i)).length
  content=mast(market[n].name,'P1   /   HAWKER HALL',0)+
   '<p>'+wallet+d.dish+'　·　'+cost(d.price)+'</p><p>'+d.desc+'加快 195 秒氮气回充。集齐四份可得 S$ 410。</p>'+
   (here?row('clubmeal-'+n,a.money>=d.price?'点一份　'+cost(d.price):'余额不足','已尝过 '+count+' / 4','spGo',a.money<d.price):row('clubfood-'+n,'走到摊前','已尝过 '+count+' / 4','spGo'))+
   '<div class="spGrid">'+market.map((m,i)=>row('clubfood-'+i,(q.snacks&(1<<i)?'✓ ':'')+m.name,eats[i].dish+'　'+cost(eats[i].price),'spTone0')).join('')+'</div>'+extra
 }else if(page==='party'){
  content=mast('天台夜会','P4   /   NIGHT SHIFT',3)+
   '<p>六台车、一个舞池和湾岸落日。下车后走到舞台前，按 E 换舞步。按 P 定格一张合照。</p>'+
   row('club-partytime','开灯 · 晚八点','天台舞池前　/　109 BPM','spGo',g.inRun)+
   '<div class="spPair">'+row('clubwalk-3','逛车聚','保持当前时间','spTone3',g.inRun)+row('clubdrive-3','车开上天台','从东侧出发','spTone1',g.inRun)+'</div>'+extra
 }else{
  const l=near?levelOf(g.p.y):0
  content=mast('南湾环楼',near?label(g.p):'24 HRS   /   新加坡南岸',l)+
   '<div class="spPair">'+row('club-times','环道计时','三圈 · 双向','spTone1')+row('club-lab','泊车学校','八课 · 双层巴士','spTone2')+'</div>'+
   '<p>选择楼层步行前往，也能直接把车开上坡道。沿青色箭头上行，沿黄色箭头下行。</p>'+floors(g,true)+
   '<div class="spPair">'+row('club-food','食阁菜单','四间摊位')+row('club-show','展车名录','八款车型')+'</div>'+
   '<nav>'+row('club-visit','驾车到东门')+row('resume','返回游戏')+'</nav>'
 }
 return '<section class="spCard">'+content+'</section>'
}
export function finishMenu(g:Game){
 const r=g.result,lap=r.track<2
 const next=lap?1-r.track:(r.track+1<trials?r.track+1:2)
 return '<section class="spCard">'+mast(r.name,r.win?'FINISH':'TRY AGAIN',lap?1:2)+
  '<p>'+r.copy+'</p>'+(r.pay?'<strong class="spCash">+ '+cost(r.pay)+'</strong>':'')+
  '<div class="spPair">'+row('again','再来一次','当前项目','spTone1')+row('drive-'+next,trialName(next),lap?'反向计时':'下一课','spTone2')+'</div>'+
  '<nav>'+row('club-welcome','楼层与活动')+row('resume','自由漫游')+'</nav></section>'
}

export function telematics(g:Game,touch=false){
 const r=g.lab!,p=g.p
 const bar=(i:number,c:string)=>'<em><i style="background:'+c+';width:'+Math.round(100*i)+'%"></i></em>'
 const mode=r.assisted?'辅助转向':'独立驾驶'
 const color=r.beat>0?'#ffbe74':'#7af7da'
 if(r.race)return '<strong style="color:'+color+'">'+mode+'　P'+(levelOf(p.y)+1)+'</strong>'+
  '<small>影车　'+time(r.bestMS)+'</small>'+bar(r.passed/24,color)
 const m=measure(p,r.lesson)
 const speed=p.kmh,correct=(r.lesson.reverse?p.speed<-.1:p.speed>.1)
 const drive=touch?r.lesson.reverse?'倒车':'前进':r.lesson.reverse?'S 倒车':'W 前进'
 const hint=m.aligned?speed?'立即刹停':'保持静止':correct?r.proximity<1.6?'轻点制动':'沿紫线入位':drive
 const tint=m.aligned?'#64fac2':r.beat>0?'#ffcc91':'#c4b5ff'
 const note=r.steady?'停稳　'+round(r.hold*100)+'%':abs(m.dx)<1.72&&abs(m.dz)<4.1?
  '偏心 '+round(Math.hypot(m.dx,m.dz)*100)+' cm　'+round(abs(m.angle)*57.296)+'°':(Math.hypot(m.dx,m.dz)).toFixed(1)+' m　·　'+mode
 return '<strong style="color:'+tint+'">'+hint+'</strong><small>'+note+'</small>'+bar(m.aligned?r.hold:Math.max(0,1-r.proximity/32),tint)
}

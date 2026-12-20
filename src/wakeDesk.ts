import type {Game} from './game'
import {fmtTime,meters,round} from './math'
import {courses,courseNames,pilotNames} from './regatta'
import {echoBase,readLine} from './raceTrace'
import {stuntMedal,WakeRace} from './wakeline'

const button=(id:string,label:string,copy='',hot=false)=>
 '<button data-action="'+id+'" class="ssAction'+(hot?' ssTicket':'')+'"><b>'+label+'</b>'+(copy?'<small>'+copy+'</small>':'')+'</button>'
const stat=(label:string,value:string)=>'<span><small>'+label+'</small><b>'+value+'</b></span>'
const mast=(tag:string)=>'<header class="ssCover wavePrint"><span>STAR SAND　/　07</span><strong>破浪</strong><i>Wakeline</i><em>'+tag+'</em></header>'
const again=(a:WakeRace)=>button((a.chase?'rematch-':a.manual?'helm-':'wake-')+a.id,'再来一次',a.name,true)
const jetty=()=>button('beachclub','回到沙滩','破浪俱乐部')
const challenge=(id:string,code:string,label:string,go='')=>'<div class="waveLink">'+
 '<label>'+label+'<input id="waveURL'+id+'" readonly spellcheck="false" aria-label="航迹战书" value="'+echoBase+code+'"></label>'+
 button('sendtrace'+(id?'-'+id:''),'复制战书','含署名与航迹')+go+'</div>'

export async function sendTrace(id=''){
 const field=document.getElementById('waveURL'+id) as HTMLInputElement|null
 if(!field)return
 const msg=field.closest('.waveLink')?.querySelector('button b')
 let done=false
 try{await navigator.clipboard.writeText(field.value);done=true}catch{
  field.focus();field.select()
  try{done=document.execCommand('copy')}catch{}
 }
 if(msg)msg.textContent=done?'已复制 ✓':'已选中 · 请复制'
}
function match(a:WakeRace){
 const q=a.chase
 if(!q)return ''
 const fair=!q.manual||!a.assisted
 const v=a.difference||0,times=a.marks.map((d,i)=>d-q.splits[i])
 const lead=times.filter(x=>x<-.01).length
 const diff=!fair?'领航练习':Math.abs(v)<.01?'平局':(v<0?'快了 ':'慢了 ')+Math.abs(v).toFixed(2)+' 秒'
 return '<div class="waveMatch"><span><b>'+q.name+'　'+fmtTime(q.seconds)+'</b><strong>'+diff+'</strong></span>'+
  '<div>'+times.map((v,i)=>'<i class="'+(Math.abs(v)<.01?'level':v<0?'ahead':'after')+'" title="第 '+(i+1)+' 门　'+(v>0?'+':'')+v.toFixed(2)+' s"></i>').join('')+'</div>'+
  '<small>紫色艇影　·　共 '+a.total+' 道门，领先 '+lead+' 道'+(!fair?'　·　手动战书需全程自行操舵':'')+'</small></div>'
}
export function clubAd(g:Game){
 const w=g.wake
 if(w)return '<section class="ssPoster">'+mast(w.name)+'<div>'+again(w)+button('waterclub','赛事中心','换一条赛道')+jetty()+button('resume','继续','回到水上')+'</div></section>'
 const disabled=g.inRun||g.online
 return '<button class="waveBanner wavePrint" data-action="waterclub" '+(disabled?'disabled':'')+'><small>WAKELINE　/　07</small><b>破浪俱乐部　›</b><span>水上摩托　·　竞速与花式</span></button>'
}
function recap(g:Game,a:WakeRace){
 const book=g.profile.wakes[a.id]
 const best=a.stunt?book.score+' 分':fmtTime(a.assisted?book.time:book.solo)
 const ranking=a.racing?'<div class="waveRank">'+[...a.racers].sort((x,y)=>x.finished&&y.finished?x.finished-y.finished:x.gate===y.gate?y.s-x.s:y.gate-x.gate)
  .map((r,i)=>'<span class="'+(r===a.rider?'mySki':'')+'"><b>0'+(i+1)+'　'+pilotNames[r.bike.rider]+'</b><small>'+
   (r.finished?fmtTime(Math.round(r.finished*1000)/1000):'还差 '+meters(Math.max(0,a.c!.total-r.s)))+'</small></span>').join('')+'</div>':''
 const nextId=(a.id+1)%4
 const time=a.stunt?'90 s':fmtTime(Math.round(a.now*1000)/1000)
 const msg=a.stunt?(a.score>=11200?'已收下金标！':'3,100 分铜标，6,900 分银标，11,200 分金标。')+' 跳台之间可以压水起跳，延长连击。':
  (a.laps.length>1?'单圈　'+a.laps.map(fmtTime).join('　/　')+'　':'')+(a.penalty?'归位罚时　+'+a.penalty.toFixed(2)+' s':'全程没有归位')+'　·　'+(a.assisted?'领航':'手动')+'最佳单圈 '+fmtTime(a.assisted?book.lap:book.manualLap)
 return '<div class="ssBook ssFlight waveScore">'+mast(a.name+'　/　'+time)+
  '<div class="ssVerdict"><b>'+a.medal+'</b><span>'+(a.record?'新纪录':'个人最佳')+'　'+best+'</span><b>'+(a.pay?'＋S$ '+a.pay:'')+'</b></div>'+
  ranking+match(a)+'<div class="ssCard">'+stat('极速',round(a.rider.top*3.6)+' km/h')+stat('花式积分',a.score+' 分')+
   stat('最长连击',a.longest+' 次')+stat('最远腾空',a.far.toFixed(1)+' m')+stat('滞空合计',a.hang.toFixed(1)+' s')+
   stat('轻盈落水',a.perfect+' 次')+'</div><p>'+msg+'</p>'+
  (a.reel?challenge('',a.reel,'把这条航迹发给朋友，挑战你的过门时间'):a.racing?'<p>本场成绩已结算，未能生成战书。请在 8 分 12 秒内完赛，尽量减少归位。</p>':'')+
  '<div class="ssBottom">'+again(a)+button('wake-'+nextId,'下一场 →',courseNames[nextId])+button('wakemore','赛事中心','换赛道与模式')+jetty()+'</div></div>'
}
export function waterDesk(g:Game){
 const a=g.wake
 if(a?.finished)return recap(g,a)
 const book=g.profile.wakes
 const coursesHTML=courses.map((q,i)=>{
  const b=book[i]
  return '<article><div><b>'+courseNames[i]+'</b><small>'+meters(q.total)+'　·　'+q.def.laps+' 圈　·　'+q.def.count*q.def.laps+' 门</small>'+
   '<small>领航　'+(b.time?fmtTime(b.time):'—')+'</small><small>手动　'+(b.solo?fmtTime(b.solo):'—')+'</small></div>'+
   '<div>'+button('wake-'+i,'领航','',true)+button('helm-'+i,'手动')+'</div></article>'
 }).join('')
 const log=courses.map((q,i)=>{
  const b=book[i]
  const line=(manual:boolean)=>{
   const record=readLine(manual?b.manualTrace:b.trace)
   if(!record)return ''
   const k=i+(manual?4:0)
   return challenge(String(k),record.code,courseNames[i]+'　'+(manual?'手动':'领航')+' '+fmtTime(record.seconds),button('personal-'+k,'追影','与自己比',true))
  }
  return line(false)+line(true)
 }).join('')
 return '<div class="ssBook waveDesk">'+mast('水上摩托　/　竞速与花式')+
  '<button data-action="resume" class="ssClose" aria-label="关闭">×</button>'+
  '<div class="ssHeading"><b>海峡巡回杯</b><span>三场竞速　·　'+book.slice(0,3).reduce((v,r)=>v+r.wins,0)+' 次夺冠</span></div>'+
  '<section class="ssSky">'+coursesHTML+'</section>'+
  '<p>第一次来？选月贝，按住油门跟着领航过门。喷流加速可以超车，追上白色尾浪再起跳可以补能。全程手动另计纪录。</p>'+
  '<div class="waveFree">'+button('wake-3','90 秒花式赛','领航　·　'+(book[3].score?stuntMedal(book[3].score)+' '+book[3].score+' 分':'八连跳台'),true)+
   button('helm-3','手动花式','自由选台　·　两座交叉台')+button('wake-4','自由玩水','无计时　·　全岛跳台')+'</div>'+
  '<p>按 J 起跳，空中按 X 做飞鱼，松开收身。X 配合左、右或后退，可做桶滚或后空翻。6.85 秒内再次落水，连击加分。</p>'+
  (log?'<div class="ssHeading"><b>我的航迹</b><span>个人最快　·　复制链接与朋友比拼</span></div>'+log:'')+
  '<div class="ssBottom"><span><b>星沙岛西岸</b><small>V 切镜头　·　R 归位　·　F 上岸</small></span>'+jetty()+button('resume',a?'继续比赛':'收起赛程')+'</div></div>'
}

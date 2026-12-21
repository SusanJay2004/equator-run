import {calls,rankFor} from './alarms'
import {badges,liveries,requireStars,routeCount,validShift} from './fireShift'
import {icon} from './icons'
import type {Game} from './game'
import {cash} from './hud'
import {clock,fmtTime,pad} from './math'

export function emberEntry(hash:string){
 const q=/^#ember(?:=(\d{1,2}))?$/.exec(hash)
 if(!q)return -1
 const n=Number(q[1]??1)-1
 return validShift(n)?n:-1
}
const button=(action:string,label:string,cls='',disabled=false)=>
 '<button type="button" data-action="fb-'+action+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
const stars=(rank:number)=>'<span class="fbStars">'+'★'.repeat(rank)+'<i>'+'☆'.repeat(3-rank)+'</i></span>'
export function fireAd(g:Game){
 const b=g.profile.dispatch
 return '<article class="fbAd"><div><small>SWIFT 42　 /　'+badges(b)+' ★</small><h3>火线来电</h3>'+
 '<p>开云梯车穿过闹市。扑灭窗口的火，把吊篮送到阳台边，接回最后一位街坊。</p>'+
 button('desk','查看警情 '+icon('next',16),'fbPrimary',g.online)+
 (g.dispatch?button('back','继续出勤'):button('station',icon('pin',15)+' 去消防局','',g.inRun||g.online))+'</div></article>'
}
const cover=(n:number)=>'<div class="fbImage"><div class="fbBadge"><b>42</b><small>SWIFT<br>RESCUE</small></div>'+
 '<div class="fbInk"><small>STRAITS FIRE &amp; RESCUE</small><h2>火线来电</h2><b>中央消防局　/　雨燕 42</b></div>'+
 '<span class="fbTotal">'+icon('star',16)+' '+n+' / '+(6*routeCount)+'</span></div>'

function paint(g:Game,n:number){
 const b=g.profile.dispatch
 return '<div class="fbPaint"><small>车身</small>'+liveries.map((l,i)=>button('paint'+i,
  '<i style="background:'+['#fa4a2f','#3678bd','#f1c570'][i]+'">'+(i===b.paint?icon('check',13):'')+'</i>'+
  (n<requireStars[i]?requireStars[i]+' ★':l),b.paint===i?'on':'',n<requireStars[i])).join('')+'</div>'
}

export function fireMenu(g:Game){
 const id=g.dispatchId,storm=id>=routeCount,i=id%routeCount,c=calls[i],b=g.profile.dispatch,r=g.serviceCard,n=badges(b)
 const light=clock(c.time[0]+(storm?10.827:0)),par=c.par+(storm?3:0)
 const head='<header><div><small>'+icon('wave',15)+'　'+(r?'AFTER ACTION':'RADIO LOG')+'</small>'+
  '<h3>'+(r?'归队简报':'值班调度台')+'</h3></div>'+button('back',icon('close',15)+(g.dispatch?'继续出勤':g.byWatch?'到站外':'返回'),'fbClose')+'</header>'
 const plaque='<div class="fbBody">'+head
 if(r){
  const unlock=liveries.filter((_,i)=>n-r.gain<requireStars[i]&&n>=requireStars[i])
  const meta=(label:string,value:string|number)=>'<div><small>'+label+'</small><b>'+value+'</b></div>'
  return cover(n)+plaque+'<div class="fbReport"><div class="fbSuccess"><div><small>'+(storm?'季风暴雨':'日常出勤')+'　/　'+c.district+'</small><h2>'+c.title+'</h2>'+stars(r.stars)+'</div>'+
   '<strong>'+r.score+'<small>分</small></strong></div>'+
   '<div class="fbStats">'+meta(r.quickest?'用时 · 新纪录':'用时',fmtTime(r.time/1000))+meta('救援',r.success+' / '+c.seats.length)+meta('车身碰撞',r.bumps)+
   meta('命中水量',100-r.waste+'%')+meta('车辆复位',r.resets)+meta('获得奖金',cash(r.money))+'</div>'+
   '<p>“'+c.reply+'” <b>　— '+c.person+'</b></p>'+
   '<small>'+(unlock.length?'解锁新涂装　'+unlock.join(' / '):r.gain?'获得 '+r.gain+' ★　共 '+n+' ★':'最佳 '+r.best+' 分　最快 '+fmtTime(b.fast[id]/1000))+'</small></div>'+
   paint(g,n)+'<footer>'+button('retry',icon('retry',15)+' 再来一次')+button('list','调度台')+button('next','下一单 '+icon('next',17),'fbPrimary')+'</footer></div>'
 }
 const rows=calls.map((a,j)=>{
  const k=j+(storm?routeCount:0),t=b.fast[k]
  return button('call'+k,'<em>'+pad(j+1)+'</em><strong>'+a.title+'</strong><span>'+a.district+
   '</span><time>'+(t?fmtTime(t/1000):'—')+'</time>'+stars(rankFor(b.scores[k])),i===j?'active':'')
 }).join('')
 return cover(n)+plaque+'<div class="fbTabs">'+button('clear',icon('clock',16)+' 日常出勤',!storm?'on':'')+
  button('storm',icon('rain',17)+' 季风暴雨',storm?'on':'')+'</div>'+
  '<div class="fbRows">'+rows+'</div>'+
  '<div class="fbIntel"><b>'+light+'　'+c.building+'</b><span>'+c.heat.length+' 处火点　'+c.seats.length+' 趟　目标 '+par+' 秒</span>'+
  '<p>'+c.message+'</p></div>'+paint(g,n)+
  '<footer><small>'+(storm?'风力增强，余火会复燃':'可辅助驾驶，也可手动接管')+'</small>'+
  button('go',(g.dispatch&&id===g.dispatch.track?'重新出勤':'立即出勤')+' '+icon('next',17),'fbPrimary')+'</footer></div>'
}

export function deskKey(g:Game,k:string){
 const id=g.dispatchId,s=id%routeCount,off=id-s
 if(k==='Escape'||k==='KeyF')return 'back'
 if(k==='Enter'||k==='Space')return g.serviceCard?'next':'go'
 if(k==='KeyR'&&g.serviceCard)return 'retry'
 if(k==='Tab')return g.serviceCard?'list':off?'clear':'storm'
 if(k==='ArrowRight'||k==='KeyD')return 'storm'
 if(k==='ArrowLeft'||k==='KeyA')return 'clear'
 if(k==='ArrowUp'||k==='KeyW')return 'call'+(off+(s+routeCount-1)%routeCount)
 if(k==='ArrowDown'||k==='KeyS')return 'call'+(off+(s+1)%routeCount)
 if(/^Digit[1-5]$/.test(k))return 'call'+(off+Number(k.at(-1))-1)
 return ''
}

export function deskPick(g:Game,cmd:string){
 const id=g.dispatchId
 if(cmd==='next')g.dispatchId=(id+1)%(routeCount*2)
 else if(cmd==='clear'||cmd==='storm')g.dispatchId=id%routeCount+(cmd==='storm'?routeCount:0)
 else if(cmd.startsWith('call')&&validShift(+cmd.slice(4)))g.dispatchId=+cmd.slice(4)
 else if(cmd.startsWith('paint')){
  const paint=+cmd.slice(5),b=g.profile.dispatch
  if(badges(b)>=requireStars[paint]){b.paint=paint;g.save()}
  return
 }else if(cmd!=='list')return
 g.serviceCard=undefined
}

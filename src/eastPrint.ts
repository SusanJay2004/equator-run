import {marqueeDesk,premiere} from './rivoliDesk'
import {playbill,curtain} from './pearlDesk'
import {poolDesk,medalSheet} from './poolDesk'
import {seedMenu} from './seedMenu'
import {rallyDesk,matchSheet} from './rallyMenu'
import {veloDesk,podium} from './veloMenu'
import {cameraDesk,contactSheet} from './scooterMenu'
import {inlayPrint} from './inlayPrint'
import {cash} from './hud'
import {icon} from './icons'
import type {Game} from './game'
import {clock,dist,meters} from './math'
import {Service,flavorsOf,starCount,starsFor} from './hawker'
import {plates} from './nightMenu'
import {onShift} from './nightOut'
import {eastVisits,findDish,ticket} from './eastTravel'
import cover from '../assets/eastwind.webp'

const stamps=(n:number)=>'<span class="eeStars">'+('★'.repeat(n))+'<i>'+'☆'.repeat(3-n)+'</i></span>'
const image=(i:number)=>'<span class="eePlate" style="--meal:'+(i%3*50)+'% '+(i<3?0:100)+'%"></span>'
export const eeButton=(cmd:string,text:string,cls='',disabled=false)=>'<button type="button" class="eeBtn '+cls+'" data-action="ee-'+cmd+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
export const eeClose=()=>eeButton('back',icon('close',18)+' 返回','eeClose')
export const eeHeading=(small:string,title:string,back=true)=>'<header><div><small>'+small+'</small><h2>'+title+'</h2></div>'+(back?eeClose():'')+'</header>'
export function eastAd(g:Game){
 const s=g.profile.night
 return '<div class="eeAd"><div class="eeCover" style="background-image:url(&quot;'+cover+'&quot;)"></div><div><small>JOO CHIAT　/　KATONG</small><h3>如切与加东</h3><p>坤成路的彩窗、灯笼下的宵夜。<br>食单 '+flavorsOf(s)+' / 6　厨艺 '+starCount(s)+' / 18</p>'+
 '<div>'+eeButton('guide','东岸手册','eePrimary',g.inRun||g.online)+eeButton('to0','去坤成路','',g.inRun||g.online)+'</div></div></div>'
}
function guide(g:Game){
 return '<div class="eeGuide"><div class="eeCover" style="background-image:url(&quot;'+cover+'&quot;)"><div><b>EAST<br>COAST</b><small>01° 18′ N　•　SINGAPORE</small></div></div><div class="eeSheet">'+
 eeHeading('EAST COAST　/　'+clock(g.hour),'加东慢游')+
 '<div class="eeLocations">'+eastVisits.map((q,i)=>'<div><button data-action="ee-to'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b><span><strong>'+q.name+'</strong><small>'+q.area+'</small></span><span>'+meters(dist(q,g.p))+'　'+icon('next',13)+'</span></button><button class="eePin" data-action="ee-pin'+i+'" aria-label="导航至'+q.name+'">'+icon('pin',18)+'</button></div>').join('')+'</div>'+
 '<footer>点图钉导航'+eeButton('ride','边车摄影','eeSmall')+eeButton('menu','六味夜市 '+flavorsOf(g.profile.night)+'/6','eeSmall')+'</footer></div></div>'
}
function fairMenu(g:Game){
 const s=g.profile.night
 return '<section class="eeSheet">'+eeHeading('PASAR MALAM　/　'+clock(g.hour)+'　·　'+cash(g.profile.money),'狮城夜市')+
 '<p>选菜后跟着路线去取餐口。<b>六味集齐，奖励 S$ 860。</b></p>'+
 '<div class="eeGrid">'+plates.map(([cn,en,cost],i)=>{
  const q=findDish(g.p,g.hour,i)!
  return '<button data-action="ee-find'+i+'">'+image(i)+
   '<span class="eeStamp">'+(s.tastes&1<<i?'尝过':ticket(q.i))+'</span>'+
   '<span class="eeDetail"><small>'+en+'</small><span><strong>'+cn+'</strong><b>S$ '+cost+'</b></span>'+
   '<span>'+stamps(starsFor(s.delivered[i]))+'<i>'+meters(dist(g.p,q.receipt))+'　'+icon('next',12)+'</i></span></span></button>'
 }).join('')+'</div><footer><span>已尝 '+flavorsOf(s)+' / 6　·　厨艺 '+starCount(s)+' / 18</span>'+eeButton('guide','东岸手册','eeSmall')+'</footer></section>'
}
function meal(g:Game){
 const e=g.east,q=e.row,i=q.dish,s=g.profile.night
 const [cn,en,price]=plates[i],closed=!onShift(q.i,g.hour)
 const t=closed?'这档打烊了。值夜的摊主还开着火，换一家吧。':e.receipt||'刚出锅的，趁热吃。吃饱了再开车，氮气回充更快。'
 return '<div class="eeMeal"><div class="eeServing">'+image(i)+'<div><small>PASAR MALAM　/　'+ticket(q.i)+'</small><h2>'+cn+'</h2><b>'+en+'</b></div></div><div class="eeSheet">'+
 '<header><div><small>狮城夜市　/　'+cash(g.profile.money)+'</small><h3>已尝 '+flavorsOf(s)+' / 6</h3></div>'+eeClose()+'</header><p class="eeReceipt">'+t+'</p>'+
 (closed?eeButton('find'+i,'去值夜的摊头','eePrimary'):eeButton('eat',e.receipt?'已点餐':(s.tastes&1<<i?'再来一份':'来一份')+'　·　S$ '+price,'eePrimary',!!e.receipt||g.profile.money<price))+
 '<div class="eeRush"><header><h3>晚市大排档</h3>'+stamps(starsFor(s.delivered[i]))+'</header>'+
 '<p>48 秒看管三口灶。火候进绿区时，按 <b>1 / 2 / 3</b> 或点灶台。命中金线得高分，四步上桌。</p>'+
 '<small>4 / 8 / 14 份得星　·　最高 '+s.best[i].toLocaleString('en-US')+'</small></div>'+
 eeButton('begin','帮厨开火　↵','eeFire',closed)+eeButton('menu','查看六味食单','eeSmall')+'</div></div>'
}
function result(g:Game,a:Service){
 const t=a.served>=14?'三炉齐旺':a.served>=8?'掌勺好手':a.served>=4?'出师啦':'再练一轮'
 return '<section class="eeSheet eeSettle">'+eeHeading('PASAR MALAM　/　'+ticket(g.east.id)+'　·　'+plates[a.dish][0],t)+
 '<div class="eeTotal">'+stamps(a.stars)+'<strong>'+a.score.toLocaleString('en-US')+'</strong><small>'+(a.record?'新纪录　·　':'')+'收入 + S$ '+a.pay+'</small></div>'+
 '<div class="eeStats">'+['上桌','精准','最高连击','失手'].map((n,i)=>'<div><b>'+[a.served,a.perfect,a.chain,a.mistakes][i]+'</b><small>'+n+'</small></div>').join('')+
 '</div><footer>'+eeButton('menu','六味食单')+eeButton('begin','再开一轮　↵','eeFire')+'</footer></section>'
}
function rush(g:Game,a:Service){
 if(a.finished)return result(g,a)
 return '<section class="eeSheet eeShift"><header><div><small>PASAR MALAM　·　'+ticket(g.east.id)+'</small><h3>晚市大排档</h3></div>'+
 '<div class="eeLive"><b id="eeSeconds">48.0</b><span>上桌 <b id="eePortions">0 / 4</b></span><span><b id="eeScore">0</b> 分</span></div>'+
 eeButton('pause',a.running?'暂停':'继续','eeSmall')+'</header>'+
 '<div class="eeRanges">'+a.stations.map((h,j)=>'<button class="eeHob" data-action="ee-hit'+j+'" id="eeHob'+j+'">'+
 '<span class="eeOrder">'+image(h.dish)+'<b>'+(j+1)+'</b><em></em><i></i></span><strong></strong>'+
 '<span class="eeSteps"><i></i><i></i><i></i><i></i></span>'+
 '<span class="eeMeter"><i></i><span></span><b></b></span><span class="eeSmallText"></span></button>').join('')+
 '</div><footer><span>指针进绿区按 1 / 2 / 3　·　金线精准</span><b id="eeCombo">× 1</b></footer>'+
 (!a.running?'<div class="eePause"><h2>暂时歇火</h2>'+eeButton('pause','继续帮厨　↵','eePrimary')+eeButton('leave','放弃本轮')+'</div>':'')+'</section>'
}
const write=(a:Element,s:string)=>{if(a.textContent!==s)a.textContent=s}
export function heatMeters(a:Service){
 const el=(id:string)=>document.getElementById(id)!
 if(!el('eeSeconds'))return
 write(el('eeSeconds'),a.remaining.toFixed(1))
 write(el('eePortions'),String(a.served)+(a.goal?' / '+a.goal:' ★'))
 write(el('eeScore'),a.score.toLocaleString('en-US'))
 write(el('eeCombo'),a.combo+' 连击　× '+a.multiplier.toFixed(2))
 for(const h of a.stations){
  const b=el('eeHob'+h.lane)
  const index=h.dish*4+h.step
  const badge=b.querySelector('em')!
  const bar=b.querySelector<HTMLElement>('.eeMeter')!
  if(b.dataset.step!==String(index)||b.dataset.aim!==String(h.aim)){
   b.dataset.step=String(index);b.dataset.aim=String(h.aim)
   write(b.querySelector('strong')!,plates[h.dish][0])
   b.style.setProperty('--meal',(h.dish%3*50)+'% '+(h.dish<3?0:100)+'%')
   b.querySelector<HTMLElement>('.eePlate')!.removeAttribute('style')
   b.querySelectorAll('.eeSteps i').forEach((v,i)=>{
    v.className=i<h.step?'done':i===h.step?'now':''
    write(v,String(plates[h.dish][i+5]))
   })
   bar.style.setProperty('--heat',100*h.start+'%')
   bar.style.setProperty('--target',100*(h.aim-h.size)+'%')
   bar.style.setProperty('--sweet',200*h.size+'%')
  }
  bar.style.setProperty('--needle',100*h.progress+'%')
  b.classList.toggle('eeGreen',h.hot);b.classList.toggle('eeGold',h.center)
  b.classList.toggle('eeWait',!h.ready)
  write(badge,h.lit>0?h.flash:!h.ready&&h.wait>.86?'新单 '+Math.ceil(h.wait):'')
  badge.classList.toggle('eeRed',h.lit>0&&!h.good)
  write(b.querySelector('.eeSmallText')!,!h.ready?'等候来单':h.center?'正好！':h.hot?'现在按':'准备 · '+h.text)
 }
}
export function eastPrint(g:Game){
 const e=g.east
 if(e.page==='film')return marqueeDesk(g)
 if(e.page==='premiere'&&e.reels[e.id])return premiere(g)
 if(e.page==='pearl')return playbill(g)
 if(e.page==='curtain'&&e.review)return curtain(g)
 if(e.page==='pool')return poolDesk(g)
 if(e.page==='medal'&&e.poolCard)return medalSheet(g)
 if(e.page==='seeds')return seedMenu(g)
 if(e.page==='court')return rallyDesk(g)
 if(e.page==='award'&&e.match)return matchSheet(g)
 if(e.page==='velo')return veloDesk(g)
 if(e.page==='podium'&&e.lastRace)return podium(g)
 if(e.page==='ride')return cameraDesk(g)
 if(e.page==='album'&&e.roll)return contactSheet(g)
 if(e.page==='inlay')return inlayPrint(g)
 if(e.page==='menu')return fairMenu(g)
 if(e.page==='meal')return meal(g)
 if(e.page==='kitchen'&&e.service)return rush(g,e.service)
 return guide(g)
}

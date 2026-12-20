import {eeButton,eeHeading} from './eastPrint'
import type {Game} from './game'
import {acts} from './pearlShow'
import pearl from '../assets/pearl-tide.webp'

function stars(n:number){return '<span class="ptStars">'+'★'.repeat(n)+'<i>'+'☆'.repeat(3-n)+'</i></span>'}
export function playbill(g:Game){
 const b=g.profile.bill
 return '<div class="ptBill"><aside style="--drop:url('+pearl+')"><small>PEARL　/　PUPPET THEATRE</small><h2>龙珠过海</h2><p>用鼠标、手指或方向键操龙，把龙头移到明珠上。光圈收拢时敲一下，合拍可得满分。</p>'+
 '<p>单人　空格 自动选乐器<br>双人　WASD 操龙<br>J 红珠敲鼓　K 青珠击钹</p></aside>'+
 '<section class="eeSheet">'+eeHeading('珍珠戏台　/　今晚开锣','点一出戏')+
 '<div class="ptTickets">'+acts.map((q,i)=>'<section style="--seal:'+q.colour+'"><button data-action="ee-puppet'+i+'"><strong>'+q.part+'</strong>'+
 '<span><small>0'+(i+1)+'　'+q.bpm+' BPM　'+Math.round(240*q.bars/q.bpm)+' 秒</small><b>'+q.name+'　'+stars(b.stars[i])+'</b><p>'+q.tip+'</p></span></button>'+
 '<div>'+eeButton('puppet'+(i+3),'同机双人','eeSmall')+'<small>最高 '+b.best[i]+'%</small></div></section>').join('')+
 '</div><p>单人只追珠也有分。双人共用键盘，第二人要按对鼓点。连续接珠 8 次，台上放焰火。</p>'+
 '<footer><span>最长连击　'+b.chain+'</span><div>'+eeButton('guide','东岸手册','eeSmall')+eeButton('puppet6','自由排练','eePrimary')+'</div></footer></section></div>'
}
export function curtain(g:Game){
 const a=g.east.review!,q=acts[a.id],held=a.log.filter(v=>v.hit)
 const top=a.stars===3?'满堂彩':a.stars===2?'好身段':a.stars===1?'稳稳收场':'再练一遍'
 const tempo=!held.length?'敲乐器能拿更高分。':Math.abs(a.offset)<23?'跟得很稳。':a.offset>0?'下一场稍早一点敲。':'等光圈再小一些。'
 return '<section class="eeSheet ptReview">'+eeHeading('珍珠戏台　/　'+q.name+'　'+(a.duet?'双人':'单人'),top+'　'+stars(a.stars))+
 '<div class="ptPoints"><strong>'+a.points+' <small>/ '+a.max+'</small></strong><b>连击 '+a.chain+'　个人最高 '+a.best+'%</b></div><div class="ptNotation">'+
 a.log.map(s=>'<i class="pt-'+s.type+'" title="'+(s.i+1)+'　+'+s.gain+'"></i>').join('')+'</div>'+
 '<div class="ptBox">'+[['perfect','合拍',a.perfect],['right','跟上',a.right],['catch','接珠',a.catch],['lost','错过',a.lost]].map(([k,n,v])=>'<span><i class="pt-'+k+'"></i>'+n+' <b>'+v+'</b></span>').join('')+'</div>'+
 '<p>'+(held.length?'敲击平均偏差 '+a.timing+' 毫秒。':'')+tempo+(a.medal?'　首次摘星的奖金已结算。':a.record?'　刷新个人纪录。':'')+'</p>'+
 '<footer><strong>S$ +'+a.reward.toLocaleString('en-US')+'</strong><div>'+eeButton('pearl','换曲','eeSmall')+eeButton('puppet'+(a.id+(a.duet?3:0)),'安可','eePrimary')+'</div></footer></section>'
}

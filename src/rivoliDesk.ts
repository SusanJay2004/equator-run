import {eeButton,eeHeading} from './eastPrint'
import type {Game} from './game'
import {marquee,laurels,completeTrilogy,credits,call} from './marquee'
import {moonTime,cueSheet} from './marquee'
import {studioTrack} from './studioRoad'
import {fmtTime} from './math'
import {canPrint} from './printRoom'
import triptych from '../assets/rivoli.webp'

const stars=(n:number)=>'<span class="rvStar">'+'★'.repeat(n)+'<em>'+'☆'.repeat(3-n)+'</em></span>'
const plate=(id:number)=>'<span class="rvPoster" style="--film:'+id*50+'%"></span>'
const studio=(name:string)=>'<section class="eeSheet '+name+'" style="--posters:url(&quot;'+triptych+'&quot;)">'
const length=(i:number)=>Math.round(i===2?moonTime:studioTrack(i).duration)
export function marqueeDesk(g:Game){
 const card=g.profile.marquee,owned=completeTrilogy(card)
 const ready=card.best.filter(q=>laurels(q)>0).length
 const current=g.east.id
 return studio('rvStudio')+eeHeading('RIVOLI PICTURES　/　1968','丽华戏院　·　选片开拍')+
 '<div class="rvFeature">'+marquee.map((q,i)=>{
  const r=g.east.reels[i],score=card.best[i]
  return '<article class="'+(i===current?'rvPick':'')+'"><button data-action="ee-film'+i+'" aria-label="开拍'+q.name+'">'+plate(i)+
  '<div><small>0'+(i+1)+'　'+q.role+'　/　'+length(i)+' 秒</small><h3>'+q.name+'　'+stars(laurels(score))+'</h3><p>'+q.story+'</p>'+
  '<b><span>'+Number(i+1)+'</span> 开拍　<i>↗</i></b></div></button><aside><small>最高 '+score+' 分　·　'+card.prints[i]+' 次</small>'+
  (r?eeButton('result'+i,'本场回看','eeSmall'):'')+'</aside></article>'
 }).join('')+
 '</div><div class="rvKeys">A / D 左右　·　空格动作　·　W / S 调速　·　天台可由第二人用 J K L 切镜</div>'+
 '<footer><span>'+(owned?'三部片都已杀青　·　凭票免费借用片场跑车':'每部片达到 43 分，解锁星辰 68 跑车　'+ready+' / 3')+'</span><div>'+
 eeButton('guide','东岸手册','eeSmall')+eeButton('hire68','借星辰 68','eePrimary',!owned)+'</div></footer></section>'
}
export function premiere(g:Game){
 const e=g.east,a=e.reels[e.id]!,q=marquee[e.id],list=cueSheet(e.id)
 const own=completeTrilogy(g.profile.marquee),next=(e.id+1)%3
 const miss=a.events.filter(v=>!v.grade)
 const high=a.grade>a.before
 const awarded=a.stars>0
 const clips=canPrint()
 const text=e.receipt||'回看保留在本次游戏里。'+(clips?'保存将重放并检查成片，耗时随设备而异。请保持窗口可见。':'此浏览器可以回看，暂不支持保存视频。')
 const later=a.events.filter((v,i)=>v.delta>.127&&!list[i].hold&&v.grade)
 const hint=miss.length?'下次留意第 '+(a.events.indexOf(miss[0])+1)+' 镜的「'+call[list[a.events.indexOf(miss[0])].cue]+'」。':later.length>4?'点按镜头略早一点会更准。':''
 const button=(v:number)=>'film'+(e.id+v)
 return studio('rvFinal')+plate(e.id)+'<section>'+eeHeading('RIVOLI　/　'+q.title+'　·　'+q.star,q.name+'　'+stars(a.stars))+
 '<div class="rvScore"><strong>'+a.grade+' <small>/ 100</small></strong><b>'+(high?'刷新纪录':'最高 '+Math.max(a.grade,a.before))+'　·　S$ +'+a.award.toLocaleString('en-US')+'</b></div>'+
 '<div class="rvFrames">'+a.events.map((v,i)=>'<i class="'+(v.grade>=95?'gold':!v.grade?'lost':'')+'" title="'+fmtTime(v.t)+'　'+call[list[i].cue]+'　'+v.grade+'"></i>').join('')+'</div>'+
 '<p>完成 '+(list.length-miss.length)+' / '+list.length+' 镜　·　精彩 '+a.perfect+' 镜　'+hint+'<br>'+credits[e.id][awarded?0:1]+'</p>'+
 '<div class="rvWatch">'+[3,6].map((k,i)=>'<div>'+eeButton(button(k),i?'放映全片':'精彩剪辑','eeSmall')+
 (clips?eeButton('record'+(e.id+k),i?'保存全片':'保存短片','eeSmall'):'')+'</div>').join('')+'</div>'+
 '<p id="printNote">'+text+'</p><footer><span>'+(a.finale?'解锁星辰 68！':'')+'</span><div>'+eeButton('film','选片','eeSmall')+
 eeButton(button(0),'再拍','eeSmall')+(own?eeButton('hire68','借星辰 68','eePrimary'):eeButton('film'+next,'下一部','eePrimary'))+'</div></footer></section></section>'
}

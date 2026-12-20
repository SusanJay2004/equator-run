import {eeButton,eeHeading} from './eastPrint'
import type {Game} from './game'
import {clock} from './math'
import {laneColors,meets,mine,names,swimTime} from './shortCourse'

function crest(){
 const wave=(h:number)=>'<path d="M8 '+h+'q14 -12 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0"/>'
 return '<svg viewBox="0 0 240 175" aria-hidden="true"><circle cx="141" cy="77" r="68" fill="#ffc34d"/>'+
 '<g stroke="#ff8451" stroke-width="5" opacity=".83"><path d="M141 80H73m141 14H77m122 14H83m108 13h-90"/></g>'+
 '<path d="M19 114l87-35 32 7 62-13c6-1 12 4 4 7l-66 27-41-3-57 22z" fill="#f7f6d8"/>'+
 '<g stroke="#f7f6d8" fill="none" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M106 86L76 50l51-8 14 4"/></g>'+
 '<circle cx="149" cy="72" r="17" fill="#0c263d"/><path d="M131 69a18 18 0 0 1 32-9l-27 17" fill="#fffde2"/>'+
 '<g fill="none" stroke-width="8" stroke-linecap="round" stroke="#62efed">'+wave(119)+wave(141)+wave(162)+'</g></svg>'
}
export function poolDesk(g:Game){
 const b=g.profile.aquatic
 return '<section class="aqDesk"><aside><small>CORAL　/　SWIM CLUB</small><h2>珊瑚泳会</h2>'+crest()+
 '<p>空格就位，发令再按一次起跳。等对应按键变绿，左右手交替划水。抢跳会延迟出发。</p>'+
 '<p>J 左划　K 右划　L 切换冲刺<br>空格 起跳或蹬壁　V 切换视角</p></aside>'+
 '<section class="eeSheet">'+eeHeading('SHORT COURSE　/　25 M','六道短池赛')+
 '<p>你戴黄色泳帽，在第 3 道。触壁前按下蹬壁，转身就能抢先半个身位。</p>'+
 '<div class="aqList">'+meets.map((m,i)=>'<button data-action="ee-splash'+i+'"><b>'+m.label+'</b><span><small>0'+(i+1)+'　'+clock(m.hour)+'　'+(b.times[i]?'最佳 '+swimTime(b.times[i])+' 秒':'首名 S$ '+m.bonus)+'</small><strong>'+m.name+(b.wins[i]?'　★':'')+'</strong><p>'+m.tip+'</p></span></button>').join('')+
 '</div><footer><span>最长精准连划 '+b.streak+'　完美蹬壁 '+b.turns+'</span>'+eeButton('guide','东岸手册','eeSmall')+'</footer></section></section>'
}
export function medalSheet(g:Game){
 const b=g.east.poolCard!,m=meets[b.event]
 const order=b.times.map((t,id)=>({t,id})).sort((a,c)=>a.t-c.t)
 const t=b.times[mine]
 return '<section class="eeSheet aqCard">'+eeHeading('CORAL　/　'+m.label+'　'+m.name,'第 '+b.rank+' 名　'+swimTime(t)+' 秒')+
 '<div class="aqRoster"><div>'+order.map(({id,t},i)=>'<div class="'+(id===mine?'aqYou':'')+'"><b>0'+(i+1)+'</b><i style="background:#'+laneColors[id].toString(16).padStart(6,'0')+'"></i><span>'+names[id]+'</span><b>'+swimTime(t)+'</b></div>').join('')+
 '</div><aside><small>分段用时　/　秒</small>'+b.splits.map((n,i)=>'<p><span>第 '+(i+1)+' 趟</span><b>'+swimTime(n-(b.splits[i-1]||0))+'</b></p>').join('')+
 '<p><span>'+(b.falseStart?'抢跳延迟':'起跳反应')+'</span><b>'+b.reaction.toFixed(3)+'</b></p><p><span>个人纪录</span><b>'+swimTime(g.profile.aquatic.times[b.event])+'</b></p></aside></div>'+
 '<p>'+(b.record?'刷新个人纪录　':'')+(b.first?'首胜奖励已计入　':'')+'精准划水 '+b.perfect+' 次　最长连划 '+b.best+'　完美蹬壁 '+b.walls+' 次</p>'+
 '<footer><strong>S$ +'+b.prize.toLocaleString('en-US')+'</strong><div>'+eeButton('pool','换项目','eeSmall')+eeButton('splash'+b.event,'再来一场','eePrimary')+'</div></footer></section>'
}

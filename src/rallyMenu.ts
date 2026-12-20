import {eeButton,eeHeading} from './eastPrint'
import type {Game} from './game'
import {meetings} from './rally'
import {clock} from './math'

function mask(){
 return `<svg viewBox="0 0 250 190" role="img" aria-label="球场和一枚白色羽毛球">
 <g transform="translate(14 16) skewX(-11)" stroke="#8dfae4" stroke-width="1.9" fill="#10766e">
 <path d="M33 9h195v156H33z"/>
 <path d="M33 25h195M33 149h195M46 9v156M215 9v156M46 87h169M97 9v156M164 9v156" fill="none"/>
 <path d="M130 9v156" stroke-dasharray="2 3"/></g>
 <g transform="rotate(-38 136 108)">
 <ellipse cx="122" cy="151" rx="37" ry="9" fill="#05283e" opacity=".79"/>
 <path d="M111 113L74 26l8-7 13 3 9-7 12 4 9-8 11 8 15-6 6 10 14-3 6 9-35 84z" stroke="#ffface" stroke-width="4" fill="#f8f3d8"/>
 <path d="M114 109L93 29m30 80-9-85m18 85 5-85m2 84 18-77" stroke="#99a99b" stroke-width="4"/>
 <path d="M117 109l-2-14h23l-1 14z" fill="#173544"/>
 <path d="M102 99h49v19a24.5 24.5 0 0 1-49 0z" fill="#efffdb" stroke="#092834" stroke-width="3"/>
 <path d="M103 110h47" fill="none" stroke="#f17736" stroke-width="10"/>
 </g></svg>`
}
export function rallyDesk(g:Game){
 const b=g.profile.swings,inside=g.east.id
 return '<div class="rbDesk"><section><small>KAKI　/　RACQUET CLUB</small><h2>邻里球局</h2>'+mask()+
 '<p>自动跑位，来球时选一拍。接近金色区再出手更准，球低时不要硬扣。</p>'+
 '<p>J 高远　K 吊球　L 扣杀<br>A / D 左右瞄准　W 深　S 短</p></section>'+
 '<div class="eeSheet">'+eeHeading('RESIDENTS’　CUP　/　'+b.won.filter(n=>n>0).length+' OF 3','街坊挑战杯')+
 '<p>先到 5 或 7 分。平分后领先两分胜，最多加两分。得分方发球。</p><div class="rbDraw">'+
 meetings.map((q,i)=>'<div class="'+(inside===i?'rbHere':'')+'"><button data-action="ee-serve'+i+'">'+
 '<small>'+['初级','进阶','高手'][i]+'　'+clock(q.hour)+'　'+q.court+'</small><strong>'+q.name+'　<small>'+(b.games[i]?b.won[i]+' 胜 / '+b.games[i]+' 局　最长 '+b.best[i]+' 拍':(i===0?5:7)+' 分制　'+(i===inside?'本场':'单打'))+'</small></strong><p>'+q.bio+'</p></button>'+
 eeButton('serve'+(i+3),'同机双人','eeSmall')+'</div>').join('')+'</div>'+
 '<footer><span>双人共用键盘，第二位用方向键和 1 / 2 / 3。</span>'+eeButton('guide','东岸手册','eeSmall')+'</footer></div></div>'
}
export function matchSheet(g:Game){
 const row=g.east.match!,id=row.id,versus=meetings[id],me=row.pair?'玩家一':'林岚',name=row.pair?'玩家二':versus.name
 const winner=row.winner===0?me:name
 return '<section class="eeSheet rbSheet">'+eeHeading(versus.court+'　/　'+(row.pair?'双人赛':'挑战杯'),winner+'获胜')+
 '<div class="rbCard"><span>'+me+'</span><strong>'+row.score[0]+' – '+row.score[1]+'</strong><span>'+name+'</span></div>'+
 '<div class="rbHistory">'+row.history.map((n,i)=>'<span class="'+(n?'rbAway':'')+'">'+(i+1)+'</span>').join('')+'</div>'+
 '<p>每球得分　<span>'+me+'</span>　<span>'+name+'</span></p>'+
 '<div class="rbFigures">'+[['总拍数',row.total],['最长回合',row.longest+' 拍'],[me+'完美回球',row.perfect],[me+'扣杀',row.smash?row.smash+' km/h':'—']].map(([q,r])=>'<div><small>'+q+'</small><b>'+r+'</b></div>').join('')+'</div>'+
 '<p>失误　'+me+' '+row.errors[0]+'　'+name+' '+row.errors[1]+'　'+(row.first?'首次获胜奖励已计入。':'')+'</p>'+
 '<footer><strong>'+(row.pair?'同机友谊赛':'奖金 S$ '+row.reward.toLocaleString('en-US'))+'</strong><div>'+eeButton('court','换场','eeSmall')+eeButton('serve'+(id+(row.pair?3:0)),'再打一场','eePrimary')+'</div></footer></section>'
}

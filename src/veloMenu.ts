import {eeButton,eeHeading} from './eastPrint'
import type {Game} from './game'
import {icon} from './icons'
import {clock} from './math'
import {races,jerseys} from './peloton'

const hex=(c:number)=>'#'+c.toString(16).padStart(6,'0')
const time=(ms:number)=>(ms/1000).toFixed(3)+' s'
const stars=(n:number)=>'★'.repeat(n)+'☆'.repeat(3-n)
const gold=['65.28 秒内冲线','夺冠且跟车 5.9 秒','夺冠且拿到 21 分']
const crest=(i:number)=>{
 const j=jerseys[i]
 return `<svg class="ecJersey" viewBox="0 0 280 246" aria-label="${j.cn}骑行服" fill="none" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="folds" x1="0" x2="1" y1=".4" y2=".54"><stop stop-color="#071744" stop-opacity=".42"/><stop offset=".35" stop-color="white" stop-opacity=".12"/><stop offset=".68" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#000e25" stop-opacity=".54"/></linearGradient>
 <path id="cut" d="M104 22l5-11h62l6 11 55 16q14 3 19 25l17 52-45 16-15-32 3 123q-55 22-142 1l4-124-15 32-46-16 18-52q6-22 19-25z"/>
 <clipPath id="cloth"><use href="#cut"/></clipPath>
 </defs>
 <g transform="rotate(7 142 120)">
 <use href="#cut" transform="translate(4 8)" fill="#061229" opacity=".36"/>
 <use href="#cut" fill="${hex(j.top)}"/>
 <g clip-path="url(#cloth)">
 <path d="M0 53h280v37H0zm64 157h155v30H64zM103 9h76v17l-78 1z" fill="${hex(j.panel)}"/>
 <path d="M0 95h280M0 100h280M108 20h65M64 216h151" stroke="#fff" stroke-width="2.5"/>
 <path d="M176 23l36 65m-109-65L68 88m5 7l-3 115 12-95zM208 95l-3 112-10-93" stroke="#122038" stroke-opacity=".25" fill="#071645" fill-opacity=".14"/>
 <path d="M0 101l72 26m136 0 72-26" stroke="${hex(j.panel)}" stroke-width="18"/>
 <path d="M0 98l72 26m136 0 72-26" stroke="#fff" stroke-width="4"/>
 <use href="#cut" fill="url(#folds)"/>
 </g>
 <text x="140" y="79" fill="${hex(j.top)}" text-anchor="middle" style="font:italic 900 24px Arial">EAST</text>
 <path d="M92 117h95v72H92z" fill="#fff6df" stroke="#102d37" stroke-width="1.5"/>
 <text x="139" y="172" fill="#071a29" text-anchor="middle" style="font:italic 1000 57px Arial">${j.bib}</text>
 <g fill="#94876b"><circle cx="98" cy="123" r="2"/><circle cx="181" cy="123" r="2"/><circle cx="98" cy="183" r="2"/><circle cx="181" cy="183" r="2"/></g>
 </g></svg>`
}
export function veloDesk(g:Game){
 const b=g.profile.rides
 return '<div class="ecMeet"><section><div><small>EAST　COAST　/　72</small><h2>海风车社</h2></div>'+crest(b.kit)+
 '<div><small>ALBATROSS　72　/　'+jerseys[b.kit].cn+'</small><div class="ecKits">'+jerseys.map((q,i)=>
 '<button data-action="ee-kit'+i+'" aria-label="'+q.cn+'" title="'+q.cn+'" aria-pressed="'+(b.kit===i)+'" style="--shirt:'+hex(q.top)+';--trim:'+hex(q.panel)+'"></button>').join('')+
 '</div>'+eeButton('tour','免费借车　↗','ecStart')+'</div></section><div class="eeSheet">'+
 eeHeading('EAST COAST GRAND PRIX　 /　 754 M','海堤公路赛')+
 '<p>按住前进踩踏，左右变线。冲刺很耗体力，松开冲刺键或跟车恢复。</p><div class="ecPapers">'+races.map((r,i)=>'<button data-action="ee-bike'+i+'"><span><em>0'+(i+1)+'</em><small>'+clock(r.hour)+'</small></span><span><b>'+r.name+'　<small>'+r.goal+'</small></b><p>'+r.copy+'</p><small>三星 · '+gold[i]+(b.runs[i]?'　'+stars(b.stars[i])+'　'+time(b.best[i]):'')+'</small></span>'+icon('next',19)+'</button>').join('')+
 '</div><footer><span>跟车 '+(b.draft/10).toFixed(1)+' s　·　最高 '+b.points+' 分</span>'+eeButton('guide','东岸手册','eeSmall')+'</footer></div></div>'
}
export function podium(g:Game){
 const r=g.east.lastRace!,ride=races[r.id],points=r.id===2,goal=!r.time?'超时':r.id===0?(r.won?'达标':'完赛'):'第 '+r.rank+' 名'
 return '<section class="eeSheet ecPodium">'+eeHeading(ride.en+'　 /　 '+ride.name,goal+'　'+stars(r.stars))+
 '<div class="ecBest"><div><small>完赛用时'+(r.personal?'　↑ 个人最佳':'')+'</small><b>'+(r.time?time(r.time):'DNF')+'</b></div><div><small>最高车速</small><b>'+r.top+' km/h</b></div><div><small>跟车时间</small><b>'+r.draft.toFixed(1)+' s</b></div></div>'+
 '<div class="ecTable'+(points?' ecPts':'')+'"><div><b>排名</b><b>车手</b>'+(points?'<b>188 m</b><b>393 m</b><b>584 m</b><b>终点 ×2</b><b>总分</b>':'')+'<b>时间</b></div>'+
 r.cards.map(q=>'<div class="'+(q.name==='林岚'?'ecSelf':'')+'"><b>0'+q.rank+'</b><span><i style="background:'+hex(jerseys[q.kit].top)+'"></i>'+q.name+'</span>'+(points?q.prizes.map(n=>'<span>'+n+'</span>').join('')+'<b>'+q.points+'</b>':'')+'<span>'+(q.ms?time(q.ms):'—')+'</span></div>').join('')+'</div>'+
 '<p>三星条件　'+gold[r.id]+(points?'。总分相同按终点先后排序。':'。')+'</p>'+
 '<footer><strong>奖金　S$ '+r.reward.toLocaleString('en-US')+'</strong><div>'+eeButton('velo','换场次','eeSmall')+eeButton('bike'+r.id,'再来一场','eePrimary')+'</div></footer></section>'
}

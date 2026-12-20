import type {Game} from './game'
import {eeButton,eeHeading} from './eastPrint'
import {cash} from './hud'
import {icon} from './icons'
import {clock} from './math'
import {outings,scooterPaint} from './filmRoute'
import {limePaint} from './rattan'
import {glassNames} from './outing'

const names=['斑斓绿','辣椒红','南洋蓝','蔷薇粉','薄荷青','芒果黄']
function stamp(){
 return `<svg class="dScooter" viewBox="0 0 272 181" aria-hidden="true">
 <ellipse cx="129" cy="167" rx="121" ry="7" fill="#073430" opacity=".36"/>
 <g transform="rotate(-6 151 77)" stroke="#152c2e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
 <g fill="#223235"><circle cx="62" cy="135" r="23"/><circle cx="206" cy="135" r="23"/></g>
 <g fill="#f2dcbd" stroke="#fbf1d1"><circle cx="62" cy="135" r="12"/><circle cx="206" cy="135" r="12"/></g>
 <path d="M36 137q-4-37 35-39l33 3 36 37h-36l-10-13-17-6-21 5z" fill="#14272a"/>
 <path d="M55 85q-7-20 69-6l1 20H61zm150-55 25-3m-24 4 9 67m-29-54-16-6-2-12" fill="#853a20"/>
 <ellipse cx="168" cy="21" rx="9" ry="10" fill="#bcd3c4"/>
 <path fill="var(--body)" d="M27 116q5-36 75-32l30 7-16 13q11 20 25 19h23q16 0 25-18l-21-42q-4-12 8-17l30-6 12 49q8 21-5 33l-25 14H99q-19-25-67-9z"/>
 <path fill="#fef3d8" d="M50 101h65l-5 9H39zm145 28-31-67q-6-19 11-25l17-2 8 8-12 9 15 60z"/>
 <path fill="var(--body)" d="M193 112q18-34 47-5l3 10q-22-7-46 10zm-7-84q18-15 30-3v19h-37z"/>
 <ellipse cx="217" cy="32" rx="7" ry="11" fill="#ffeabb"/>
 <path fill="#b4dacc" d="M102 102l-5-31q28-31 50-4l9 37z"/>
 <path fill="#9f4728" d="M37 92V77h53v15zM47 77q1-13 19-10l6 10z"/>
 <path d="M38 101q58-17 118-5l33 10q12 8 7 31l-18 14H64q-34-12-26-50Z" fill="var(--body)"/>
 <path d="M39 110q64-16 150 3l4 9Q145 105 41 126z" fill="#ffe8be" stroke-width="2"/>
 <ellipse cx="106" cy="142" rx="22" ry="24" fill="#1e3333"/><circle cx="106" cy="142" r="13" fill="#f1dbb7"/>
 <path fill="var(--body)" d="M74 135q20-43 55-19l8 13q-24-12-63 6z"/>
 <path d="M162 130l22-1m-23 6h17m-14 5h8" stroke="#ffedce" stroke-width="2"/>
 <circle cx="184" cy="105" r="7" fill="#ffc454"/>
 </g></svg>`
}
export function cameraDesk(g:Game){
 const b=g.profile.outing,q=g.east.roll
 const style='--body:#'+limePaint[b.paint].toString(16).padStart(6,'0')
 return '<div class="dRental" style="'+style+'"><section><div><small>JOO　CHIAT　/　EST.　1964</small><h2>PANDAN</h2><p>東 岸 邊 車 行</p></div>'+stamp()+
 '<div><small>300 CC　 /　 '+names[scooterPaint.indexOf(b.paint)]+'</small><div class="dDyes">'+
 scooterPaint.map((n,i)=>'<button style="background:#'+limePaint[n].toString(16).padStart(6,'0')+'" title="'+names[i]+'" aria-label="'+names[i]+'" data-action="ee-dye'+i+'" aria-pressed="'+(n===b.paint)+'">'+(b.paint===n?icon('check',16):'')+'</button>').join('')+
 '</div>'+eeButton('rent','借车兜风','eeFire')+'</div></section><div class="eeSheet">'+
 eeHeading('PANDAN　PHOTOGRAPHIC　CLUB','边走边拍')+
 '<p>点一卷胶片出发。让车手开，或随时接管。到站自动取景，四张照片冲印成一页。</p>'+
 '<div class="dTrips">'+outings.map((t,i)=>'<button data-action="ee-roll'+i+'"><span><small>0'+(i+1)+'</small>'+clock(t.hour)+'</span><span><b>'+t.name+'</b><small>'+t.en+'　·　'+(b.runs[i]?b.best[i]+' / 400　★ '+b.good[i]+'/4':'S$ '+t.start+' 起')+'</small><p>'+t.copy+'</p></span>'+icon('next',19)+'</button>').join('')+'</div>'+
 '<footer><span>V 四种视角　·　E 切换领航</span>'+eeButton(q?'album':'guide',q?'上次冲印':'东岸手册','eeSmall')+'</footer></div></div>'
}
export function contactSheet(g:Game){
 const q=g.east.roll!
 return '<section class="eeSheet dAlbum">'+eeHeading(outings[q.id].en+'   /   35 MM','冲印室 · '+outings[q.id].name)+
 '<header><strong>'+q.score+' / 400　'+(q.record?'新纪录':'')+'</strong><b>'+(q.safe?'无剐蹭　':'')+'收入 + '+cash(q.money)+'</b></header>'+
 '<div class="dStills">'+q.stills.map((a,i)=>'<button data-action="ee-jpg'+i+'" title="保存照片"><img alt="'+a.name+'" src="'+a.url+'"><b>0'+(i+1)+'　'+a.name+'<small>'+glassNames[a.glass]+'　'+a.score+'</small></b></button>').join('')+'</div>'+
 '<footer><span id="dDownload">点照片保存原图。相册只保留最近一卷。</span><div>'+eeButton('ride','换卷','eeSmall')+eeButton('sheet','整页保存 PNG','eePrimary')+'</div></footer></section>'
}

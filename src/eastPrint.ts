import {marqueeDesk,premiere} from './rivoliDesk'
import {playbill,curtain} from './pearlDesk'
import {poolDesk,medalSheet} from './poolDesk'
import {seedMenu} from './seedMenu'
import {rallyDesk,matchSheet} from './rallyMenu'
import {veloDesk,podium} from './veloMenu'
import {cameraDesk,contactSheet} from './scooterMenu'
import {inlayPrint} from './inlayPrint'
import {icon} from './icons'
import type {Game} from './game'
import {clock,dist,meters} from './math'
import {flavorsOf,starCount} from './hawker'
import {eastVisits,findDish} from './eastTravel'
import cover from '../assets/eastwind.webp'

import {eeButton,eeHeading,meal,rush,fairMenu} from './mealPrint'
export {eeButton,eeHeading,eeClose,heatMeters} from './mealPrint'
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
 if(e.page==='menu')return fairMenu(g,findDish)
 if(e.page==='meal')return meal(g)
 if(e.page==='kitchen'&&e.service)return rush(g,e.service)
 return guide(g)
}

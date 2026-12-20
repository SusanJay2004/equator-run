import type {Game} from './game'
import {challengers,lodgeNames,shellDay} from './shellMatch'
import {eeButton,eeHeading} from './eastPrint'

function carving(){
 const hole=(x:number,y:number,col:number)=>{
  return '<circle cx="'+x+'" cy="'+y+'" r="11" fill="#542823" stroke="#e7b570"/>'+[-1,-2,1,2].map((j,k)=>'<ellipse cx="'+(x+Math.sin(j*1.731+col)*5)+'" cy="'+(y+Math.cos(j*1.731+col)*5)+'" rx="2.7" ry="1.84" fill="'+(k===2?'#fba755':'#fbf1bf')+'"/>').join('')
 }
 return '<svg viewBox="0 0 270 167" aria-label="两排七穴的木制播棋盘" role="img">'+
 '<g transform="translate(8 49) rotate(-14 126 37)"><rect x="0" y="0" width="254" height="73" rx="33" fill="#072631"/>'+
 '<rect x="0" y="-6" width="254" height="69" rx="33" fill="#a1532c" stroke="#ebac58" stroke-width="3"/>'+
 '<rect x="7" y="10" width="25" height="40" rx="12" fill="#114b47" stroke="#ffc057"/>'+
 '<rect x="222" y="10" width="25" height="40" rx="12" fill="#8f2e1c" stroke="#ffc057"/>'+
 Array.from({length:7},(_,i)=>hole(i*26+49,15.5,i)+hole(i*26+49,42.5,18+i)).join('')+
 '</g><g transform="translate(168 131) rotate(26)"><ellipse rx="15" ry="10" fill="#fff0c4"/><ellipse rx="11" ry="3" fill="#964735"/></g><g transform="translate(218 106) rotate(-33)"><ellipse rx="15" ry="10" fill="#fff0c4"/><ellipse rx="11" ry="3" fill="#964735"/></g></svg>'
}
export function seedMenu(g:Game){
 const log=g.profile.cowries,desk=g.east.id
 const buttons=challengers.map((c,i)=>{
  const line=i===4?log.friends+' 局':i===3?log.day>=shellDay()?'今天已解':'已解 '+log.solved+' 题':!log.played[i]?'首胜 +296':log.won[i]+' 胜 / '+log.played[i]+' 局'
  return '<button type="button" data-action="ee-seeds'+(desk*5+i)+'">'+
   '<em>'+(i+1)+'</em><span><b>'+c.name+'</b><small>'+['街坊','熟手','擂主','每日','友谊'][i]+'</small><p>'+c.tip+'</p></span><strong>'+line+'</strong></button>'
 }).join('')
 return '<div class="cgDesk"><section><small>CONGKAK　/　EAST COAST</small><h2>贝壳棋社</h2>'+carving()+
 '<div><p>选下排的一穴，顺时针播贝壳。最后一枚进左边的大库，可以再走一步。</p>'+
 '<p>落在有子的穴就接着播。落在自己的空穴，能把对面那穴一起收入库中。</p></div></section>'+
 '<div class="eeSheet">'+eeHeading('LODGE　0'+(desk+1)+'　/　'+log.won.filter(a=>a>0).length+'　位对手已胜',lodgeNames[desk])+
 '<div class="cgList">'+buttons+'</div><footer>'+eeButton(desk?'west':'east','换到'+lodgeNames[1-desk],'eeSmall')+
 '<span>单手最高 '+log.haul+' 枚</span>'+eeButton('guide','东岸手册','eeSmall')+'</footer></div></div>'
}

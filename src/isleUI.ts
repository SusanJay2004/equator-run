import type {Game} from './game'
import {bookSize,byPlace,mailboxes,postcardStops,stampBit,visits} from './isle'
import {grade} from './soaring'
import {coasts,routeNames,pathLength,tracks} from './wingRoutes'
import {kitchens,tasted} from './tasting'
import {cabins,timetable} from './cable'
import {abs,dist,meters} from './math'

function act(id:string,name:string,sub='',className='',disabled=false){
 return '<button class="ssAction '+className+'" data-action="'+id+'"'+(disabled?' disabled':'')+'><b>'+name+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>'
}
const cover=(tag:string)=>'<header class="ssCover"><span>1° N　/　103° E</span><strong>星沙岛</strong><i>Star Sand</i><em>'+tag+'</em></header>'
const number=(g:Game)=>bookSize(g.profile.passport)+' / '+postcardStops.length
const wingCard=(g:Game)=>{
 const a=g.soar!,id=a.id,best=g.profile.skies[id]
 const time=(a.time).toFixed(2)+' s',name=(a.free?'自由飞行':a.assisted?'领航':'全手动')+'　/　'+a.name
 const gradeText=a.win?a.free?'成功着陆':grade(a.score)+'  '+a.score+' 分':a.error
 const record=a.free?'':a.record?'刷新个人纪录':!a.win?'':(a.assisted?'领航最高　'+best.score:'手动最高　'+best.solo)+' 分'
 const m=(title:string,v:string)=>'<span><small>'+title+'</small><b>'+v+'</b></span>'
 return '<div class="ssBook ssFlight">'+cover(name)+
  '<div class="ssVerdict"><b>'+gradeText+'</b><span>'+record+'</span><b>'+(a.pay?'＋S$ '+a.pay:'')+'</b></div>'+
  '<div class="ssCard">'+m('航程',Math.round(a.travel)+' m')+m('飞行时间',time)+
  (a.free?m('地点',coasts[id].split(' → ')[0]):m('有效穿环',a.all+' / '+a.gates.length)+m('连续穿环',a.longest+' 连')+m('正中',a.perfect+' 次')+m('距靶心',a.win?a.distance.toFixed(2)+' m':'—'))+
  m('落地垂速',a.glide?a.glide.toFixed(2)+' m/s':'—')+'</div>'+
  (a.free?'':'<div class="ssMarks">'+a.gates.map((q,j)=>'<span class="ssM'+a.marks[j]+'">'+(a.marks[j]===2?'◎':a.marks[j]===1?'〇':a.marks[j]===0?'×':'·')+'</span>').join('')+'</div>')+
  '<p>'+(a.win?(a.free?'空中环视和相机都能用。去灯塔试试下一次起飞。':'穿环越接近圆心、连续穿环越多、落地越准越轻，分数越高。95 分得金翼。'):'金色环的上升气流能补充能量。降落前对准靶心，低空按住刹翼，轻轻落在沙滩上。')+'</p>'+
  '<div class="ssBottom">'+
  act((a.free?'soarfree-':a.manual?'solo-':'soar-')+id,'再飞一次',a.name,'ssTicket')+
  (a.free?act('soarfree-'+((id+1)%3),'下一座起点',routeNames[(id+1)%3]):
  act((a.manual?'soar-':'solo-')+id,a.manual?'跟随领航':'挑战手动','同一条航线')+
  act((a.manual?'solo-':'soar-')+((id+1)%3),'下一条 →',routeNames[(id+1)%3]))+
  act('wingBook','星沙手册','所有航线')+
  act('wingExit',a.win?'留在落点':'回到起点','继续漫游','ssMark')+'</div></div>'
}
const suites=(g:Game)=>{
 const rows=g.profile.skies.map((q,id)=>{
  const best=q.solo?'手动 '+q.solo+' 分 · '+q.soloTime.toFixed(2)+'s':q.score?'领航 '+q.score+' 分 · '+q.time.toFixed(2)+'s':Math.round(pathLength(id))+' m · '+tracks[id].length+' 道环'
  return '<article><div><b>'+routeNames[id]+'</b><small>'+coasts[id]+'</small><small>'+best+'</small></div><div>'+
   act('soar-'+id,'领航','','ssTicket')+act('solo-'+id,'手动')+act('soarfree-'+id,'自由')+'</div></article>'
 }).join('')
 return '<div class="ssHeading"><b>季风 · 彩翼滑翔</b><span>MONSOON　/　03</span></div>'+
  '<section class="ssSky">'+rows+'</section>'+
  '<p>领航会协助转向与降落。起飞前切换手动可单独记分。自由飞行没有时间限制，追着金色气流绕岛吧。</p>'
}
export function travelPoster(g:Game){
 const a=g.soar
 if(a)return '<section class="ssPoster">'+cover(a.name+'　·　'+(a.free?'自由飞行':a.pilot?'领航':'手动'))+'<div>'+
  act((a.free?'soarfree-':a.manual?'solo-':'soar-')+a.id,'重新起飞','从头开始','ssTicket')+act('wingExit','结束飞行',a.win?'留在落点':'回到起点')+'</div></section>'
 return '<section class="ssPoster">'+cover('已盖章　'+number(g))+'<div>'+
 (g.cable?act('skipcable','下一站 · '+g.cable.target.name,'直接抵达','ssTicket')+act('retreat','回到上车站',g.cable.here.name):
 act('guidebook','打开手册','缆车 · 海滩 · 邮戳','ssTicket',g.inRun||g.online)+act('islego-3','上星沙大桥','驾车 · 585 m','',g.inRun||g.online))+'</div></section>'
}
function tickets(g:Game,id:number){
 if(id<0)return ''
 const routes=cabins.map((a,i)=>{
  if(abs(i-id)!==1)return ''
  const q=timetable(id,i,g.ropeTime)
  return act('gondola-'+i,'往 '+a.name+'　→','第 '+(q.id+1)+' 号厢　·　'+(q.wait<.6?'登车':'约 '+Math.ceil(q.wait)+' 秒上车'),'ssTicket')
 }).join('')
 return '<div class="ssDesk"><div><small>SKY RIBBON　0'+(id+1)+'</small><b>'+cabins[id].name+'站</b></div>'+routes+'</div>'
}
export function travelGuide(g:Game){
 if(g.soar)return wingCard(g)
 const id=g.cableStop,near=byPlace(g.p)
 const next=mailboxes.filter(b=>!(g.profile.passport&stampBit(b.id))).sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
 const snack=kitchens.find(k=>!(g.profile.flavors&(1<<k.i)))
 const p=visits[near]
 const note=next?'最近的空白邮戳在 '+next.name+'　·　'+meters(dist(next,g.p)):'星沙九景已集齐。带着整本旅行记忆回家。'
 const top=id>=0?'上车后按 V 换视角，长按前进快放，E 直达，R 返回。':near>=0?p.tip:'可以过桥自驾，或搭缆车越过海峡，在山顶换乘去海滩。'
 return '<div class="ssBook">'+cover('ISLAND PASS　·　'+number(g))+
  '<button data-action="resume" class="ssClose" aria-label="收起手册">×</button>'+
  tickets(g,id)+'<p>'+top+'</p>'+
  '<div class="ssHeading"><b>星沙九景</b><span>选择目的地，直接抵达</span></div>'+
  '<nav>'+visits.map((a,i)=>act('islego-'+i,a.name,a.tag,((g.profile.passport&stampBit(i))?'ssSealed ':'')+(near===i?'ssHere':''))).join('')+'</nav>'+
  (snack?'<div class="ssSnack"><span>八味集章　'+tasted(g.profile.flavors)+' / 8　·　集齐得 S$ 760</span>'+act('snack-'+snack.i,'去吃 '+snack.meal.dish+'　→','S$ '+snack.meal.price+'　·　到摊位按 E 点餐','ssMark')+'</div>':'<div class="ssSnack">海星街市　·　八味已集齐</div>')+
  '<div class="ssSnack"><span>破浪俱乐部　·　西岸</span>'+act('waterclub','水上摩托 →','竞速 · 花式 · 自由玩水','ssMark')+'</div>'+
  suites(g)+
  '<div class="ssBottom"><span><b>'+note+'</b><small>步行找红邮筒，靠近按 E 盖章。集齐九枚得 S$ 1,280。</small></span>'+
  (next?act('islepin-'+next.id,'标在地图','设为目的地','ssMark'):'')+
  act('resume','收起手册','继续漫游','ssMark')+'</div></div>'
}

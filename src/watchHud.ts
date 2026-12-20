import type {Game} from './game'
import {clamp,dist2,max,min,mix,offset,TAU} from './math'
import {clipCars,clipCity} from './urbanSight'
import {carSector,footSector,lockTime,patrolRange} from './nightwatch'
import {icon} from './icons'

export function watchStatus(g:Game,touch:boolean){
 const cops=g.patrol,drone=cops.air,ending=g.arrest>0&&cops.near,spotted=cops.spotted,escaping=!g.sight||g.p.kmh>187
 const task=g.chase,hold=task&&!task.away
 const fill=task?.track===3?task.engaged/18:task?.track===2?task.pass/4:task?.collected?.5:0
 const danger=ending?g.arrest/lockTime:hold?fill:g.escapeTime/g.escapeGoal
 const risk=ending?'#ff6962':escaping?'#6df5d5':spotted?'#ff895e':'#ffce71'
 const word=ending?'截停倒计时':hold&&task.track===3?(!spotted?'等待目击':g.p.kmh<40?'加速至 40':'引开追兵'):hold&&!spotted?'搜寻中':escaping?'脱离搜索':drone?.lock?'空中锁定':cops.ground?'地面目击':cops.echo?'残影转移':'巡逻队搜索'
 const remain=ending?lockTime-g.arrest:g.escapeGoal-g.escapeTime
 const timing=ending||!hold&&escaping?max(0,remain).toFixed(1)+' s':hold&&task.track===3?task.engaged.toFixed(1)+' s':cops.spotted?cops.units.length+' 车':'约 '+Math.round(cops.radius)+' m'
 const mark=drone?(drone.lock?'锁定':drone.exposure>.06?'照射 '+Math.ceil(drone.exposure*100)+'%':cops.echo?'干扰中':drone.clipped?'遮挡':'扫视'):''
 const nearby=cops.units.filter(c=>c.agent).length
 const state=mark?'空中 · '+mark:nearby?'步巡 × '+nearby:'地面 × '+cops.units.length
 const cool=cops.pulse?'生效 '+Math.ceil(cops.pulse)+'s':cops.cooldown?Math.ceil(cops.cooldown)+'s':touch?'可用':'J'
 const flash=cops.cooldown&&!cops.pulse?'#adb9c4':'#6df5d5'
 return '<section class="watchHUD" style="--watch:'+risk+'"><div class="levels">'+Array.from({length:5},(_,i)=>'<b class="'+(i<g.heat?'lit':'')+'">'+icon('star',18)+'</b>').join('')+'</div><div class="watchRow"><strong>'+word+'</strong><span>'+timing+'</span></div>'+
 '<em><i style="background:'+risk+';width:'+Math.floor(clamp(danger)*100)+'%"></i></em>'+
 '<div class="watchRow foot"><span>'+state+'</span><span style="color:'+flash+'">残影 '+cool+'</span></div></section>'
}
export function watchRadar(ctx:CanvasRenderingContext2D,g:Game,scale:number,full:boolean){
 const a=g.patrol,r=a.location,p=g.p
 if(!r)return
 const line=1/scale
 ctx.save()
 if(!a.spotted||a.echo){
  const tone=a.echo?'#36f3eb':'#ffcc63'
  ctx.fillStyle=tone+'27';ctx.strokeStyle=tone;ctx.lineWidth=1.29*line
  ctx.beginPath();ctx.arc(r.x,r.z,a.radius,0,TAU);ctx.fill();ctx.setLineDash([3*line,2*line]);ctx.stroke();ctx.setLineDash([])
  const s=3.33*line
  ctx.beginPath();ctx.moveTo(r.x-s,r.z-s);ctx.lineTo(r.x+s,r.z+s)
  ctx.moveTo(r.x+s,r.z-s);ctx.lineTo(r.x-s,r.z+s);ctx.stroke()
 }
 for(const c of a.units){
  const b=c.agent||c
  if(!full&&dist2(p,b)>377**2)continue
  const foot=p.mode==='foot',angle=b.yaw+b.scan,sweep=c.agent?footSector:carSector
  let range=patrolRange(g.heat,!!c.agent)*(1-.158*g.rain)
  if(foot)range*=(.842-p.duck*.47)*(g.hour<6.65||g.hour>19.28?.763:1)
  if(a.echo)range=min(range,c.agent?5.5:12.4)
  ctx.beginPath();ctx.moveTo(b.x,b.z)
  const eye={x:b.x,z:b.z,y:b.y+(c.agent?1.59:1.272)}
  const n=full?24:17
  for(let i=0;i<=n;i++){
   const q={...offset(b,angle+sweep*(i*2/n-1),range),y:eye.y}
   const end=mix(b,q,min(1,clipCity(g.w,eye,q),clipCars(eye,q,g.parked)))
   ctx.lineTo(end.x,end.z)
  }
  ctx.closePath();ctx.fillStyle=b.seen?'#ff3a4659':'#5dbdff36';ctx.fill()
  if(c.agent){
   ctx.fillStyle='#0b1320';ctx.beginPath();ctx.arc(b.x,b.z,4.21*line,0,TAU);ctx.fill()
   ctx.fillStyle=b.seen?'#ff6156':'#86d5ff';ctx.beginPath();ctx.arc(b.x,b.z,2.86*line,0,TAU);ctx.fill()
  }
 }
 const d=a.air
 if(d){
  ctx.strokeStyle='#a4d9ff';ctx.lineWidth=1.5*line
  const q=d.spot
  if(d.power>.4&&!d.clipped){
   ctx.beginPath();ctx.moveTo(d.x,d.z);ctx.lineTo(q.x,q.z);ctx.stroke()
   const color=d.lock?'#ff6343':'#c9f3ff'
   ctx.fillStyle=color+'6b';ctx.strokeStyle=color;ctx.lineWidth=1.15*line
   ctx.beginPath();ctx.arc(q.x,q.z,max(3.6*line,d.radius),0,TAU);ctx.fill();ctx.stroke()
  }
  ctx.translate(d.x,d.z);ctx.scale(line,line);ctx.rotate(d.yaw)
  ctx.fillStyle='#172233';ctx.strokeStyle='#d9f5ff';ctx.lineWidth=1.5
  ctx.beginPath();ctx.arc(0,0,3.1,0,TAU);ctx.fill();ctx.stroke()
  for(const s of [-1,1]){
   ctx.beginPath();ctx.moveTo(s*6,-5);ctx.lineTo(-s*6,5);ctx.stroke()
   for(const t of [-1,1]){ctx.beginPath();ctx.arc(s*6,t*5,2.4,0,TAU);ctx.fill();ctx.stroke()}
  }
 }
 ctx.restore()
}

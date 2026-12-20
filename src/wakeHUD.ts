import {key} from './icons'
import {abs,dist,fmtTime,heading,meters,round,wrap} from './math'
import {comboPeriod,stuntMedal,type WakeRace} from './wakeline'

export function wakeGoal(a:WakeRace,touch:boolean){
 const mode=a.free?'自由':a.manual?'手动':'领航'
 const b=a.bike,c=a.c
 const code=a.racing&&a.go?a.rank+' / 4':mode
 const title=(a.racing&&a.go?mode+'　·　第 '+a.rank+' 名':mode)+'　/　'+a.name
 const lap=c?a.lap+' / '+c.def.laps+' 圈':''
 const gate=a.gate
 const desc=a.chase&&!a.go?'对手 '+a.chase.name+'　'+fmtTime(a.chase.seconds):a.finished?a.medal+'　'+(a.record?'刷新纪录':a.score+' 分'):!a.go?
  a.free?'离开沙滩，沿岸向西找花式跳台':a.manual?'瞄准跳台，压弯时提早松油门':a.stunt?'6.85 秒内再落水，连击加分':touch?'自动跟线 · 喷流加速':'自动跟线 · E 改为手动':
  a.resuming?'漏门 · '+(touch?'点归位图标':'按 R 归位　＋2.50 s'):
  gate?lap+'　'+(a.rider.gate+1)+' / '+a.total+' 门　'+meters(dist(gate,b)):
  a.stunt?a.score+' 分　·　'+stuntMedal(a.score)+'　'+a.longest+' 连':meters(b.distance)+'　·　'+a.score+' 分'
 return {code,title,desc}
}
export function wakeCue(a:WakeRace,touch:boolean){
 const b=a.bike
 if(a.finished)return touch?'点记录查看成绩':key('E')+' 查看成绩'
 if(a.ready)return touch?'点击出发':key('W')+' 加油出发'
 if(!a.go)return ''
 if(a.resuming)return touch?'归位':'按 R 回到上一道门'
 if(b.stall)return '翻覆 · 重新起步'
 if(b.airborne){
  if(b.trick==='飞鱼'&&b.extension>.49&&b.vy<1.37)return '松开收身'
  return b.trick??(touch?'点花式':'按 X 做花式')
 }
 const r=a.nextJump
 if((b.ramp||r&&dist(r,b)<34&&abs(wrap(heading(b,r)-b.yaw))<.37)&&a.rider.jumps<2)return touch?'起跳后点花式':key('X')+' 空中花式'
 if(a.noteTime>0&&a.note.includes('＋'))return a.note
 return ''
}
export function wakeTelemetry(a:WakeRace){
 const b=a.bike,wave=b.wash>.054&&b.popReady
 const v=b.airborne?'↑ '+b.clearance.toFixed(1)+' m　'+b.air.toFixed(2)+' s':
  a.stunt?'× '+a.combo+'　'+a.score+' 分':a.free?meters(b.distance):'第 '+a.rank+' 名　/　4'
 const compact=a.noteTime>0&&!a.note.includes('＋')
 const diff=a.difference
 const note=diff!==undefined?(Math.abs(diff)<.01?'齐平':(diff<0?'领先 ':'落后 ')+abs(diff).toFixed(2)+' s'):a.chase?'追浪 · '+a.chase.name:b.airborne?b.stunt??'腾空中':a.finished?fmtTime(a.now):wave?'借浪起跳':compact?a.note:b.jet?'喷流加速':a.combo?round(a.timer*10)/10+' s　连击窗口':a.racing?'花式　'+a.score+' 分':'喷流　'+round(b.energy)+'%'
 const color=b.stall?'#ff653c':wave||b.jet?'#78fff1':b.airborne||a.stunt?'#ffd875':'#fff9d2'
 return '<strong style="color:'+color+'">'+v+'</strong><small style="letter-spacing:0">'+note+'</small><em><i style="background:'+color+
  ';width:'+(a.combo?100*a.timer/comboPeriod:b.energy)+'%"></i></em>'
}
export function wakeHint(a:WakeRace){
 return a.go&&(a.bike.ramp||a.bike.airborne||a.stunt)?
  key('X')+' 飞鱼 · 落水前松开　'+key('X + A / D')+' 桶滚　'+key('X + S')+' 后空翻　'+key('J')+' 起跳　'+key('F')+' 回岸':
  key('W S')+' 油门 / 制动　'+key('A D')+' 转向　'+key('Shift')+' 喷流　'+key('J')+' 起跳　'+key('X')+' 花式　'+(a.free?'':key('E')+(a.manual?' 领航　':' 手动　'))+key('V')+' 视角　'+key('R')+' 归位　'+key('F')+' 回岸'
}

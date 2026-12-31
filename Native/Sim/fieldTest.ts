import {heading,offset,dist,type P} from '../../src/math'
import {byId,landing} from '../../src/sg/places'
import {busStops} from '../../src/sg/life/courses'
import {takeoverCue} from './takeoverCue'
import {incidentCue,incidentFrame} from './incidentCue'
import {cabCue} from './cabCue'
import {crossingCue,crossingFrame} from './crossing'
import {hillFront} from '../../src/sg/hillStreet'
import {cape,fieldPoint} from '../../src/sg/cape'
import {quayCounters} from '../../src/sg/quayCounters'
import {coveredWalk} from '../../src/sg/gatewayRoute'
import {Keys,type Driver} from './driver'
import type {Command} from './wire'
import type {Frame} from './desk'

// Development replays. Each camera observes the actual assembled scene,
// including the packaged collision layers, vehicle library and crowds.
// For the cut sequences use -EqFirst=180 -EqStep=100.
type Eye=P&{y:number}
type View=[number,number,number,number,number,number,number]
import {quaySites} from '../../src/sg/southernPlan'
import {roadCue,roadFrame,orbitCue} from './roadTrial'

// Hour, weather and true aircraft locations. The viewing rays rotate
// with the pilot, while the streaming budget follows the normal game.
const circuits=[
 [2701,3567,357,-36,15.38,'clear'],[2701,3567,357,-36,20.13,'clear'],
 [-7870,5211,324,-5,16.71,'after'],[14760,-8240,334,29,15.43,'cloud'],
 [-3652,4403,244,21,17.27,'clear'],[5813,-8544,484,-147,11.78,'clear'],
 [-4502,-7264,311,154,7.37,'mist'],[21170,-11256,325,18,17.78,'clear'],
 [1444,1161,356,-52,17.35,'clear'],[1444,1161,356,-52,20.04,'after'],
 [1146,733,352,-51,14.88,'rain'],[-14311,5331,438,78,9.16,'clear'],
 [-18921,-6043,401,87,18.69,'clear'],[5,-525,312,84,9.41,'clear'],
 [-1732,3368,217,9,16.37,'clear'],[-1732,3368,217,9,19.64,'after'],
 [-1945,2269,174,23,9.19,'clear'],[-460,3027,177,-17,17.21,'clear'],
 [2141,2876,127,-46,15.41,'clear'],[2141,2876,127,-46,20.17,'clear']
] as const
const promenade=[
 [-1856,1880,0,15.54],[-1568,2934,0,17.41],[-1160,1980,0,19.63],
 [-884,2351,136,9.78],[1393.8,2026.72,-36,16.15],[-2133,1887,174,18.27],
 [1393.8,2026.72,-36,20.12],[0,0,0,16.15],[0,0,0,17.21],[0,0,0,20.01]
] as const
// Check each signature plate at serving height and from the aisle.
const tasting=Array.from({length:8},(_,id)=>quayCounters.find(p=>p.site===12&&p.dish.index===id)!)
export function districtCue(g:Driver,c:Command){
 const k=c.argument,t=c.id,{i}=g
 if(k===1266){
  districtCue(g,{...c,argument:1114})
  if(t>16)c.held=Keys.Forward|(t>221&&t<335?Keys.Right:0)
  return
 }
 if(k===1270||k===1271){
  if(t===1){
   i.sky.setTime('hold',k===1270?15.25:20.36)
   i.sky.weather='clear'
   if(!g.enter(landing(tasting[3].spot)))throw Error('No open food aisle')
  }
  return
 }
 if(k===1272||k===1273){
  if(t===1){
   const point=quaySites.find(p=>p.use==='court')!
   i.sky.setTime('hold',k===1272?16.37:20.05)
   i.sky.weather=k===1272?'clear':'after'
   if(!g.enter({point,yaw:point.yaw,mode:'foot'}))throw Error('No covered court')
  }
  return
 }
 if(k>=1250)return crossingCue(g,c)
 if(k>=1240&&k<1244)return orbitCue(g,c)
 if(k>=1244&&k<=1249){
  const path=quaySites[[76,76,89,100,80,71][k-1244]]
  if(t===1){
   const az=path.yaw+Math.PI*.5
   const point=offset(path,az,-path.w*.429,(k===1248?-1.759:1.65))
   i.sky.setTime('hold',[14.71,20.37,8.65,17.53,17.46,15.37][k-1244])
   i.sky.weather=k===1245?'after':'clear'
   if(!g.enter({point,yaw:az,mode:'foot'}))throw Error('No shore road '+k)
  }
  if(t>130)c.held=Keys.Forward|(t>=338?Keys.Run:0)
  if(t>641&&t<=752)c.dx=.011
  return
 }
 if(k>=1200&&k<1200+circuits.length){
  const [x,z,y,heading,hour,weather]=circuits[k-1200]
  if(t===1){
   i.sky.setTime('hold',hour)
   i.sky.weather=weather
   if(!g.enter({point:{x,z},y,mode:'plane',yaw:heading*Math.PI/180}))throw Error('Unavailable flight '+k)
  }
  if(t>=10)c.held=Keys.Forward|(t>190?Keys.Run:0)
  return
 }
 if(k>=1220&&k<1220+promenade.length){
  if(t===1){
   const [x,z,az,hour]=promenade[k-1220]
   i.sky.setTime('hold',hour)
   i.sky.weather='clear'
   const table=quayCounters[[0,3,quayCounters.length-2][k-1227]]
   const ok=g.enter(table?landing(table.spot):k<1222?landing(byId(k===1220?'keppel-walk':'brani-court')!):{point:{x,z},yaw:az*Math.PI/180,mode:'foot'})
   if(!ok)throw Error('Unreachable quay '+k)
  }
  if(k<1227&&t>163&&t<594)c.held=Keys.Forward|(t<261?0:Keys.Run)
  return
 }
 if(k>=1172&&k<=1179)return takeoverCue(g,c)
 if(k>=1180&&k<=1199)return roadCue(g,c)
 if(k===1170||k===1171){
  if(t===1){
   if(k===1170)c.keys.push('Tab','settings')
   else c.keys.push('/')
  }
  if(t>=153&&(t-153)%51===0){
   const n=(t-153)/51
   if(k===1171)c.keys.push('Right')
   else if(!n)c.keys.push(...Array<string>(6).fill('Down'))
   else if(n===4)c.keys.push('Right')
   else c.keys.push(n===5?'End':'Down')
  }
  return
 }
 if(k>=1160&&k<1170)return incidentCue(g,c)
 if(k>=1140&&k<1152)return cabCue(g,c)
 if(k===1128||k===1129){
  if(t===1){
   i.sky.setTime('hold',k===1128?16.84:20.27)
   i.sky.weather='clear'
   if(!g.enter(landing(byId('tekong-base')!)))throw Error('Airfield unavailable')
  }
  return
 }
 if(k>=1120&&k<=1127){
  if(t===1){
   i.sky.setTime('hold',15.47)
   i.sky.weather='clear'
   if(k<1124){
    const q=fieldPoint(3.9,118)
    if(!g.enter({point:q,y:cape.y+.04,yaw:cape.yaw,mode:'foot'}))throw Error('Track unavailable')
   }else{
    if(!g.enter(landing(byId(k===1127?'bay':'coast')!)))throw Error('Swim location unavailable')
    i.p.mode='foot'
    i.p.place(i.p.pose())
    i.sync()
   }
  }
  if(t===2)c.keys.push(String(k%4+1))
  if(t>=60&&k!==1126)c.held=Keys.Forward|(k===1120?Keys.Slow:k===1121||k===1124?0:Keys.Run)
  return
 }
 if(k>=1230&&k<=1233){
  if(t===1)districtCue(g,{...c,argument:1107})
  if(t>131)c.held=Keys.Forward
  return
 }
 if(k<1100||k>=1120)return
 if(t===1){
  i.sky.setTime('hold',k===1116?17.11:k===1117?9.35:k===1115?20.18:k===1103?19.24:k===1109?17.11:15.38)
  i.sky.weather='clear'
  const go=(id:string)=>g.enter(landing(byId(id)!))
  let ok=false
  if(k===1100||k===1101||k===1116||k===1117)ok=go('petrel')
  if(k===1102)ok=go('petrel-bay')
  if(k===1103||k===1110)ok=go('tekong-base')
  if(k===1104)ok=g.enter({...landing(busStops[2]),model:8})
  if(k===1105){
   const q=i.r.at(i.atlas.streets[180712],50,-3.41)
   ok=g.enter({point:q,y:q.y,yaw:q.yaw,mode:'car',model:5})
  }
  if(k===1106||k===1107){
   const z=k===1106?2680:3001,m=i.r.section(i.atlas.streets[coveredWalk],-3178,z)
   ok=g.enter({point:m,y:m.height+.148,yaw:Math.PI,mode:'foot'})
  }
  if(k===1108)ok=g.enter({point:{x:15127,z:-7827},y:45,yaw:0,mode:'heli'})
  if(k===1109||k===1115)ok=go('hill-police')
  if(k===1111){ok=go('hill-police');g.career.detain(4)}
  if(k===1112){ok=go('petrel');i.follow.set(i.p.yaw,2)}
  if(k===1113){ok=g.enter({...landing(busStops[2]),model:8});i.follow.set(i.p.yaw,2)}
  if(k===1114){ok=go('petrel-bay');i.follow.set(i.p.yaw,2)}
  if(k===1118||k===1119)ok=go(k===1118?'coast':'bay')
  if(!ok)throw Error('District has no access '+k)
 }
 if(k===1101&&t>180)c.held=Keys.Forward|Keys.Run|(t<618?Keys.Space:0)|(t>649&&t<869?Keys.Right:0)
 if((k===1102||k===1114)&&t>16)c.held=Keys.Forward|(t>221&&t<335?Keys.Left:0)
 if(k===1105&&t>453&&t<611)c.held=Keys.Forward
 if(k===1107&&t>131)c.held=Keys.Forward
 if((k===1118||k===1119)&&t>80)c.held=Keys.Forward|(t>265&&t<536?Keys.Right:0)
}
export function districtFrame(g:Driver,a:Frame,c:Command){
 const k=c.argument,t=c.id
 if(k===1270||k===1271){
  const h=quaySites[12],idx=Math.max(0,Math.min(7,Math.floor((t-117)/100)))
  const {spot}=tasting[idx],yaw=spot.yaw!
  const target=offset(spot,yaw,1.875,-1.01)
  const high=k===1270
  const eye=offset(target,yaw,high?-.404:-.589,high?.184:-.248)
  const y=g.i.atlas.height.y(h.x,h.z)
  a.lens.set([-100*eye.z,100*eye.x,100*(y+(high?1.714:1.326)),heading(eye,target),
   Math.atan2(high?-.569:-.175,dist(eye,target)),0,high?24:23])
  if(t>=117&&(t-117)%100===0)g.warp++
  a.hide=true
  a.cockpit=false
  return
 }
 if(k>=1250&&k!==1272&&k!==1273)return crossingFrame(a,c)
 if(k>=1180&&k<=1199)return roadFrame(g,a,c)
 if(k>=1160&&k<1170)return incidentFrame(g,a,c)
 const shore=k>=1220&&k<1220+promenade.length
 const survey=k>=1200&&k<1200+circuits.length
 const gate=k>=1230&&k<=1233
 if(k!==1272&&k!==1273&&!survey&&!shore&&!gate&&(k<1100||k>1110&&(k<1115||k>1119)&&(k<1120||k>1129)&&(k<1140||k>=1152)))return
 const p=a.view
 const shot=Math.max(0,Math.floor((t-117)/100))
 const lens=(u:Eye,v:Eye,fov:number)=>{
  a.lens.set([-100*u.z,100*u.x,100*u.y,heading(u,v),Math.atan2(v.y-u.y,dist(u,v)),0,fov])
  a.cockpit=false
 }
 const local=(p:Eye,yaw:number,views:View[])=>{
  const [x,y,z,u,h,v,fov]=views[Math.min(shot,views.length-1)]
  const pt=(x:number,y:number,z:number)=>({...offset(p,yaw,-z,x),y:p.y+y})
  lens(pt(x,y,z),pt(u,h,v),fov)
 }
 if(k===1272||k===1273){
  const h=quaySites.find(p=>p.use==='court')!
  if(t>=117&&(t-117)%100===0)g.warp++
  a.hide=true
  local({...h,y:g.i.atlas.height.y(h.x,h.z)},h.yaw,[
   [-80,2.06,8.11,-62,1.766,0,69],[-55,1.73,-1.24,-50.4,3.347,0,49],
   [9,1.51,7.77,22,2.61,1,64],[56,1.77,-8.716,55,1.938,0,63],
   [49,19.13,43.19,27,5.26,0,62],[-2.75,31,21,-14,.15,0,70],
   [-41.861,2.719,-11.396,-63,2.2,0,67],[21.34,83,33.9,-18,.1,0,69]
  ])
  return
 }
 if(gate){
  const sides:View[]=[
   [3.934,1.14,1.09,0,.952,.06,36],[3.627,.79,-1.549,0,.899,.466,38],
   [1.433,1.518,3.48,.24,.968,-.362,37],[3.518,5.125,1.214,0,.548,0,39]
  ]
  local(p,Math.PI,[sides[k-1230]])
  return
 }
 if(shore){
  if(shot===0)return
  if(t>=117&&(t-117)%100===0)g.warp++
  if(k>=1227){
   local(p,p.yaw,[
    [0,2.17,4.09,0,1.77,-.75,59],[.29,1.53,-.55,.088,1.27,-3.11,58],
    [-2.5,1.83,.11,.54,1.31,-1.341,61],[.45,2.47,4.37,0,1.61,-.79,68],
    [3.11,1.47,-.193,-1.12,1.287,-1.96,54],[-.51,1.65,-.41,1.48,2.936,-3.14,64],
    [3.11,1.21,2.68,1.29,1.39,5.33,66],[.41,2.53,8.145,-1.5,2.356,-3.56,65]
   ])
   return
  }
  local(p,p.yaw,[
   [0,2.17,4.09,0,1.77,-.75,59],[.21,1.65,-.41,.26,3.81,-16.4,69],
   [-3.31,1.21,1.51,-.2,2.231,-3.91,54],[.45,2.47,4.37,0,1.61,-.79,68],
   [4.71,1.72,.262,-2.14,3.11,2.6,66],[.49,.71,-5.11,0,2.31,1,54],
   [48.41,45.26,56.2,-3.38,4.2,.22,58],[-73.59,126.1,124.87,.1,0,-5.56,51]
  ])
  return
 }
 if(survey){
  if(shot===0)return
  if(t>=117&&(t-117)%100===0)g.warp++
  local(p,p.yaw,[
   [0,5.46,14.82,0,1.33,-.13,39],
   [0,5.5,14.82,0,1.29,-.05,37],
   [.33,4.9,14.37,.29,1.49,-1,52],
   [5.33,.29,-8.77,4.17,-5,-23.8,59],
   [10.41,.58,.47,15.65,-21.845,-35.38,56],
   [0,12.68,4.26,.04,.7,-1.42,48],
   [0,.79,-12.47,.12,-1.39,-34.6,53],
   [0,22,28,0,-5,-21,57],
   [0,11.22,-25,0,-13.38,-69.56,48],
   [0,4.67,11.94,0,1.77,-.19,62]
  ])
  return
 }
 if(k>=1140){
  const side=(k-1140)>>1
  const views:View[]=[
   [-3.671,1.551,2.58,-1.167,.913,-.117,37],
   [-3.883,1.918,-1.933,-1.056,.904,-.046,44],
   [-3.857,1.336,1.168,-.996,1.001,-.117,34],
   [-2.806,2.571,2.01,-1.213,.842,-.057,44],
   [-3.221,2.486,1.874,-1.129,.831,-.067,46],
   [-3.695,1.268,.455,-1.092,.981,-.064,42]
  ]
  local(p,p.yaw,[k===1140?[-2.857,2.438,-1.813,-1.122,.879,-.154,51]:
   k===1143?[-2.992,2.126,2.697,-1.07,.866,-.112,39]:views[side]])
  return
 }
 if(k===1128||k===1129){
  a.hide=true
  local(cape,cape.yaw,[
   [110.6,2.89,60.11,134,2.78,69,42],[116.31,1.751,75.662,131.8,1.971,70,32],
   [122.896,1.68,70.422,131.713,2.097,65.37,48],[121.52,3.04,58,132,1.3,63,39],
   [129.15,1.24,72.79,134.02,1.43,71,47],[140.769,5.46,80.11,130.833,1.28,68,49],
   [112.931,3.25,-49.45,131.991,2.89,-65.15,45],[69.26,1.893,82.27,83.54,1.319,87.176,41],
   [77.48,2.07,-17.84,70.95,2.542,-31.2,47],[91.4,8.367,-94,69.91,18.059,-43,51],
   [76.21,1.637,61.73,82.79,1.277,69.88,41],[54.87,5.103,126.147,90.7,2.68,128.02,39],
   [60.733,26.54,-62.47,69.439,29.553,-44.76,54],[46.451,1.673,-24.697,70.246,16.986,-44,66],
   [-44.7,72.37,24,69.4,14.36,-18.91,47],[72.48,1.39,86.37,77.439,1.107,88.42,35]
  ])
  if(t>=117&&(t-117)%100===0)g.warp++
  return
 }
 // Observe the same running and swimming cycles from the side, the
 // chase camera and overhead. Keep the lens fixed in body coordinates.
 if(k>=1120){
  a.hide=false
  if(k===1127)return
  const views:View[]=[
   [3.36,1.069,.12,0,.946,.022,35],
   [-3.36,1.075,-.32,0,.938,.057,35],
   [3.34,.943,.006,0,.961,.042,36],
   [.33,1.252,3.44,0,.946,-.163,35],
   [2.532,.498,-.14,0,.044,-.234,32],
   [-.111,2.866,.743,0,.054,-.056,51],
   [-1.012,.352,-1.664,0,.079,-.083,35]
  ]
  local(p,p.yaw,[views[k-1120]])
  return
 }
 if(k===1100||k===1102||k===1116||k===1117)local(p,p.yaw,[
  [8.2,3.74,-11.5,0,1.31,-.33,36],[-9.4,5.14,10.38,0,1.52,.26,38],
  [0,5.5,14.82,0,1.29,-.05,37],[2.37,2.48,-3.8,0,1.683,-1.4,39],
  [-14.79,1.47,1.51,0,1.367,-.2,35],[-3.9,13.46,-1.3,0,1.36,-.07,48],
  [7.13,1.57,9.36,.42,1.56,.77,37],[4.15,2.45,-7.15,.69,1.27,-.586,41]
 ])
 if(k===1118||k===1119)local(p,p.yaw,[
  [1.6,3.36,11.67,0,.58,1.48,47],[-7.63,1.073,-6.95,0,.49,-1.333,38],
  [-14.6,14.6,14.,0,.47,4.58,45],[.344,18.,5.43,0,.63,6.23,52],
  [-.5,1.27,8.97,0,.16,4.276,39],[8.7,.74,-1.324,0,.177,.648,36],
  [12.55,13.41,-19.3,0,.53,7.6,49],[1.3,3.4,14.2,0,.941,-3.7,51]
 ])
 if(k===1103||k===1110)local(cape,cape.yaw,[
  [-179,136,256,81,1.3,9,49],[190,3.09,20,122,5,20,36],[95,2,33,78,1.8,72,45],
  [96,3,63,130,3.3,65,53],[53,2.5,9,71,12,-45,43],[78,2.08,-127,72,2,-156,45],
  [0,17,406,19,3,-47,40],[199,68,-139,49,.57,29,43]
 ])
 if(k===1104)local(p,p.yaw,[
  [-.12,3.621,-1.573,0,3.567,1.566,62],[-.49,3.712,-6.91,.835,3.542,-4.58,33],
  [.043,1.552,-2.84,-.706,1.36,-.642,61],[.387,2.063,-5.563,.641,1.882,-4.716,52],
  [.921,1.949,-7.043,.643,1.716,-4.787,32],[.617,3.634,-1.242,-.634,3.528,-.024,41],
  [3.261,3.385,-4.125,.268,3.356,-3.85,38],[6.276,3.002,-10.452,0,2,-.232,48]
 ])
 if(k===1105&&shot<4)local({x:998,y:6.2,z:-277},Math.PI,[
  [0,1.76,18,0,3,0,46],[-18,19,36,0,3,0,43],[9,6,-10,0,5,.1,43],[-2,2.187,-17,0,3,.01,43]
 ])
 if(k===1106)local(p,p.yaw,[
  [1.52,1.53,6.19,-.67,1,-4,42],[-1.45,.84,-9.62,-.088,1.17,3,47],
  [-10.63,5.89,14.37,.57,.51,-5,37],[0,1.43,-21,-.51,1.084,-6,32]
 ])
 if(k===1108||k===1109||k===1115){
  a.hide=true
  if(k===1108)local({x:15122,y:0,z:-7830},0,[
   [-32,12,-58,9,7,0,42],[30,2.13,70,0,6,6,45],[72,87,25,8,5,7,48],[-43,4,29,6,6,2,39]
  ])
  else local({...offset(hillFront,hillFront.yaw,4.8,-.36),y:p.y},hillFront.yaw-Math.PI,[[0,9,54,0,8,-4,42],[-19,3.2,24,0,5,-3,45],[6,2,13,0,2.57,0,56],[2.11,1.7,4,0,1.6,-5,48]])
 }
 if(t>=117&&(t-117)%100===0)g.warp++
}

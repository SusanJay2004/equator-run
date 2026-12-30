import {Keys,type Driver} from './driver'
import type {Command} from './wire'
import type {Frame} from './desk'
import {landing,byId} from '../../src/sg/places'
import {quaySites} from '../../src/sg/southernPlan'
import {offset} from '../../src/math'

// Developer-only uninterrupted action shots. No position overrides during
// motion. Flight, contacts, swells and wakes all use ordinary player input.
type Lens=[number,number,number,number,number] // azimuth, distance, rise, aim height, vertical field
type Take={start:string,hour:number,weather:'clear'|'after'|'cloud',mid:number,from:Lens,to:Lens}
const take=(start:string,hour:number,from:Lens,to:Lens,weather:Take['weather']='clear',mid=228):Take=>
 ({start,hour,weather,mid,from,to})
export const trackList=[
 take('petrel',16.52,[1.279,17.53,1.37,1.264,31],[2.083,14.57,4.17,1.274,35],'clear',284),
 take('petrel-bay',16.32,[3.568,17.32,4.367,1.26,33],[2.935,13.6,4.764,1.117,41]),
 take('petrel-bay',19.285,[1.107,14.78,3.16,1.317,34],[1.87,11.68,2.095,1.094,42],'after'),
 take('petrel-bay',11.827,[.673,9.52,1.37,1.806,36],[.367,4.82,.814,1.634,38]),
 take('sentosa-air',16.94,[-.872,16.742,2.62,1.619,35],[-1.822,15.43,3.41,1.67,33]),
 take('kallang',19.263,[3.945,16.721,4.823,1.6,35],[3.21,12.34,3.77,1.68,42],'after'),
 take('bay',15.34,[2.347,11.17,6.665,.717,43],[3.147,9.556,2.391,.584,45]),
 take('coast',17.941,[-.716,11.189,2.592,.66,33],[-1.583,9.457,1.299,.55,37]),
 take('swim',16.171,[1.183,2.913,.331,.011,30],[1.632,2.176,.79,.05,41]),
 take('swim',11.23,[3.675,2.316,1.426,.053,49],[3.077,2.862,.361,.019,44]),
 take('coast-swim',9.549,[3.46,1.212,3.462,.036,42],[2.71,1.684,2.184,.057,51]),
 take('76',16.493,[.683,3.823,.127,1.07,33],[1.596,3.381,-.085,.964,37]),
 take('100',18.114,[1.288,3.937,.153,1.051,33],[1.952,3.388,-.297,.938,39]),
 take('89',19.36,[2.812,3.484,.61,1.244,39],[3.149,3.127,.368,1.175,41],'after'),
 take('76',15.631,[.611,2.114,.37,1.352,35],[.342,1.377,.109,1.491,37]),
 take('yard',15.01,[3.264,4.19,.484,1.317,43],[2.69,3.611,.153,1.338,42])
]
export function tracking(take:Take,t:number){
 const u=Math.max(-1,Math.min(1,(t-take.mid)/152)),v=.5+u*(.75-.25*u*u)
 return take.from.map((x,j)=>x+(take.to[j]-x)*v)
}
export function crossingCue(g:Driver,c:Command){
 const n=c.argument-1250,v=trackList[n]
 if(!v)return
 const {i}=g,t=c.id
 if(t===1){
  i.sky.setTime('hold',v.hour)
  i.sky.weather=v.weather
  const path=quaySites[Number(v.start)],swim=v.start.endsWith('swim')
  let ok=false
  if(path){
   const yaw=path.yaw+Math.PI*.5
   ok=g.enter({point:offset(path,yaw,-path.w*.39,1.54),yaw,mode:'foot'})
  }else if(v.start==='yard'){
   ok=g.enter({point:{x:-25538.5,z:4241.31},yaw:Math.PI,mode:'foot'})
  }else{
   ok=g.enter(landing(byId(swim?(n===10?'coast':'bay'):v.start)!))
   if(ok&&swim){
    i.p.mode='foot'
    i.p.place(i.p.pose())
    i.sync()
   }
  }
  if(!ok)throw Error('No access to '+v.start)
 }
 if(t===2&&n>=8)c.keys.push(String(n%4+1))
 if(t<36)return
 c.held=Keys.Forward
 if(!n)c.held|=Keys.Space|Keys.Run
 if(n===1||n===3)c.held|=t>202&&t<314?Keys.Left:0
 if(n===2)c.held|=t>162&&t<258?Keys.Right:0
 if(n===4||n===5)c.held|=Keys.Run
 if(n===6||n===7)c.held|=t>196&&t<322?Keys.Right:0
 if(n>=8&&n!==14)c.held|=Keys.Run
}
export function crossingFrame(a:Frame,c:Command){
 const take=trackList[c.argument-1250]
 if(!take)return
 const [angle,d,rise,aim,fov]=tracking(take,c.id)
 const p=a.view,yaw=p.yaw+angle,eye=offset(p,yaw,d)
 a.hide=false
 a.cockpit=false
 a.lens.set([-100*eye.z,100*eye.x,100*(p.y+rise+aim),yaw+Math.PI,-Math.atan2(rise,d),0,fov])
}

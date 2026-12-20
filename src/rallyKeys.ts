import type {Rally} from './rally'
import type {Side,Stroke} from './shuttle'
type Order=[Side,Stroke]
const options:Record<string,Order>={
 Space:[0,'clear'],KeyJ:[0,'clear'],KeyE:[0,'drop'],KeyK:[0,'drop'],KeyL:[0,'smash'],ShiftLeft:[0,'smash'],ShiftRight:[0,'smash'],
 Digit1:[1,'clear'],Numpad1:[1,'clear'],Digit2:[1,'drop'],Numpad2:[1,'drop'],Digit3:[1,'smash'],Numpad3:[1,'smash']
}
export function rallyKey(a:Rally,k:string,get:(s:string)=>number){
 if(k==='KeyV')a.camera=(a.camera+1)%3
 if(k==='KeyQ'&&!a.pair)a.manual=!a.manual
 if(k==='KeyT')a.replayPoint()
 if(k==='Enter'){if(a.phase==='point')a.next();else if(a.phase==='serve')a.queue(0,'clear')}
 const cmd=options[k]
 if(!cmd)return false
 const [side,stroke]=cmd
 if(a.phase==='point'&&a.age>.35){a.next();return true}
 const pad=side===1||!a.pair
 const x=(pad?get('ArrowRight')-get('ArrowLeft'):0)+(side?0:get('KeyD')-get('KeyA'))
 const z=(pad?get('ArrowUp')-get('ArrowDown'):0)+(side?0:get('KeyW')-get('KeyS'))
 const q=a.aims[side]
 return a.queue(side,stroke,x||q.x,z||q.z)
}

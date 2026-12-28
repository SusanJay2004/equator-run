import {writeProp} from './kitWriter'
import {makeBall} from '../../src/basketball'
import {Batch,S} from '../../src/geometry'
import {post,courtFloor,tape} from '../../src/shuttle'
import {racquet,shuttle} from './rallyGear'
let bytes=0
for(const [i,b] of [makeBall(),racquet(0x66fff6),racquet(0xff8858),shuttle()].entries())bytes+=writeProp(121+i,[b])
for(const [k,ink] of [0xffbb45,0x6bf7ed,0xff666f].entries()){
 const b=new Batch()
 b.ring([0,0,0],1,.061,ink,S.neon,46)
 bytes+=writeProp(125+k,[b])
}
const plume=new Batch()
for(let j=0;j<68;j++){
 const a=j*2.4,r=.269+.063*(j%4)
 const size=.0036+.0091*Math.abs(Math.sin(j*17))
 const h=.121+.272*(.5+.5*Math.sin(j*43.23))
 plume.oval(r*Math.cos(a),h,r*Math.sin(a),size,size*(1.47+.279*(j%4)),size,0xb6edef,S.paint,6,4)
}
bytes+=writeProp(128,[plume])
// A fine, real cord mesh. The posts and white head tape are part of
// the court shell. The lower edge has the same sag as the tape.
const net=new Batch(),thread=0x13212a
for(let j=0;j<154;j++){
 const x=post*(j/153*2-1),y=courtFloor+tape(x)
 net.beam([x,y-.738,0],[x,y-.042,0],.0059,thread,S.rubber)
}
for(let j=0;j<=17;j++){
 const depth=.063+.675*j/17
 for(let h=0;h<12;h++){
  const x=(h-6)*post/6,u=x+post/6
  net.beam([x,courtFloor+tape(x)-depth,0],[u,courtFloor+tape(u)-depth,0],j===17?.012:.0054,thread,S.rubber)
 }
}
bytes+=writeProp(129,[net])
console.log('sports gear '+bytes+' bytes')

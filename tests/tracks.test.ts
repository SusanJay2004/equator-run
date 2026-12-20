import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Driver,bikeModel} from '../src/vehicles'
import {onSand,Tracks,type Mark} from '../src/tracks'
import {dist} from '../src/math'
import {beachLine,south} from '../src/star'

const player=()=>new Driver({x:92,z:1860,y:-.773,yaw:Math.PI/2})
function run(model:number,hz:number,turn=false){
 const p=player(),trail=new Tracks(),out:Mark[]=[]
 p.model=model;p.speed=16
 for(let j=0;j<=hz*3;j++){
  const t=j/hz
  p.x=92+t*16
  if(turn){
   p.z=1860+9.5*Math.sin(1.4*t)
   p.yaw=Math.PI/2+Math.atan2(13.3*Math.cos(1.4*t),16)
  }
  trail.advance(p,t,m=>out.push(m))
 }
 return out
}
test('Cars and bikes leave continuous separate tracks independent of render frequency',()=>{
 for(const model of [0,bikeModel,7])for(const hz of [12,30,60,90,144]){
  const width=model===bikeModel?1:2
  for(const curve of [false,true]){
   const out=run(model,hz,curve)
   if(!curve)assert.equal(out.length,Math.floor(48/.466)*width)
   for(const [i,m] of out.entries()){
    assert.ok(m.kind===2&&onSand(m.a)&&onSand(m.b))
    assert.ok(dist(m.a,m.b)<.613)
    if(i>=width)assert.ok(dist(m.a,out[i-width].b)<.001,'gap at '+i+' / '+model+' / '+hz)
   }
  }
 }
})
test('Dry and tidal imprints alternate feet, wash away and stop at the jetty',()=>{
 const p=player(),trail=new Tracks(),out:Mark[]=[]
 p.mode='foot'
 for(let j=0;j<=13;j++){
  p.step=j*Math.PI+.24;p.x+=1.579
  p.z=south(p.x)-(j<7?54:2.245)
  trail.advance(p,j/8,m=>out.push(m))
 }
 assert.equal(out.length,12)
 assert.ok(out[0].life>out.at(-1)!.life*9)
 for(let j=1;j<out.length;j++)if(j!==6)assert.equal(out[j].kind,-out[j-1].kind)
 assert.equal(onSand({x:194,z:south(194)-1}),false)
 assert.equal(onSand({x:141,z:beachLine(141)-1}),false)
})
test('Flight, disconnected positions, rewind and changes of vehicle never stitch unrelated roads',()=>{
 const p=player(),trail=new Tracks(),out:Mark[]=[]
 const sample=(n:number)=>trail.advance(p,n,m=>out.push(m))
 sample(0);p.x+=40;sample(.1);p.air=true;p.x+=2;sample(.2)
 p.air=false;sample(.3);p.x+=2;p.model=bikeModel;sample(.4)
 p.x+=2;sample(.1);p.x+=2;sample(4.1)
 assert.equal(out.length,0)
 p.mode='foot';p.swim=.78;p.speed=1.4;p.z=south(p.x)+13
 for(let j=0;j<100;j++)sample(5+j/60)
 assert.ok(out.length>=3&&out.length<=12)
 assert.ok(out.every(m=>m.kind===3&&m.life<2&&m.y> -1.73))
})

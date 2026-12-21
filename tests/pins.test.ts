import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PinTable,deflect,collideBalls,bladeTip,centre,buttons,radius,
 readPins,type Orb} from '../src/pins'

const ready=(n=0)=>{const t=new PinTable();t.charged=n;t.shoot();return t}
function shootSolo(t:PinTable,frames:number,both=false){
 const k=buttons()
 for(let j=0;j<frames&&!t.ready&&!t.over;j++){
  const p=t.active
  k.left=both?j%21<7:p.x<centre&&p.y>757&&p.y<864&&p.vy>41
  k.right=both?k.left:p.x>centre&&p.y>757&&p.y<864&&p.vy>41
  t.update(1/60,k)
  for(const a of t.orbs){
   assert.ok(Number.isFinite(a.vx+a.vy+a.x+a.y))
   assert.ok(a.x>10&&a.x<590&&a.y>12&&a.y<=975)
  }
  assert.ok(t.orbs.length<=3)
 }
 return t
}
test('Every plunger setting enters the board, no input eventually drains the ball or returns it to the shooter',()=>{
 for(let i=0;i<73;i++){
  const t=ready(i/70),k=buttons()
  let entered=false
  for(let j=0;j<150*30&&!t.ready&&!t.over;j++){
   t.update(1/30,k)
   if(t.active&&t.active.x<500&&t.active.y<238)entered=true
  }
  assert.ok(entered,'lane blocked '+i)
  assert.ok(t.ready&&!t.over,'ball stuck '+JSON.stringify([i,t.active]))
 }
})
test('A rotating flipper accelerates a hit at the tip more than a hit near the axle. A separating contact does not score twice',()=>{
 const t=ready(),test=(x:number)=>{
  const ball:Orb={...t.active,x:149+x,y:839,vx:0,vy:144}
  const bat=bladeTip(0,0)
  assert.ok(deflect(ball,bat,.64,-17.5)>0)
  assert.ok(ball.vy<0)
  assert.equal(deflect(ball,bat,.64,-17.5),0)
  return -ball.vy
 }
 assert.ok(test(91)>3*test(19))
 const a={...t.active,x:201,y:460,vx:769,vy:0}
 const b={...a,x:226,vx:-536}
 const old=a.vx+b.vx
 collideBalls(a,b)
 assert.ok(Math.abs(a.vx+b.vx-old)<1e-7&&a.vx<0&&b.vx>0)
 assert.ok(b.x-a.x>=radius*2)
})
test('Sustained inputs, split into different presentation rates, lead to the same trajectory and points',()=>{
 const trial=(rate:number)=>{
  const t=new PinTable(),keys=buttons()
  for(let quarter=0;quarter<62;quarter++){
   keys.pull=t.ready&&quarter%3===0
   keys.left=quarter%3===1
   keys.right=quarter%4===1
   for(let j=0;j<rate/4;j++)t.update(1/rate,keys)
  }
  return [t.score,t.ball,t.clock,t.perfect,t.bestCombo,t.orbs]
 }
 const base=trial(60)
 for(const rate of [24,32,48,120,144])assert.deepEqual(trial(rate),base)
})
test('Skilful single flipper shots can strike the clock, release three balls and earn precision awards',()=>{
 const t=shootSolo(ready(.22),3660)
 assert.ok(t.perfect>0)
 assert.ok(t.jackpots>0)
 assert.ok(t.score>30000)
 const hammer=shootSolo(ready(.22),3660,true)
 assert.equal(hammer.perfect,0)
})
test('Save, restart, tilt, suspension, lock expiry and last ball all respect their own clocks',()=>{
 const t=ready(),k=buttons()
 const drain=()=>{
  Object.assign(t.active,{x:centre,y:974,vx:0,vy:1182})
  t.update(1/60,k)
 }
 drain();assert.equal(t.ball,1);assert.equal(t.ready,true)
 t.shoot();drain();assert.equal(t.ball,2)
 t.shoot()
 const initial=t.clock
 t.pause=true;t.update(5,k);t.shoot()
 assert.equal(t.clock,initial)
 t.pause=false
 t.lock=.02;t.lights=7;t.targets=15
 t.update(.08,k);assert.equal(t.lights+t.targets+t.lock,0)
 for(let i=0;i<3;i++){
  k.bump=true;t.update(.02,k);k.bump=false
  if(i<2)for(let j=0;j<35;j++)t.update(1/60,k)
 }
 assert.ok(t.tilt>1&&t.save===0)
 drain();assert.equal(t.ball,3);assert.ok(t.ready)
 t.shoot();t.save=0;drain();assert.equal(t.over,true)
 t.shoot();assert.equal(t.orbs.length,0)
})
test('Pinball records are bounded whole numbers and old profiles are safe',()=>{
 assert.deepEqual(readPins({best:1e20,balls:'1',jackpots:-2,clears:2.5}),readPins())
 assert.deepEqual(readPins(null),readPins(undefined))
 assert.equal(readPins({best:456712}).best,456712)
})

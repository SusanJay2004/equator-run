import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BayShow,invite,hosted,decodeBay,messageForSky,bayLength,cueLimit} from '../src/bay'
import {illuminate,launches,scheduled} from '../src/pyro'
import {dedication} from '../src/dedication'
import {fleetSize,orchid,rays,skyline,together} from '../src/constellations'
import {showSpot} from '../src/quay'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
test('Letters survive transport without evaluating HTML, importing profile fields or silently accepting malformed cues',()=>{
 const b=new BayShow()
 b.message='一路顺风 A+B ♥'
 assert.equal(messageForSky(b.message+'！！!'),b.message+'!')
 assert.equal(messageForSky('赤道夜航新加坡站前广场'),'赤道夜航新加坡站')
 assert.equal(messageForSky('今晚 🎶 来吗'),'今晚 来吗')
 for(let i=0;i<cueLimit;i++){
  b.update(.452)
  assert.ok(b.fire(i%4))
  assert.ok(!b.fire(1))
 }
 b.update(.5);assert.ok(!b.fire(0))
 const url=invite(b)
 assert.ok(url.startsWith(hosted+'#bay=')&&url.length<461)
 const c=decodeBay(new URL(url).hash)!
 assert.deepEqual(c,{message:b.message,cues:b.cues})
 assert.deepEqual(launches(new BayShow(c)),launches(b))
 for(const s of ['%E0%A4%A~','x~zzx','x~222777445','x~444444','x~A12','x~xy','x~00000a','x~000~','~','abc%00~','<b>~','%3Cimg%20src=a%3E~','X~'+'a'.repeat(2000)]){
  assert.equal(decodeBay('#bay='+s),null,s)
 }
 assert.equal(decodeBay('#room=1'),null)
})
test('Scrub, edit, undo, pause, end, restart. Recipient edits never overwrite the original',()=>{
 const original={message:'夏天',cues:[{tick:19,kind:2},{tick:992,kind:0}]}
 const b=new BayShow(original)
 b.update(4);b.toggle();b.update(11);assert.equal(b.t,4)
 b.compose();b.closeEditor();assert.ok(b.paused)
 b.undo();assert.equal(b.cues.length,1);assert.equal(b.cues[0].tick,992)
 b.compose();b.closeEditor('朋友 晚安');assert.equal(b.scene,3)
 b.update(.2);assert.ok(b.fire(2));assert.equal(b.cues[1].tick,992);assert.equal(b.cues[0].tick,964)
 b.change(-1);assert.equal(b.t,32);assert.equal(b.scene,2)
 b.hidden=true;b.update(70);assert.ok(b.done&&b.paused&&!b.hidden)
 b.toggle();assert.equal(b.t,0);assert.ok(b.playing)
 assert.deepEqual(original,{message:'夏天',cues:[{tick:19,kind:2},{tick:992,kind:0}]})
})
test('All five movements use valid voicings. Firework totals stay within GPU storage even at peak launch rate',()=>{
 for(let i=0;i<bayLength*8;i++){
  const p=dedication(i)
  assert.equal(p.movement,Math.floor(i/128));assert.equal(p.chord.length,5)
  assert.ok([...p.chord,p.melody,p.bell,p.bass].every(n=>n>=0&&n<128))
 }
 for(const f of [orchid,rays,skyline,together]){
  const a=f()
  assert.ok(a.length>2000&&a.length<=fleetSize)
  assert.ok(a.every(q=>q.every(Number.isFinite)&&Math.abs(q[0])<82&&Math.abs(q[1])<48))
 }
 const b=new BayShow()
 b.seek(50)
 for(let i=0;i<64;i++){b.fire(0);b.update(.45)}
 const fireworks=launches(b)
 assert.ok(fireworks.length>scheduled.length+60)
 let n=0,peak=0,valid=true
 const emit=(x:number,y:number,z:number,c:number,p:number,s:number)=>{if(!Number.isFinite(x+y+z+c+p+s))valid=false;n++}
 for(let tick=0;tick<=1600;tick++){
  n=0
  illuminate(tick/20,fireworks,emit,true)
  peak=Math.max(peak,n)
 }
 assert.ok(valid)
 assert.ok(peak>8000&&peak+fleetSize<32000,String(peak))
})
test('Walking onto the terrace starts a performance in place. An hour override never overwrites saved time.',()=>{
 const g=new Game(new World()),k=neutral()
 g.setStory(false)
 g.p.mode='foot';g.p.move(showSpot)
 const hour=g.hour
 g.prefs.autoTime=false
 assert.match(g.interact,/滨海来信/)
 g.use();assert.ok(g.bay?.playing)
 for(let i=0;i<7400;i++)g.update({...k,gas:1,jump:true},1/90)
 assert.equal(g.bay?.t,80);assert.equal(g.current,null);assert.equal(g.bay?.done,true)
 assert.deepEqual(g.p.pose(),showSpot)
 g.stopJob();assert.ok(!g.inRun);assert.equal(g.hour,hour)
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {NightSet,allowedBand,encodeGroove,parseGroove,readBooth,initDeck,crate,houseStep,stepSec,steps} from '../src/nightSet'
import {NightPrint,printGroove} from '../src/nightPrint'
import {sampleRate} from '../src/pressing'
import {RNG} from '../src/math'
import {Game} from '../src/game'
import {World} from '../src/world'
import {readProfile} from '../src/save'
import {riverGates,clubDance} from '../src/riverPlan'

function run(m:NightSet,pump=(dt:number)=>m.advance(dt)){
 const dt=1/90
 for(let i=0;i<8;i++){
  assert.equal(m.round,i)
  const prev=m.quiet
  assert.notEqual(m.requested,prev?m.control.a:m.control.b)
  for(let k=0;k<720;k++){
   if(k===60)m.cue(m.requested)
   if(k===120)m.fade(!!prev)
   if(k===365)m.accent(i%3+1)
   pump(dt)
  }
 }
}
test('Four-bar requests alternate decks. Every take scores and reopens at 90 Hz.',()=>{
 for(const seed of [0,1,5,42,999,8418]){
  const set=new NightSet('requests',seed)
  assert.equal(new Set(set.order).size,9)
  run(set)
  assert.equal(set.finished,true)
  assert.equal(set.score,10000)
  assert.equal(set.hits,8)
  assert.equal(set.tape.length,steps)
  assert.equal(set.tape.filter(t=>t.fill).length,8)
  assert.ok(set.cut.length<620)
  const copy=new NightSet('replay',0,set.cut)
  assert.deepEqual(copy.tape,set.tape)
  for(let i=0;i<512;i++){
   assert.deepEqual(copy.onAir,set.tape[i])
   copy.fade(true);copy.move(0);copy.toggle(1);copy.cue(5);copy.accent()
   copy.advance(stepSec)
  }
  assert.equal(copy.finished,true)
  assert.equal(copy.cut,set.cut)
  assert.equal(copy.score,0)
 }
})
test('A missed switch never traps the next request on the audible side',()=>{
 const m=new NightSet()
 m.cue(m.requested);m.advance(8)
 assert.deepEqual(m.points,[0])
 assert.equal(m.quiet,1)
 m.cue(m.requested);m.fade(true)
 for(let i=0;i<100;i++)m.advance(.04)
 m.advance(.27);m.accent()
 assert.equal(m.synched,false)
 m.advance(3.74)
 assert.equal(m.score,900)
 assert.equal(m.quiet,0)
 m.advance(48)
 assert.equal(m.hits,1)
 assert.equal(m.score,900)
})
test('Early stops wait for the bar line. The mixer keeps one stem live.',()=>{
 const m=new NightSet('studio')
 m.toggle(1);m.toggle(3);m.toggle(2);m.toggle(0)
 assert.equal(m.control.stems,1)
 m.move(-5);m.move(NaN);m.cue(92);m.accent(4);m.toggle(-1);m.endBar()
 assert.equal(m.end,64)
 m.move(13);m.cue(3);m.advance(4.25)
 assert.equal(m.control.a,3)
 assert.equal(m.quiet,0)
 m.endBar()
 assert.equal(m.end,6)
 m.advance(600)
 assert.equal(m.tape.length,48)
 assert.equal(parseGroove(m.cut)?.length,48)
 assert.equal(m.points.length,0)
 assert.equal(new NightSet('replay',0,m.cut).end,6)
})
test('All controls round trip in URL-safe run lengths. Malformed, oversized and partial tracks are rejected.',()=>{
 const rng=new RNG(731)
 for(let k=1;k<=32;k++){
  const t=Array.from({length:k*16},()=>({a:rng.int(9),b:rng.int(9),slider:rng.int(17),stems:1+rng.int(15),fill:rng.int(4)}))
  const text=encodeGroove(t)
  assert.match(text,/^Q1[A-Za-z0-9_-]+$/)
  assert.deepEqual(parseGroove(text),t)
  assert.ok(text.length<=2050)
 }
 const v=initDeck()
 const valid=encodeGroove(Array(steps).fill(v))
 assert.equal(valid.length,66)
 for(const item of ['',null,0,{},'Q1','Q1abcd','https://abc',valid+'AAAA',valid.slice(0,-2),valid.replace('A','!')+'!',valid.repeat(1000),
  ...[{a:9},{b:10},{slider:17},{stems:0}].map(q=>encodeGroove(Array(16).fill({...v,...q}))),encodeGroove(Array(15).fill(v))]){
  assert.equal(parseGroove(item),undefined)
  assert.deepEqual(readBooth({take:item as any,top:1e9,nights:-1}),{take:'',top:0,nights:0})
 }
 assert.throws(()=>new NightSet('replay',0,'Q1!!!!!'))
})
test('Nine distinct, continuous stereo grooves print locally.',()=>{
 const sums=new Set<number>()
 for(let j=0;j<crate.length;j++){
  const y=new NightPrint()
  let l=0,r=0,peak=0,square=0,width=0,samples=0
  for(let step=0;step<64;step++){
   const q=initDeck(j,(j+2)%9)
   if(step===19)q.fill=j%3+1
   const {left,right}=y.draw(step,q)
   assert.equal(left[0],l)
   assert.equal(right[0],r)
   for(let k=0;k<left.length;k++){
    l=left[k];r=right[k];samples++
    peak=Math.max(peak,Math.abs(l),Math.abs(r))
    square+=l*l+r*r
    width+=(l-r)**2
   }
  }
  assert.equal(samples,8*sampleRate)
  const rms=Math.sqrt(square/samples/2)
  assert.ok(peak>.49&&peak<.989&&rms>.16&&rms<.524&&width/samples>.0002,'rms '+rms+' peak '+peak)
  sums.add(Math.round(square))
 }
 assert.equal(sums.size,9)
})
test('Live print and WAV are sample-identical after quantization with a soft tail',()=>{
 const m=new NightSet('studio')
 m.advance(.6);m.cue(2);m.fade(true)
 for(let s=0;s<34;s++)m.advance(.1)
 m.toggle(1);m.accent(2);m.endBar();m.advance(5)
 const out=printGroove(parseGroove(m.cut)!)
 let part=out.next()
 while(!part.done)part=out.next()
 const data=new DataView(part.value),live=new NightPrint()
 assert.equal(data.getUint32(24,true),44100)
 assert.equal(data.getUint16(22,true),2)
 assert.equal(data.byteLength,m.end*sampleRate*4+44)
 let index=44
 for(const [i,q] of m.tape.entries()){
  const {left,right}=live.draw(i,q,i===m.tape.length-1)
  for(let k=0;k<left.length;k++,index+=4){
   assert.equal(data.getInt16(index,true),Math.round(left[k]*32767)||0)
   assert.equal(data.getInt16(index+2,true),Math.round(right[k]*32767)||0)
  }
 }
 assert.ok(Math.abs(data.getInt16(index-4,true))<9)
 assert.equal(index,data.byteLength)
 for(let i=0;i<128*9;i++)assert.ok(crate[houseStep(i).b])
})
test('Door, street, stage, dance floor, radio and reload use the same city profile',()=>{
 const g=new Game(new World())
 const tick=(dt:number)=>g.update({gas:0,steer:0,brake:false,view:0},dt)
 assert.equal(g.visitQuay('mix'),true)
 assert.equal(g.pausedFor,'quay')
 assert.equal(g.quayDoor,'mix')
 assert.equal(allowedBand(5,g.profile),false)
 assert.equal(g.perform('requests'),true)
 const a=g.mix!,cash=g.profile.money
 assert.equal(g.visitQuay('boat'),false)
 assert.equal(g.inRun,true)
 assert.equal(g.perform('studio'),false)
 tick(1/90);g.pausedFor='quay'
 tick(5);assert.equal(a.seconds,1/90)
 g.pausedFor=null
 run(a,tick)
 assert.equal(g.mix,undefined)
 assert.equal(g.pausedFor,'quay')
 assert.equal(g.lastSet?.score,10000)
 assert.ok(g.profile.money>cash)
 assert.equal(g.quayPage,'take')
 assert.equal(g.profile.booth.nights,1)
 const p=readProfile(JSON.stringify(g.profile))
 assert.equal(allowedBand(5,p),true)
 assert.equal(allowedBand(4,p),false)
 assert.equal(p.booth.take,a.cut)
 const paid=p.money
 assert.equal(g.perform('replay',p.booth.take),true)
 tick(64)
 assert.equal(g.profile.money,paid)
 assert.equal(g.profile.booth.nights,1)
 assert.equal(g.perform('replay','bad'),false)
 g.pausedFor=null
 for(let i=0;i<riverGates.length;i++){
  assert.ok(g.walkQuay(i))
  assert.ok(g.w.canStand(g.p,.36))
 }
 g.p.move(clubDance)
 assert.equal(g.canDance,true);assert.equal(g.quayDoor,undefined)
 g.use();assert.equal(g.dance,1)
})

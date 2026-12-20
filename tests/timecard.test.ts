import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Game} from '../src/game'
import {courses} from '../src/content'
import {cleanProfile,readProfile} from '../src/save'
import {World,bayShoulder} from '../src/world'
import {studioRuns} from '../src/studioLaps'
import {readLap,writeLap,playback,inbox,challengeCode,renameLap,signature,maxCode,raceURL,signedTime} from '../src/timecard'
import {motion} from '../src/reelCamera'
import {neutral} from '../src/vehicles'
import {pilotControls,racePath} from '../src/pilot'
import {cos,dist,fmtTime,offset,sin} from '../src/math'
const w=new World(),routes=courses(w)
const laps=studioRuns.map(s=>readLap(s,routes)!)
const alter=(mutate:(b:Buffer)=>void)=>{
 const bytes=Buffer.from(studioRuns[0],'base64url');mutate(bytes)
 return readLap(bytes.toString('base64url'),routes)
}
test('All three reference drives fit in a message and visit the course in order',()=>{
 for(const [i,lap] of laps.entries()){
  assert.ok(lap);assert.equal(lap.track,i)
  assert.ok(lap.length>2400&&lap.top>100&&lap.seconds<routes[i].par)
  const link=raceURL+lap.code
  assert.ok(link.length<2000)
  assert.equal(challengeCode('  '+link+'  '),lap.code)
  for(const [k,v] of routes[i].points.entries()){
   assert.ok(dist(v,playback(lap,lap.splits[k]))<24.5)
   assert.ok(dist(v,motion(lap,lap.splits[k]))<24.65)
  }
  const start=lap.path[0],end=lap.path.at(-1)!
  assert.ok(dist(start,motion(lap,-1))<.01&&dist(end,motion(lap,1000))<.01)
  for(let t=0;t<lap.seconds;t+=1/30){
   const q=motion(lap,t),r=motion(lap,t+.001)
   assert.ok(Number.isFinite(q.yaw+q.y))
   assert.ok(dist(q,r)<.126,'lens discontinuity at '+i+' / '+t)
   assert.ok(dist(q,playback(lap,t))<.233)
  }
 }
})
test('Both bridge parapets clear the through lanes and the recorded front and rear bumpers',()=>{
 const e=w.road.bridge
 for(const end of [e.a,e.b]){
  const a=end===e.a?e.yaw:e.yaw+Math.PI
  for(const side of [-1,1]){
   const tip=offset(end,a,bayShoulder,side*9.92)
   for(const street of end.links)if(street!==e){
    const distance=Math.abs((tip.x-end.x)*cos(street.yaw)+(tip.z-end.z)*sin(street.yaw))
    assert.ok(distance>11,'bridge parapet blocks street '+distance)
   }
  }
 }
 for(let t=0;t<laps[0].seconds;t+=.033){
  const p=motion(laps[0],t)
  for(const v of [-2.24,0,2.24]){
   const q=offset(p,p.yaw,v)
   const dx=q.x-e.a.x,dz=q.z-e.a.z
   const along=dx*sin(e.yaw)-dz*cos(e.yaw)
   if(along<bayShoulder-1||along>e.length-bayShoulder+1)continue
   assert.ok(Math.abs(Math.abs(dx*cos(e.yaw)+dz*sin(e.yaw))-9.92)>1.48,'parapet collision at '+t)
  }
 }
})
test('Untrusted challenge links reject bad lengths, bytes, speed, skipped gates, unsafe labels and invalid specs',()=>{
 const code=studioRuns[0]
 for(const invalid of ['','x','<','run='+code,code+'-',code.slice(0,-9),code+'\n','_'.repeat(maxCode+1)]){
  assert.equal(readLap(invalid,routes),null)
 }
 for(const [idx,value] of [[0,0],[1,0xf1],[1,8],[1,6],[2,0x40],[2,0x0f],[6,255],[8,9],[9,41],[10,60],[10,244]]){
  assert.equal(alter(b=>{b[idx]=value}),null,'header offset '+idx)
 }
 assert.equal(alter(b=>{b[10+b[9]]=0;b[11+b[9]]=50}),null,'first split at 0.5 seconds')
 assert.equal(alter(b=>{b[10+b[9]+2*b[8]+6]&=128}),null,'zero duration knot')
 assert.equal(alter(b=>{b[10+b[9]+2*b[8]+11]^=0x38}),null,'impossible jump')
 assert.equal(challengeCode('#run='+code+'&query'), '')
 assert.equal(challengeCode('javascript:alert()'),'')
 assert.equal(writeLap({track:0,model:0,color:0,power:0,elapsed:5,splits:[],ghost:[],hour:12,wet:1}),'')
})
test('Nicknames and trial shelf survive profile migration without adding HTML or duplicate items',()=>{
 const a=laps[0],s='<b>赤道⛴  雨</b>'
 assert.equal(signature(s),'b赤道 雨b')
 const st=renameLap(a,'林岚 420 < >')
 const x=readLap(st,routes)!
 assert.equal(x.name,'林岚 420')
 assert.deepEqual(x.path,a.path)
 const entries=Array.from({length:18},(_,i)=>renameLap(a,'SUV '+i))
 assert.equal(inbox([st,st,null,...entries]).length,12)
 const p=readProfile(JSON.stringify({...cleanProfile(),callsign:'<img />',reels:[st,'*'],inbox:[st,st,null]}))
 assert.equal(p.callsign,'img');assert.deepEqual(p.reels,[st,'','']);assert.deepEqual(p.inbox,[st])
 const old=readProfile(JSON.stringify({version:1,unlocked:[],chapter:2}))
 assert.equal(old.callsign,'林岚');assert.deepEqual(old.inbox,[])
 assert.equal(fmtTime(59.9999999),'1:00.00');assert.equal(fmtTime(3599.998),'60:00.00')
 assert.equal(signedTime(-2.45),'−2.45 s')
})
test('Challenge loans survive retries, then return the original garage model, colour, engine and inventory',()=>{
 const g=new Game(w),a=laps[2]
 g.profile.colors[0]=5;g.profile.tune[0]=3
 g.startJob('race',a.track,false,a)
 assert.equal(g.p.model,a.model);assert.equal(g.p.power,a.power)
 assert.equal(g.job?.rivals.length,0)
 assert.equal(g.job?.lap?.target,a)
 assert.equal(g.profile.model,0)
 g.reset()
 assert.equal(g.job?.lap?.target,a);assert.equal(g.p.color,a.color)
 g.stopJob()
 assert.equal(g.p.model,0);assert.equal(g.p.color,5);assert.equal(g.p.power,3)
 g.startJob('race',2,false,a);g.setStory(true)
 assert.equal(g.p.model,0);assert.deepEqual(g.profile.unlocked,[0])
})
test('A live 90 Hz challenge carries all splits into the next invitation and an intact save',()=>{
 const g=new Game(w),a={...laps[1],model:3,finish:1847}
 g.profile.finishes[0]=798
 g.profile.callsign='小栗'
 g.prefs.weather=1;g.wet=.13
 g.startJob('race',a.track,false,a)
 const j=g.job!
 let input=neutral(),samples=0,compared=0
 for(let n=0;g.job&&n<160*90;n++){
  if(n%4===0)input=pilotControls(g.p,racePath(w,g.p,j.points,j.index),39,-4.95)
  const prev=j.index;g.update(input,1/90)
  if(g.ghost){assert.ok(dist(g.ghost,playback(a,j.elapsed))<.001);samples++}
  if(j.index>prev){
   assert.equal(j.lap?.delta,j.elapsed-a.splits[prev]);compared++
  }
 }
 assert.ok(samples>7000)
 assert.equal(g.pausedFor,'result')
 assert.equal(compared,j.points.length)
 assert.equal(g.p.model,0);assert.equal(g.profile.model,0)
 const fresh=g.lastRun!
 assert.ok(fresh);assert.equal(fresh.model,a.model);assert.equal(fresh.name,'小栗')
 assert.equal(fresh.finish,1847);assert.equal(g.p.finish,798)
 const renamed=readLap(renameLap(fresh,'新外观'),routes)!
 assert.equal(renamed.finish,1847);assert.equal(renamed.name,'新外观');assert.deepEqual(renamed.path,fresh.path)
 const frame=Buffer.from(fresh.code,'base64url')
 assert.ok(frame[9]&128)
 frame[10+(frame[9]&127)]=8
 assert.equal(readLap(frame.toString('base64url'),routes),null)
 for(const old of laps)assert.equal(old.finish,0)
 assert.equal(g.rematch,a)
 const restored=new Game(w,readProfile(JSON.stringify(g.profile)))
 assert.equal(restored.bestLap(1)?.code,fresh.code)
 const errors=j.ghost.map(([x,z],i)=>dist({x:x/10,z:z/10},playback(fresh,i===j.ghost.length-1?fresh.seconds:i/10)))
 assert.ok(Math.max(...errors)<1.25)
})
